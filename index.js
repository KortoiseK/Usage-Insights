/**
 * OpenCode Go 用量洞察 —— Host 侧（v3：三套餐）
 *
 * 官方口径（https://opencode.ai/docs/console/go/）
 *   Go        $10/月    每模型月额度 = models.go.monthly_usage.go
 *   Go Plus   $40/月    每模型月额度 = models.go.monthly_usage['go-plus']（实测为 Go 的 2 倍）
 *   Go Teams  $20/人/月（2 人起）  每模型月额度 = models.go.monthly_usage['go-teams']（Go + $5）
 *   三档共用同一规则：5 小时窗口 = 月额度 20%，本周 = 50%，本月 = 100%
 *   令牌单价三档完全一致；判定/嵌入模型按 list price，其月额度等于套餐价
 *
 * 职责
 *   1. 拉 https://opencode.ai/inference/go/v1/usage  → 三个窗口的 percent/status/resetsAt（与套餐无关，账号级）
 *   2. 拉 https://opencode.ai/inference/go/v1/models → 单价、三档月额度、留存/训练标记（1 小时缓存）
 *   3. 汇率：open.er-api.com → frankfurter.app 兜底（12 小时缓存，值域校验）
 *   4. 汇总本地 DSH 用量（session_projcache），按模型估算花费
 *   5. 路由
 *        GET  /plugins/opencode-usage/summary[?refresh=1]
 *        POST /plugins/opencode-usage/plan   {"plan":"go"|"go-plus"|"go-teams"}
 *   6. 快照落盘 ~/.dsh/storages/opencode-usage/snapshots.jsonl（≥5 分钟一条，含套餐 id 与每模型余量）
 *
 * 只用 node: 内置模块与全局 fetch：profile 里的链接目录无法解析裸包名。
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

export const name = 'opencode-usage';
export const inject = ['webServer'];

const HOME = os.homedir();
const DSH = path.join(HOME, '.dsh');
const CRED = path.join(DSH, '.credentials.yaml');
const PROJ = path.join(DSH, 'storages', 'session_projcache', 'sessions');
const STORE = path.join(DSH, 'storages', 'opencode-usage');
const MODELS_CACHE = path.join(STORE, 'models-v2.json');
const FX_CACHE = path.join(STORE, 'fx.json');
const PREFS = path.join(STORE, 'prefs.json');
const SNAPSHOTS = path.join(STORE, 'snapshots.jsonl');

const USAGE_URL = 'https://opencode.ai/inference/go/v1/usage';
const MODELS_URL = 'https://opencode.ai/inference/go/v1/models';
const FX_SOURCES = [
  { label: 'open.er-api.com', url: 'https://open.er-api.com/v6/latest/USD' },
  { label: 'frankfurter.app', url: 'https://api.frankfurter.app/latest?from=USD&to=CNY' },
];
const FX_MIN = 4;
const FX_MAX = 10;

/** 官方三档。金额是每会员/每订阅的月费，同时也是该档的月度额度池。 */
const PLANS = [
  { id: 'go', label: 'Go', usd: 10, minMembers: 1 },
  { id: 'go-plus', label: 'Go Plus', usd: 40, minMembers: 1 },
  { id: 'go-teams', label: 'Go Teams', usd: 20, minMembers: 2 },
];
const PLAN_IDS = PLANS.map((p) => p.id);
const DEFAULT_PLAN = 'go';
/** 三档共用：5 小时 20%、本周 50%、本月 100%。 */
const WINDOW_SHARE = { rolling: 0.2, weekly: 0.5, monthly: 1 };
const WINDOW_KEYS = ['rolling', 'weekly', 'monthly'];

const MODELS_TTL = 3600_000;
const FX_TTL = 12 * 3600_000;
const SNAPSHOT_MIN_GAP = 5 * 60_000;
const TREND_MAX = 96;

/* ------------------------------- 基础工具 ------------------------------- */

function readKey() {
  if (process.env.OPENCODE_GO_API_KEY) return process.env.OPENCODE_GO_API_KEY.trim();
  try {
    const m = fs.readFileSync(CRED, 'utf8').match(/OPENCODE_GO_API_KEY:\s*(\S+)/);
    return m ? m[1] : null;
  } catch {
    return null;
  }
}

async function getJson(url, options = {}, timeout = 20_000) {
  const res = await fetch(url, {
    ...options,
    headers: { Accept: 'application/json', 'User-Agent': 'dsh-usage-insight/3 (+local)', ...(options.headers ?? {}) },
    signal: AbortSignal.timeout(timeout),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
  return res.json();
}

function readCache(file, ttl) {
  try {
    const st = fs.statSync(file);
    if (Date.now() - st.mtimeMs > ttl) return null;
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

function writeCache(file, value) {
  try {
    fs.mkdirSync(STORE, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(value));
  } catch {
    /* 缓存失败不影响本次结果 */
  }
}

function readPrefs() {
  try {
    return JSON.parse(fs.readFileSync(PREFS, 'utf8'));
  } catch {
    return {};
  }
}

function writePrefs(next) {
  try {
    fs.mkdirSync(STORE, { recursive: true });
    fs.writeFileSync(PREFS, JSON.stringify(next));
  } catch {
    /* 忽略 */
  }
}

function readBody(req, limit = 4096) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) {
        reject(new Error('body too large'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

/* ------------------------------- 数据加工 ------------------------------- */

function normalizeModels(body) {
  const list = Array.isArray(body?.data) ? body.data : [];
  return list.map((m) => ({
    id: m.id,
    name: m.name ?? m.id,
    type: m.type ?? 'chat',
    family: m.family ?? null,
    context: m.limit?.context ?? null,
    price: {
      input: m.cost?.text?.input?.price ?? null,
      cacheRead: m.cost?.text?.input?.cache?.read ?? null,
      output: m.cost?.text?.output?.price ?? null,
    },
    limits: {
      go: m.go?.monthly_usage?.go ?? null,
      'go-plus': m.go?.monthly_usage?.['go-plus'] ?? null,
      'go-teams': m.go?.monthly_usage?.['go-teams'] ?? null,
    },
    training: m.go?.training === true,
    zdr: m.go?.zdr === true,
    featured: m.go?.featured === true,
  }));
}

/** 缓存必须是我们自己的形状；旧版本或其他工具写下的同名字段一律丢弃。 */
function isUsableModelCache(value) {
  if (!Array.isArray(value) || value.length === 0) return false;
  return value.every(
    (m) => m && typeof m.id === 'string' && typeof m.price === 'object' && m.price !== null && typeof m.limits === 'object',
  );
}

/** 读投影缓存，按 provider/model 汇总；同会话只记最后一次使用的模型。 */
function aggregateSessions() {
  const out = new Map();
  const result = { sessions: 0, turns: 0, input: 0, cacheRead: 0, cacheWrite: 0, output: 0, byModel: [] };
  let names = [];
  try {
    names = fs.readdirSync(PROJ).filter((n) => n.endsWith('.json'));
  } catch {
    return result;
  }
  for (const n of names) {
    let rec;
    try {
      rec = JSON.parse(fs.readFileSync(path.join(PROJ, n), 'utf8'));
    } catch {
      continue;
    }
    const rows = rec?.record?.rows;
    const usage = rows?.tokenUsage?.val?.totals;
    if (!usage) continue;
    const sel = rows.modelSelection?.val?.lastUsed;
    const stats = rows.sessionStats?.val;
    const key = sel?.model ? `${sel.provider ?? '?'}/${sel.model}` : '(未知模型)';
    const cur = out.get(key) ?? {
      key,
      provider: sel?.provider ?? null,
      modelId: sel?.model ?? null,
      sessions: 0,
      turns: 0,
      input: 0,
      cacheRead: 0,
      cacheWrite: 0,
      output: 0,
    };
    cur.sessions += 1;
    cur.turns += stats?.turns ?? 0;
    cur.input += usage.uncachedInputTokens ?? 0;
    cur.cacheRead += usage.cacheReadTokens ?? 0;
    cur.cacheWrite += usage.cacheWriteTokens ?? 0;
    cur.output += usage.outputTokens ?? 0;
    out.set(key, cur);

    result.sessions += 1;
    result.turns += stats?.turns ?? 0;
    result.input += usage.uncachedInputTokens ?? 0;
    result.cacheRead += usage.cacheReadTokens ?? 0;
    result.cacheWrite += usage.cacheWriteTokens ?? 0;
    result.output += usage.outputTokens ?? 0;
  }
  result.byModel = [...out.values()];
  return result;
}

function costOf(usage, price) {
  if (!price || price.input == null) return null;
  return (
    (usage.input / 1e6) * price.input +
    (usage.cacheRead / 1e6) * (price.cacheRead ?? 0) +
    (usage.output / 1e6) * (price.output ?? 0)
  );
}

function readTrend() {
  try {
    const text = fs.readFileSync(SNAPSHOTS, 'utf8');
    const lines = text.trim().split('\n').slice(-TREND_MAX);
    const rows = [];
    for (const line of lines) {
      try {
        const o = JSON.parse(line);
        rows.push({
          at: o.at,
          plan: o.plan ?? 'go',
          rolling: o.rolling ?? null,
          weekly: o.weekly ?? null,
          monthly: o.monthly ?? null,
          costCNY: o.costCNY ?? null,
          models: o.models ?? null,
        });
      } catch {
        /* 跳过坏行 */
      }
    }
    return rows;
  } catch {
    return [];
  }
}

/** 用同一套餐的历史快照算每个窗口的燃尽速度（%/小时）与触顶预计。 */
function forecastFor(trend, planId, usage) {
  const rows = trend.filter((r) => r.plan === planId && r.at);
  const out = {};
  for (const k of WINDOW_KEYS) {
    const cur = usage?.[k]?.percent;
    if (!Number.isFinite(cur)) continue;
    let oldest = null;
    for (const r of rows) {
      const v = r[k];
      if (!Number.isFinite(v)) continue;
      if (!oldest) oldest = r;
      // 百分比回落视为窗口已重置，重新起算
      if (v > (oldest[k] ?? 0) + 0.5) oldest = r;
    }
    const newest = rows.length ? rows[rows.length - 1] : null;
    if (!oldest || !newest || oldest === newest) {
      out[k] = { rate: null, hoursToLimit: null, samples: rows.length };
      continue;
    }
    const dh = (new Date(newest.at).getTime() - new Date(oldest.at).getTime()) / 3_600_000;
    const dp = (newest[k] ?? 0) - (oldest[k] ?? 0);
    if (!(dh > 0.05) || !(dp > 0)) {
      out[k] = { rate: null, hoursToLimit: null, samples: rows.length };
      continue;
    }
    const rate = dp / dh;
    out[k] = { rate, hoursToLimit: rate > 0 ? Math.max(0, (100 - cur) / rate) : null, samples: rows.length };
  }
  return out;
}

/* --------------------------------- 插件 --------------------------------- */

/**
 * 注册「用量洞察」的数据源。
 * @param ctx 注册上下文（需要 webServer 服务）。
 * @param config 行配置：plan / fallbackRate / liveRate / refreshMinutes。
 */
export function apply(ctx, config = {}) {
  const fallbackRate = Number(config.fallbackRate ?? 6.66) || 6.66;
  const liveRate = config.liveRate !== false;
  const refreshMinutes = Math.max(1, Number(config.refreshMinutes ?? 10) || 10);
  const configuredPlan = PLAN_IDS.includes(config.plan) ? config.plan : null;

  const prefs = readPrefs();
  let activePlan = configuredPlan || (PLAN_IDS.includes(prefs.plan) ? prefs.plan : DEFAULT_PLAN);

  let snapshot = {
    ok: false,
    at: new Date().toISOString(),
    message: '尚未刷新',
    rate: fallbackRate,
    rateSource: 'config',
    activePlan,
    plans: PLANS.map((p) => ({ ...p, cny: p.usd * fallbackRate })),
    shares: WINDOW_SHARE,
    usage: {},
    models: [],
    local: { sessions: 0, turns: 0, input: 0, cacheRead: 0, output: 0, costUSD: 0, costCNY: 0, byModel: [] },
    trend: readTrend(),
    forecast: {},
    diagnostics: {},
  };
  let inflight = null;
  let lastSnapshotAt = 0;
  let lastRefreshAt = 0;

  async function resolveRate(diagnostics) {
    if (liveRate) {
      const cached = readCache(FX_CACHE, FX_TTL);
      if (cached && Number.isFinite(cached.rate) && cached.rate >= FX_MIN && cached.rate <= FX_MAX) {
        diagnostics.rateCache = 'hit';
        return { rate: cached.rate, source: `${cached.source ?? 'live'} @ ${cached.at}`, at: cached.at };
      }
      for (const src of FX_SOURCES) {
        try {
          const body = await getJson(src.url, {}, 10_000);
          const rate = Number(body?.rates?.CNY);
          if (!Number.isFinite(rate) || rate < FX_MIN || rate > FX_MAX) {
            diagnostics.rateCache = `${src.label}: out-of-band ${rate}`;
            continue;
          }
          const at = new Date().toISOString();
          writeCache(FX_CACHE, { rate, at, source: src.label });
          diagnostics.rateCache = `fetched:${src.label}`;
          return { rate, source: `${src.label} @ ${at}`, at };
        } catch (e) {
          diagnostics.rateCache = `${src.label}: ${e instanceof Error ? e.message : String(e)}`;
        }
      }
    }
    return { rate: fallbackRate, source: 'config', at: null };
  }

  async function refresh() {
    if (inflight) return inflight;
    inflight = (async () => {
      const next = {
        ok: false,
        at: new Date().toISOString(),
        message: null,
        rate: fallbackRate,
        rateSource: 'config',
        activePlan,
        plans: [],
        shares: WINDOW_SHARE,
        usage: {},
        models: [],
        local: null,
        trend: snapshot.trend ?? [],
        forecast: {},
        diagnostics: { keyPresent: false },
      };
      const diagnostics = next.diagnostics;
      const key = readKey();
      const fx = await resolveRate(diagnostics);
      const rate = fx.rate;

      next.rate = rate;
      next.rateSource = fx.source;
      next.plans = PLANS.map((p) => ({ ...p, cny: p.usd * rate }));

      if (!key) {
        next.message = '没有找到 OPENCODE_GO_API_KEY（~/.dsh/.credentials.yaml 或环境变量）';
        snapshot = next;
        return snapshot;
      }
      diagnostics.keyPresent = true;

      // ---- 额度（账号级，与套餐无关）----
      let usage = null;
      try {
        const body = await getJson(USAGE_URL, { headers: { Authorization: `Bearer ${key}` } });
        usage = body?.usage ?? body ?? null;
        next.ok = true;
      } catch (e) {
        next.message = `额度查询失败：${e instanceof Error ? e.message : String(e)}`;
      }
      for (const k of WINDOW_KEYS) {
        const w = usage?.[k];
        if (!w) continue;
        next.usage[k] = {
          percent: Number(w.percent) || 0,
          status: w.status ?? 'unknown',
          resetsAt: w.resetsAt ?? null,
        };
      }

      // ---- 模型目录 ----
      let models = readCache(MODELS_CACHE, MODELS_TTL);
      if (isUsableModelCache(models)) {
        diagnostics.modelsCache = 'hit';
      } else {
        if (models !== null) diagnostics.modelsCache = 'discarded-stale';
        models = null;
      }
      if (!models) {
        try {
          const body = await getJson(MODELS_URL, { headers: { Authorization: `Bearer ${key}` } }, 30_000);
          models = normalizeModels(body);
          writeCache(MODELS_CACHE, models);
          diagnostics.modelsCache = 'fetched';
        } catch (e) {
          diagnostics.modelsCache = `failed: ${e instanceof Error ? e.message : String(e)}`;
          models = [];
        }
      }
      next.models = models;

      // ---- 本地用量 ----
      const local = aggregateSessions();
      const byPrice = new Map(models.map((m) => [m.id, m.price]));
      for (const row of local.byModel) {
        const price = row.modelId ? byPrice.get(row.modelId) : null;
        const usd = costOf(row, price);
        row.costUSD = usd;
        row.costCNY = usd == null ? null : usd * rate;
      }
      local.byModel.sort((a, b) => (b.costUSD ?? 0) - (a.costUSD ?? 0) || b.output - a.output);
      const localCostUSD = local.byModel.reduce((a, r) => a + (r.costUSD ?? 0), 0);
      local.costUSD = localCostUSD;
      local.costCNY = localCostUSD * rate;
      next.local = local;

      // ---- 燃尽预测（同一套餐内）----
      next.forecast = forecastFor(next.trend ?? [], next.activePlan, next.usage);

      // ---- 快照 ----
      const now = Date.now();
      if (now - lastSnapshotAt >= SNAPSHOT_MIN_GAP) {
        lastSnapshotAt = now;
        try {
          fs.mkdirSync(STORE, { recursive: true });
          const planRec = PLANS.find((p) => p.id === next.activePlan) ?? PLANS[0];
          const remain = {};
          for (const m of next.models) {
            const limit = m.limits?.[next.activePlan];
            for (const k of WINDOW_KEYS) {
              const p = next.usage[k]?.percent;
              if (limit == null || p == null) continue;
              const v = limit * (WINDOW_SHARE[k] ?? 1) * (1 - p / 100);
              remain[m.id] = remain[m.id] == null ? v : Math.min(remain[m.id], v);
            }
          }
          fs.appendFileSync(
            SNAPSHOTS,
            `${JSON.stringify({
              at: next.at,
              plan: next.activePlan,
              planUSD: planRec.usd,
              rate,
              rolling: next.usage.rolling?.percent ?? null,
              weekly: next.usage.weekly?.percent ?? null,
              monthly: next.usage.monthly?.percent ?? null,
              costCNY: local.costCNY ?? null,
              models: Object.fromEntries(Object.entries(remain).map(([k, v]) => [k, Number(v.toFixed(4))])),
            })}\n`,
          );
        } catch {
          /* 历史写失败不影响页面 */
        }
      }
      next.trend = readTrend();
      next.forecast = forecastFor(next.trend, next.activePlan, next.usage);

      snapshot = next;
      return snapshot;
    })().finally(() => {
      inflight = null;
    });
    return inflight;
  }

  ctx.effect(() => {
    refresh().catch(() => {});
    const timer = setInterval(() => {
      refresh().catch(() => {});
    }, refreshMinutes * 60_000);
    return () => clearInterval(timer);
  });

  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'exact',
        path: '/plugins/opencode-usage/summary',
        handler: async (req, res) => {
          const send = (code, payload) => {
            const body = JSON.stringify(payload);
            res.statusCode = code;
            res.setHeader('content-type', 'application/json; charset=utf-8');
            res.setHeader('cache-control', 'no-store');
            res.setHeader('content-length', Buffer.byteLength(body));
            res.end(req.method === 'HEAD' ? undefined : body);
          };
          if (req.method !== 'GET' && req.method !== 'HEAD') {
            res.setHeader('allow', 'GET, HEAD');
            res.statusCode = 405;
            res.end();
            return;
          }
          try {
            const url = new URL(String(req.url), 'http://localhost');
            if (url.searchParams.get('refresh') === '1' && Date.now() - lastRefreshAt > 20_000) {
              lastRefreshAt = Date.now();
              await refresh().catch(() => {});
            }
            send(200, snapshot);
          } catch (e) {
            send(500, { ok: false, message: e instanceof Error ? e.message : String(e) });
          }
        },
      }),
    'opencode-usage: GET /plugins/opencode-usage/summary',
  );

  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'exact',
        path: '/plugins/opencode-usage/plan',
        handler: async (req, res) => {
          const send = (code, payload) => {
            const body = JSON.stringify(payload);
            res.statusCode = code;
            res.setHeader('content-type', 'application/json; charset=utf-8');
            res.setHeader('cache-control', 'no-store');
            res.setHeader('content-length', Buffer.byteLength(body));
            res.end(body);
          };
          if (req.method !== 'POST') {
            res.setHeader('allow', 'POST');
            res.statusCode = 405;
            res.end();
            return;
          }
          try {
            const body = await readBody(req);
            const plan = String(body?.plan ?? '');
            if (!PLAN_IDS.includes(plan)) {
              send(400, { ok: false, message: `unknown plan: ${plan}`, plans: PLAN_IDS });
              return;
            }
            activePlan = plan;
            writePrefs({ ...readPrefs(), plan });
            snapshot = { ...snapshot, activePlan, plans: snapshot.plans };
            // 换档后重算预测与历史口径
            snapshot.forecast = forecastFor(snapshot.trend ?? [], activePlan, snapshot.usage);
            refresh().catch(() => {});
            send(200, { ok: true, activePlan });
          } catch (e) {
            send(400, { ok: false, message: e instanceof Error ? e.message : String(e) });
          }
        },
      }),
    'opencode-usage: POST /plugins/opencode-usage/plan',
  );
}

window.__ModuleLoader__.load({
  // 必须与 package.json 的 name 完全一致，否则客户端半不会激活
  id: 'dsh-usage-insight',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useEffect, useMemo, useRef, useState } = React;

    const PANEL_ID = 'opencode-usage';
    const ENDPOINT = '/plugins/opencode-usage/summary';
    const PLAN_ENDPOINT = '/plugins/opencode-usage/plan';
    const NS = 'opencode-usage';
    const WINDOW_KEYS = ['rolling', 'weekly', 'monthly'];

    const DICT = {
      zh: {
        nav: '用量洞察',
        title: '用量洞察',
        subtitle: 'OpenCode Go 三档套餐的额度、模型余量与本地花费',
        plan: '套餐',
        refresh: '刷新',
        refreshing: '刷新中…',
        updated: '更新',
        rate: '汇率',
        exportCsv: '导出 CSV',
        kpiRolling: '5 小时窗口',
        kpiWeekly: '本周',
        kpiMonthly: '本月',
        kpiLocal: '本地花费',
        used: '已用',
        resetNow: '即将重置',
        resetsIn: '重置',
        soon: '后',
        hours: '小时',
        days: '天',
        minutes: '分',
        windowsCard: '额度窗口',
        windowsHint: '5 小时 = 月额度 20%，本周 = 50%，本月 = 100%',
        planCard: '三档套餐对比',
        planCol: '套餐',
        planPrice: '月费',
        planPool: '月额度池',
        plan5h: '5 小时',
        planWeek: '本周',
        planPerModel: '同模型额度',
        planNote: 'Go Teams 每名成员各自独立额度，2 人起；令牌单价三档完全一致。',
        current: '当前',
        limit: '限流',
        ok: '正常',
        modelsCard: '按模型可用余量',
        modelsHint: '余量取三个窗口中最紧的一个；≈可用 tokens 按 3:1 输入输出混合单价估算',
        search: '搜索模型…',
        sortRemain: '按余量',
        sortLimit: '按月额度',
        sortPrice: '按输出单价',
        sortName: '按名称',
        colModel: '模型',
        colType: '类型',
        colMonth: '月额度',
        colLeft: '可用余量',
        colTokens: '≈可用 tokens',
        colPrice: '单价 入/出',
        colTrend: '较上次',
        typeChat: '对话',
        typeDecision: '判定',
        typeEmbedding: '嵌入',
        free: '免费',
        unlimited: '不限',
        zdr: '零留存',
        notZdr: '非零留存',
        trains: '会训练',
        forecastCard: '燃尽预测',
        forecastHint: '按同一套餐的历史快照推算',
        forecastRate: '消耗速度',
        forecastEta: '预计触顶',
        forecastNone: '快照不足（需至少两次相隔 10 分钟以上的刷新）',
        forecastSafe: '短期内不会触顶',
        perHour: '%/小时',
        distribute: '本地花费分布',
        distributeHint: '仅统计经过 DSH 的请求',
        reconcile: '对账',
        noLocal: '还没有本地用量',
        trend: '用量趋势',
        trendHint: '最近 %n 条快照',
        snapshots: '已记录 %n 条快照',
        loading: '正在读取…',
        failed: '读取失败',
        retry: '重试',
        staleHost: '宿主返回的是旧版数据，重启 DSH 后即可显示完整内容',
        bannerWarn: '已有窗口接近上限，注意剩余额度',
        bannerFull: '已有窗口达到上限，继续调用会被限流',
        note1: '数据来源：官方 /inference/go/v1/usage 与 /inference/go/v1/models；汇率为美元兑人民币。',
        note2: '「可用余量」= 该模型月额度 × 窗口占比 ×（1 − 该窗口已用比例），三窗口共享同一额度池，取最小值。',
        note3: '本地花费按官方单价估算，未含工作日倍率；同一会话中途换过模型时只记最后一次。',
        sessions: '会话',
        turns: '轮次',
        tokensIn: '输入',
        tokensOut: '输出',
        cacheRead: '缓存读',
        official: '官方本月已用',
        localGo: '本地 opencode-go 估算',
        perMember: '/人',
        minMembers: '人起',
      },
      en: {
        nav: 'Usage insight',
        title: 'Usage insight',
        subtitle: 'Allowance, per-model balances and local spend for the three OpenCode Go plans',
        plan: 'Plan',
        refresh: 'Refresh',
        refreshing: 'Refreshing…',
        updated: 'Updated',
        rate: 'Rate',
        exportCsv: 'Export CSV',
        kpiRolling: '5-hour window',
        kpiWeekly: 'This week',
        kpiMonthly: 'This month',
        kpiLocal: 'Local spend',
        used: 'used',
        resetNow: 'resetting',
        resetsIn: 'resets',
        soon: '',
        hours: 'h',
        days: 'd',
        minutes: 'm',
        windowsCard: 'Allowance windows',
        windowsHint: '5-hour = 20% of the monthly allowance, week = 50%, month = 100%',
        planCard: 'Compare the three plans',
        planCol: 'Plan',
        planPrice: 'Price',
        planPool: 'Monthly pool',
        plan5h: '5-hour',
        planWeek: 'Week',
        planPerModel: 'Same model',
        planNote: 'Every Go Teams member has their own allowance, 2 members minimum; token prices are identical across plans.',
        current: 'current',
        limit: 'rate-limited',
        ok: 'ok',
        modelsCard: 'Remaining balance by model',
        modelsHint: 'Balance is the tightest window; ≈ tokens uses a 3:1 input/output blended price',
        search: 'Filter models…',
        sortRemain: 'By balance',
        sortLimit: 'By monthly',
        sortPrice: 'By output price',
        sortName: 'By name',
        colModel: 'Model',
        colType: 'Type',
        colMonth: 'Monthly',
        colLeft: 'Available',
        colTokens: '≈ tokens',
        colPrice: 'Price in/out',
        colTrend: 'Change',
        typeChat: 'chat',
        typeDecision: 'decision',
        typeEmbedding: 'embedding',
        free: 'Free',
        unlimited: 'Unlimited',
        zdr: 'ZDR',
        notZdr: 'Not ZDR',
        trains: 'trains',
        forecastCard: 'Burn-down forecast',
        forecastHint: 'Projected from snapshots of the same plan',
        forecastRate: 'Burn rate',
        forecastEta: 'Hits limit in',
        forecastNone: 'Not enough snapshots (two refreshes at least 10 minutes apart)',
        forecastSafe: 'No limit in sight',
        perHour: '%/h',
        distribute: 'Local spend split',
        distributeHint: 'DSH requests only',
        reconcile: 'Reconcile',
        noLocal: 'No local usage yet',
        trend: 'Usage trend',
        trendHint: 'last %n snapshots',
        snapshots: '%n snapshots recorded',
        loading: 'Loading…',
        failed: 'Failed to load',
        retry: 'Retry',
        staleHost: 'The host returned an older payload; restart DSH to see the full page',
        bannerWarn: 'A window is close to its limit',
        bannerFull: 'A window reached its limit; further calls will be rate-limited',
        note1: 'Source: official /inference/go/v1/usage and /inference/go/v1/models; the rate converts USD to CNY.',
        note2: 'Available = monthly limit × window share × (1 − window used); the three windows share one pool, so the minimum wins.',
        note3: 'Local spend uses official prices without weekday multipliers; a session that switched models counts once, under its last model.',
        sessions: 'sessions',
        turns: 'turns',
        tokensIn: 'in',
        tokensOut: 'out',
        cacheRead: 'cache',
        official: 'Official this month',
        localGo: 'Local opencode-go estimate',
        perMember: '/member',
        minMembers: 'min',
      },
    };

    const css = `
.ou-page{box-sizing:border-box;width:100%;max-width:1240px;margin:0 auto;
  padding:calc(var(--dsh-frame-top-clearance,0px) + 18px) 26px 56px;
  color:var(--dsw-alias-label-primary);font-size:13px;line-height:1.5;
  overflow-y:auto;height:100%}
.ou-head{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:14px}
.ou-title{margin:0;font-size:20px;font-weight:600;letter-spacing:.2px;display:flex;align-items:center;gap:9px}
.ou-sub{margin:7px 0 0;font-size:12px;color:var(--dsw-alias-label-secondary)}
.ou-head-right{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.ou-meta{font-size:11.5px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
.ou-btn{appearance:none;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);
  color:var(--dsw-alias-label-primary);border-radius:8px;padding:5px 12px;font-size:12px;cursor:pointer;
  transition:border-color .15s ease,opacity .15s ease}
.ou-btn:hover{border-color:var(--dsw-alias-brand-primary)}
.ou-btn[disabled]{opacity:.55;cursor:default}
.ou-seg{display:inline-flex;gap:2px;padding:3px;border-radius:10px;background:var(--dsw-alias-bg-layer-2);
  border:1px solid var(--dsw-alias-border-l1)}
.ou-seg button{appearance:none;border:0;background:transparent;color:var(--dsw-alias-label-secondary);
  border-radius:7px;padding:5px 11px;font-size:12px;cursor:pointer;line-height:1.25;text-align:center;
  transition:background .15s ease,color .15s ease}
.ou-seg button small{display:block;font-size:10px;opacity:.75;font-variant-numeric:tabular-nums}
.ou-seg button.on{background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);
  box-shadow:inset 0 0 0 1px var(--dsw-alias-border-l1)}
.ou-seg button:hover{color:var(--dsw-alias-label-primary)}
.ou-banner{border-radius:10px;padding:9px 13px;font-size:12px;margin-bottom:12px;border:1px solid currentColor}
.ou-banner.warn{color:var(--dsw-alias-state-warn-primary);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 10%,transparent)}
.ou-banner.full{color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,transparent)}
.ou-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:12px}
.ou-tile{background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);
  border-radius:12px;padding:12px 14px 13px;min-width:0}
.ou-tile-label{display:flex;align-items:center;justify-content:space-between;gap:8px;
  font-size:12px;color:var(--dsw-alias-label-secondary)}
.ou-tile-value{font-size:22px;font-weight:600;line-height:1.25;margin:7px 0 3px;
  font-variant-numeric:tabular-nums;letter-spacing:.2px}
.ou-tile-sub{font-size:11px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ou-bar{height:4px;border-radius:2px;margin-top:9px;overflow:hidden;
  background:color-mix(in srgb,currentColor 13%,transparent)}
.ou-bar>i{display:block;height:100%;border-radius:2px;background:var(--dsw-alias-brand-primary)}
.ou-cols{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:12px;margin-bottom:12px}
.ou-card{background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);
  border-radius:12px;padding:14px 16px 16px;min-width:0}
.ou-card-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin-bottom:12px}
.ou-card-title{font-size:13px;font-weight:600;display:flex;align-items:center;gap:7px}
.ou-card-hint{font-size:11px;color:var(--dsw-alias-label-secondary);text-align:right}
.ou-win{display:grid;grid-template-columns:78px minmax(0,1fr) 132px;gap:12px;align-items:center;
  padding:9px 0;border-top:1px solid color-mix(in srgb,var(--dsw-alias-border-l1) 55%,transparent)}
.ou-win:first-of-type{border-top:0;padding-top:2px}
.ou-win-name{font-size:12px;display:flex;align-items:center;gap:6px}
.ou-win-right{text-align:right;font-size:12px;font-variant-numeric:tabular-nums}
.ou-win-reset{display:block;font-size:11px;color:var(--dsw-alias-label-secondary);margin-top:2px}
.ou-chip{display:inline-block;font-size:10.5px;line-height:1.6;padding:0 6px;border-radius:999px;
  border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary)}
.ou-chip.limit{color:var(--dsw-alias-state-error-primary);border-color:currentColor}
.ou-chip.good{color:var(--dsw-alias-state-success-primary);border-color:currentColor;opacity:.9}
.ou-chip.warn{color:var(--dsw-alias-state-warn-primary);border-color:currentColor;opacity:.9}
.ou-tools{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.ou-input{appearance:none;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2);
  color:var(--dsw-alias-label-primary);border-radius:8px;padding:5px 10px;font-size:12px;min-width:150px}
.ou-input:focus{outline:none;border-color:var(--dsw-alias-brand-primary)}
.ou-select{appearance:none;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2);
  color:var(--dsw-alias-label-primary);border-radius:8px;padding:5px 8px;font-size:12px}
.ou-scroll{max-height:440px;overflow:auto;margin:0 -6px}
.ou-table{width:100%;border-collapse:collapse;font-size:12px}
.ou-table th{position:sticky;top:0;z-index:1;text-align:left;font-weight:500;padding:6px 8px;
  background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);
  border-bottom:1px solid var(--dsw-alias-border-l1);white-space:nowrap}
.ou-table th.num{text-align:right}
.ou-table td{padding:7px 8px;border-bottom:1px solid color-mix(in srgb,var(--dsw-alias-border-l1) 50%,transparent);
  vertical-align:middle}
.ou-table tr:last-child td{border-bottom:0}
.ou-table .num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.ou-model{display:flex;flex-direction:column;gap:1px;min-width:0}
.ou-model-name{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:220px}
.ou-model-id{font-size:10.5px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;
  text-overflow:ellipsis;max-width:220px;font-family:var(--dsh-font-family-mono,ui-monospace,monospace)}
.ou-track{position:relative;height:5px;border-radius:3px;width:84px;
  background:color-mix(in srgb,currentColor 12%,transparent);overflow:hidden}
.ou-track>i{position:absolute;inset:0 auto 0 0;border-radius:3px;background:var(--dsw-alias-brand-primary)}
.ou-legend{display:flex;flex-direction:column;gap:7px;font-size:12px;margin-top:2px}
.ou-legend-row{display:flex;align-items:center;gap:8px;min-width:0}
.ou-legend-name{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ou-legend-val{font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary)}
.ou-dot{width:8px;height:8px;border-radius:2px;flex:0 0 auto}
.ou-pos{color:var(--dsw-alias-state-success-primary)}
.ou-neg{color:var(--dsw-alias-state-error-primary)}
.ou-warn{color:var(--dsw-alias-state-warn-primary)}
.ou-empty{padding:22px 0;text-align:center;font-size:12px;color:var(--dsw-alias-label-secondary)}
.ou-note{margin:11px 0 0;font-size:11px;line-height:1.65;color:var(--dsw-alias-label-secondary)}
.ou-spark{display:block;width:100%;height:64px}
.ou-flex{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.ou-plan-row{display:grid;grid-template-columns:96px 84px 1fr 84px 84px 96px;gap:8px;align-items:center;
  padding:7px 0;font-size:12px;border-top:1px solid color-mix(in srgb,var(--dsw-alias-border-l1) 55%,transparent);
  font-variant-numeric:tabular-nums}
.ou-plan-row:first-of-type{border-top:0;padding-top:0}
.ou-plan-row.on{color:var(--dsw-alias-label-primary);font-weight:600}
.ou-plan-row>span:first-child{display:flex;align-items:center;gap:6px}
.ou-forecast{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.ou-forecast-item{padding:10px 12px;border-radius:10px;background:var(--dsw-alias-bg-layer-2);
  border:1px solid var(--dsw-alias-border-l1);min-width:0}
.ou-forecast-k{font-size:11px;color:var(--dsw-alias-label-secondary)}
.ou-forecast-v{font-size:15px;font-weight:600;margin-top:3px;font-variant-numeric:tabular-nums}
@media (max-width:1180px){.ou-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}
  .ou-cols{grid-template-columns:minmax(0,1fr)}.ou-forecast{grid-template-columns:minmax(0,1fr)}}
`;

    /* ------------------------------ 格式化 ------------------------------ */
    const cny = (v) => {
      if (v == null || !Number.isFinite(v)) return '—';
      const a = Math.abs(v);
      if (a >= 1000) return '¥' + (v / 1000).toFixed(2) + 'k';
      if (a >= 100) return '¥' + v.toFixed(0);
      if (a >= 10) return '¥' + v.toFixed(1);
      return '¥' + v.toFixed(2);
    };
    const usd = (v) => (v == null || !Number.isFinite(v) ? '—' : '$' + (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)));
    const pct = (v) => (v == null || !Number.isFinite(v) ? '—' : Math.round(v) + '%');
    const int = (v) => (v == null || !Number.isFinite(v) ? '—' : Math.round(v).toLocaleString('en-US'));
    const mill = (v) => (v == null || !Number.isFinite(v) ? '—' : v >= 1000 ? (v / 1000).toFixed(1) + 'B' : v >= 1 ? v.toFixed(1) + 'M' : (v * 1000).toFixed(0) + 'k');

    function fmtCountdown(iso, t) {
      if (!iso) return '';
      const ms = new Date(iso).getTime() - Date.now();
      if (!Number.isFinite(ms)) return '';
      if (ms <= 0) return t('resetNow');
      const mins = Math.floor(ms / 60000);
      const hours = Math.floor(mins / 60);
      const days = Math.floor(hours / 24);
      if (days >= 1) return t('resetsIn') + ' ' + days + t('days') + (hours % 24) + t('hours') + t('soon');
      if (hours >= 1) return t('resetsIn') + ' ' + hours + t('hours') + (mins % 60) + t('minutes') + t('soon');
      return t('resetsIn') + ' ' + mins + t('minutes') + t('soon');
    }

    function clockOf(iso) {
      if (!iso) return '—';
      try {
        return new Date(iso).toLocaleString('zh-CN', { hour12: false, month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
      } catch {
        return iso;
      }
    }

    const typeLabel = (t, type) =>
      type === 'decision' ? t('typeDecision') : type === 'embedding' ? t('typeEmbedding') : t('typeChat');

    /** 把「账号级百分比 + 三档月额度」在本地换算成当前套餐的金额与余量。 */
    function derive(data, planId) {
      const plans = (data && data.plans) || [];
      const plan = plans.find((p) => p.id === planId) || plans[0] || { id: 'go', label: 'Go', usd: 10, cny: 0 };
      const rate = (data && data.rate) || 0;
      const usage = (data && data.usage) || {};
      const shares = (data && data.shares) || { rolling: 0.2, weekly: 0.5, monthly: 1 };

      const windows = {};
      for (const k of WINDOW_KEYS) {
        const u = usage[k];
        if (!u) continue;
        const budgetUSD = plan.usd * (shares[k] ?? 1);
        const usedUSD = (budgetUSD * (u.percent ?? 0)) / 100;
        windows[k] = {
          percent: u.percent ?? 0,
          status: u.status || 'unknown',
          resetsAt: u.resetsAt || null,
          budgetUSD,
          budgetCNY: budgetUSD * rate,
          usedUSD,
          usedCNY: usedUSD * rate,
          leftUSD: budgetUSD - usedUSD,
          leftCNY: (budgetUSD - usedUSD) * rate,
        };
      }

      const models = ((data && data.models) || []).map((m) => {
        const price = m.price || {};
        const limitUSD = m.limits ? m.limits[plan.id] ?? null : null;
        const remain = {};
        for (const k of WINDOW_KEYS) {
          const p = usage[k] ? usage[k].percent : null;
          remain[k] = limitUSD == null || p == null ? null : limitUSD * (shares[k] ?? 1) * (1 - p / 100);
        }
        const candidates = WINDOW_KEYS.map((k) => remain[k]).filter((v) => v != null);
        const minUSD = candidates.length ? Math.min(...candidates) : null;
        const bottleneck = candidates.length
          ? WINDOW_KEYS.filter((k) => remain[k] != null).reduce((a, b) => (remain[a] <= remain[b] ? a : b))
          : null;
        // 3:1 输入/输出混合单价（$/1M），用于把余量折算成还能跑多少 tokens
        const mix = price.input != null && price.output != null ? price.input * 0.75 + price.output * 0.25 : price.input;
        const tokensM = minUSD != null && mix ? minUSD / mix : null;
        const free = limitUSD == null && (price.input ?? 0) === 0 && (price.output ?? 0) === 0;
        return {
          id: m.id,
          name: m.name || m.id,
          type: m.type || 'chat',
          free,
          price: { input: price.input ?? null, output: price.output ?? null },
          limitUSD,
          limitCNY: limitUSD == null ? null : limitUSD * rate,
          remain: {
            minUSD,
            minCNY: minUSD == null ? null : minUSD * rate,
            bottleneck,
            rollingUSD: remain.rolling,
            weeklyUSD: remain.weekly,
            monthlyUSD: remain.monthly,
          },
          tokensM,
          training: m.training === true,
          zdr: m.zdr === true,
        };
      });

      return { plan, plans, windows, models, rate };
    }

    /* ------------------------------ 小组件 ------------------------------ */
    function PanelIcon(props) {
      const size = props && props.size ? props.size : 20;
      const active = props && props.active;
      return h(
        'svg',
        { width: size, height: size, viewBox: '0 0 20 20', fill: 'none', 'aria-hidden': true, style: { display: 'block', opacity: active ? 1 : 0.86 } },
        h('circle', { cx: 10, cy: 10, r: 7.1, stroke: 'currentColor', strokeWidth: 1.6, opacity: 0.35 }),
        h('path', { d: 'M10 3.6A6.4 6.4 0 0 1 16.4 10', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' }),
        h('path', { d: 'M10 6.6v3.9l2.7 1.6', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      );
    }

    function Meter(props) {
      const p = Math.max(0, Math.min(100, props.percent || 0));
      return h(
        'div',
        { className: 'ou-bar' },
        h('i', { style: { width: p + '%', background: props.limited ? 'var(--dsw-alias-state-error-primary)' : undefined } }),
      );
    }

    function KpiTile(props) {
      return h(
        'div',
        { className: 'ou-tile' },
        h(
          'div',
          { className: 'ou-tile-label' },
          h('span', null, props.label),
          props.chip ? h('span', { className: 'ou-chip' + (props.limited ? ' limit' : '') }, props.chip) : null,
        ),
        h('div', { className: 'ou-tile-value' }, props.value),
        h('div', { className: 'ou-tile-sub' }, props.sub),
        h(Meter, { percent: props.percent, limited: props.limited }),
      );
    }

    function WindowRow(props) {
      const w = props.win;
      const t = props.t;
      if (!w) return null;
      const limited = w.status === 'rate-limited';
      return h(
        'div',
        { className: 'ou-win' },
        h(
          'div',
          { className: 'ou-win-name' },
          h('span', null, props.label),
          h('span', { className: 'ou-chip' + (limited ? ' limit' : '') }, limited ? t('limit') : t('ok')),
        ),
        h(
          'div',
          null,
          h(Meter, { percent: w.percent, limited }),
          h(
            'div',
            { style: { fontSize: 11, color: 'var(--dsw-alias-label-secondary)', marginTop: 5, fontVariantNumeric: 'tabular-nums' } },
            t('used') + ' ' + pct(w.percent) + ' · ' + cny(w.usedCNY) + ' / ' + cny(w.budgetCNY),
          ),
        ),
        h('div', { className: 'ou-win-right' }, h('span', { style: { fontWeight: 600 } }, cny(w.leftCNY)), h('span', { className: 'ou-win-reset' }, fmtCountdown(w.resetsAt, t))),
      );
    }

    function Donut(props) {
      const items = props.items || [];
      const total = items.reduce((a, i) => a + (i.value || 0), 0);
      const R = 46;
      const C = 2 * Math.PI * R;
      const colors = [
        'var(--dsw-alias-brand-primary)',
        'var(--dsw-alias-state-success-primary)',
        'var(--dsw-alias-state-warn-primary)',
        'var(--dsw-alias-state-idle-primary)',
        'var(--dsw-alias-label-secondary)',
      ];
      let offset = 0;
      const segs = items.map((item, i) => {
        const len = (total > 0 ? item.value / total : 0) * C;
        const seg = h('circle', {
          key: item.key,
          cx: 60,
          cy: 60,
          r: R,
          fill: 'none',
          stroke: colors[i % colors.length],
          strokeWidth: 11,
          strokeDasharray: len + ' ' + (C - len),
          strokeDashoffset: -offset,
          transform: 'rotate(-90 60 60)',
          opacity: 0.9,
        });
        offset += len;
        return seg;
      });
      return h(
        'div',
        { className: 'ou-flex' },
        h(
          'svg',
          { width: 120, height: 120, viewBox: '0 0 120 120', style: { flex: '0 0 auto' } },
          h('circle', { cx: 60, cy: 60, r: R, fill: 'none', stroke: 'currentColor', strokeWidth: 11, opacity: 0.08 }),
          segs,
          h('text', { x: 60, y: 57, textAnchor: 'middle', fontSize: 15, fontWeight: 600, fill: 'currentColor', style: { fontVariantNumeric: 'tabular-nums' } }, cny(props.total)),
          h('text', { x: 60, y: 74, textAnchor: 'middle', fontSize: 9.5, fill: 'currentColor', opacity: 0.55 }, props.totalLabel || ''),
        ),
        h(
          'div',
          { className: 'ou-legend', style: { flex: '1 1 140px', minWidth: 0 } },
          items.map((item, i) =>
            h(
              'div',
              { className: 'ou-legend-row', key: item.key },
              h('span', { className: 'ou-dot', style: { background: colors[i % colors.length] } }),
              h('span', { className: 'ou-legend-name', title: item.label }, item.label),
              h('span', { className: 'ou-legend-val' }, cny(item.value)),
            ),
          ),
        ),
      );
    }

    function Spark(props) {
      const pts = props.points || [];
      if (pts.length < 2) return h('div', { className: 'ou-empty' }, props.emptyText || '');
      const W = 300;
      const H = 60;
      const max = Math.max(10, ...pts.map((p) => p.v));
      const step = W / (pts.length - 1);
      const path = pts.map((p, i) => (i === 0 ? 'M' : 'L') + (i * step).toFixed(1) + ' ' + (H - (p.v / max) * (H - 8) - 4).toFixed(1)).join(' ');
      return h(
        'svg',
        { className: 'ou-spark', viewBox: '0 0 ' + W + ' ' + H, preserveAspectRatio: 'none' },
        h('path', { d: path, fill: 'none', stroke: 'var(--dsw-alias-brand-primary)', strokeWidth: 1.8, strokeLinejoin: 'round', strokeLinecap: 'round' }),
        h('path', { d: path + ' L' + W + ' ' + H + ' L0 ' + H + ' Z', fill: 'var(--dsw-alias-brand-primary)', opacity: 0.12, stroke: 'none' }),
      );
    }

    /* ------------------------------- 数据 ------------------------------- */
    function useSummary() {
      const [data, setData] = useState(null);
      const [error, setError] = useState(null);
      const [busy, setBusy] = useState(false);
      const alive = useRef(true);

      const load = async (force) => {
        if (alive.current) setBusy(true);
        try {
          const res = await fetch(ENDPOINT + (force ? '?refresh=1' : ''), { cache: 'no-store' });
          if (!res.ok) throw new Error('HTTP ' + res.status);
          const json = await res.json();
          if (!alive.current) return;
          setData(json);
          setError(null);
        } catch (e) {
          if (alive.current) setError(e && e.message ? e.message : String(e));
        } finally {
          if (alive.current) setBusy(false);
        }
      };

      useEffect(() => {
        alive.current = true;
        load(false);
        const timer = setInterval(() => load(false), 60_000);
        return () => {
          alive.current = false;
          clearInterval(timer);
        };
      }, []);

      return { data, error, busy, reload: () => load(true) };
    }

    /* ------------------------------- 页面 ------------------------------- */
    function makePage(ctx) {
      const dict = () => {
        let id = 'zh';
        try {
          id = ctx.locale.getLocale().id || 'zh';
        } catch {
          /* 中文兜底 */
        }
        const base = DICT.zh;
        const other = DICT[id] || DICT[id.split('-')[0]] || base;
        return (key, vars) => {
          let text = other[key] != null ? other[key] : base[key] != null ? base[key] : key;
          if (vars) for (const k of Object.keys(vars)) text = String(text).replace('%' + k, String(vars[k]));
          return text;
        };
      };

      return function UsagePage() {
        const [localeTick, setLocaleTick] = useState(0);
        useEffect(() => {
          let off;
          try {
            off = ctx.locale.subscribe(() => setLocaleTick((n) => n + 1));
          } catch {
            off = undefined;
          }
          return () => {
            if (typeof off === 'function') off();
          };
        }, []);
        const t = useMemo(dict, [localeTick]);

        const { data, error, busy, reload } = useSummary();
        const [planId, setPlanId] = useState(null);
        const [query, setQuery] = useState('');
        const [sortBy, setSortBy] = useState('remain');

        useEffect(() => {
          if (data && data.activePlan && !planId) setPlanId(data.activePlan);
        }, [data, planId]);

        const activePlanId = planId || (data && data.activePlan) || 'go';
        const d = useMemo(() => derive(data, activePlanId), [data, activePlanId]);
        const trendAll = (data && data.trend) || [];
        const trend = useMemo(() => trendAll.filter((r) => r.plan === activePlanId), [trendAll, activePlanId]);
        const forecast = (data && data.forecast) || {};
        const local = (data && data.local) || null;
        const windows = d.windows;

        const choosePlan = async (id) => {
          setPlanId(id);
          try {
            await fetch(PLAN_ENDPOINT, {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ plan: id }),
            });
          } catch {
            /* 失败也保留本地选择，下次刷新会回到宿主值 */
          }
          reload();
        };

        const localItems = useMemo(() => {
          const rows = (local && local.byModel) || [];
          const mapped = rows.filter((r) => (r.costCNY || 0) > 0).slice(0, 5).map((r) => ({ key: r.key, label: r.modelId || r.key, value: r.costCNY || 0 }));
          const rest = rows.slice(5).reduce((a, r) => a + (r.costCNY || 0), 0);
          if (rest > 0) mapped.push({ key: 'others', label: '…', value: rest });
          return mapped;
        }, [local]);

        const trendPoints = useMemo(() => trend.filter((p) => p.monthly != null).map((p) => ({ v: p.monthly, at: p.at })), [trend]);

        const prevRemain = useMemo(() => {
          for (let i = trend.length - 1; i >= 0; i -= 1) if (trend[i].models) return trend[i].models;
          return null;
        }, [trend]);

        const shownModels = useMemo(() => {
          const q = query.trim().toLowerCase();
          let rows = d.models.slice();
          if (q) rows = rows.filter((m) => m.id.toLowerCase().includes(q) || String(m.name).toLowerCase().includes(q));
          const rank = (m) => (m.type === 'chat' ? 0 : m.type === 'decision' ? 1 : 2);
          rows.sort((a, b) => {
            if (sortBy === 'name') return String(a.name).localeCompare(String(b.name));
            if (sortBy === 'limit') return (b.limitUSD ?? -1) - (a.limitUSD ?? -1);
            if (sortBy === 'price') return (b.price.output ?? -1) - (a.price.output ?? -1);
            return rank(a) - rank(b) || (b.remain.minUSD ?? -1) - (a.remain.minUSD ?? -1);
          });
          return rows;
        }, [d, query, sortBy]);

        const maxRemain = useMemo(() => d.models.reduce((a, m) => Math.max(a, m.remain.minCNY || 0), 0), [d]);

        const worst = useMemo(() => {
          let worstPct = 0;
          for (const k of WINDOW_KEYS) {
            const w = windows[k];
            if (w && w.percent > worstPct) worstPct = w.percent;
          }
          return worstPct;
        }, [windows]);

        const localGoCost = useMemo(() => {
          const rows = (local && local.byModel) || [];
          return rows.filter((r) => r.provider === 'opencode-go').reduce((a, r) => a + (r.costCNY || 0), 0);
        }, [local]);

        const exportCsv = () => {
          const head = ['model', 'type', 'monthly_limit_usd', 'available_usd', 'available_cny', 'price_in_usd', 'price_out_usd', 'approx_tokens_m'];
          const lines = [head.join(',')];
          for (const m of d.models) {
            lines.push(
              [m.id, m.type, m.limitUSD ?? '', m.remain.minUSD != null ? m.remain.minUSD.toFixed(4) : '', m.remain.minCNY != null ? m.remain.minCNY.toFixed(2) : '', m.price.input ?? '', m.price.output ?? '', m.tokensM != null ? m.tokensM.toFixed(3) : ''].join(','),
            );
          }
          try {
            const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'opencode-go-' + activePlanId + '-' + new Date().toISOString().slice(0, 10) + '.csv';
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 2000);
          } catch {
            /* 环境不支持下载时静默 */
          }
        };

        const tile = (key, label, win) => {
          const limited = win && win.status === 'rate-limited';
          return h(KpiTile, {
            key,
            label,
            value: win ? cny(win.leftCNY) : '—',
            sub: win ? t('used') + ' ' + pct(win.percent) + ' · ' + fmtCountdown(win.resetsAt, t) : t('loading'),
            percent: win ? win.percent : 0,
            limited,
            chip: limited ? t('limit') : null,
          });
        };

        const header = h(
          'div',
          { className: 'ou-head' },
          h(
            'div',
            null,
            h('h1', { className: 'ou-title' }, h(PanelIcon, { size: 20, active: true }), t('title')),
            h('p', { className: 'ou-sub' }, t('subtitle')),
          ),
          h(
            'div',
            { className: 'ou-head-right' },
            h(
              'div',
              { className: 'ou-seg', role: 'tablist', 'aria-label': t('plan') },
              d.plans.map((p) =>
                h(
                  'button',
                  {
                    key: p.id,
                    type: 'button',
                    role: 'tab',
                    'aria-selected': p.id === activePlanId,
                    className: p.id === activePlanId ? 'on' : '',
                    onClick: () => choosePlan(p.id),
                    title: usd(p.usd) + (p.minMembers > 1 ? ' ' + t('perMember') + ' · ' + p.minMembers + t('minMembers') : '') + ' · ' + cny(p.cny),
                  },
                  p.label,
                  h('small', null, usd(p.usd) + (p.minMembers > 1 ? t('perMember') : '')),
                ),
              ),
            ),
            h('span', { className: 'ou-meta' }, (data ? t('updated') + ' ' + clockOf(data.at) : t('loading')) + (trend.length ? ' · ' + t('snapshots', { n: trend.length }) : '')),
            h('span', { className: 'ou-meta' }, t('rate') + ' ' + (d.rate ? d.rate.toFixed(2) : '—')),
            h('button', { type: 'button', className: 'ou-btn', onClick: () => reload(), disabled: busy }, busy ? t('refreshing') : t('refresh')),
            h('button', { type: 'button', className: 'ou-btn', onClick: exportCsv }, t('exportCsv')),
          ),
        );

        const body = (() => {
          if (error) {
            return h(
              'div',
              { className: 'ou-card' },
              h('div', { className: 'ou-empty' }, t('failed') + '：' + error),
              h('div', { style: { textAlign: 'center' } }, h('button', { type: 'button', className: 'ou-btn', onClick: () => reload() }, t('retry'))),
            );
          }
          if (!data) return h('div', { className: 'ou-card' }, h('div', { className: 'ou-empty' }, t('loading')));
          if (!data.plans || !data.plans.length || !data.usage) {
            return h('div', { className: 'ou-card' }, h('div', { className: 'ou-empty' }, data.message || t('staleHost')));
          }

          return h(
            React.Fragment,
            null,
            worst >= 100
              ? h('div', { className: 'ou-banner full' }, t('bannerFull'))
              : worst >= 80
                ? h('div', { className: 'ou-banner warn' }, t('bannerWarn') + ' · ' + pct(worst))
                : null,
            data.message ? h('div', { className: 'ou-banner warn' }, data.message) : null,
            h(
              'div',
              { className: 'ou-kpis' },
              tile('rolling', t('kpiRolling'), windows.rolling),
              tile('weekly', t('kpiWeekly'), windows.weekly),
              tile('monthly', t('kpiMonthly'), windows.monthly),
              h(KpiTile, {
                key: 'local',
                label: t('kpiLocal'),
                value: local ? cny(local.costCNY) : '—',
                sub: local ? t('sessions') + ' ' + int(local.sessions) + ' · ' + t('turns') + ' ' + int(local.turns) : t('loading'),
                percent: local && d.plan.usd ? ((localGoCost || 0) / (d.plan.usd * d.rate || 1)) * 100 : 0,
              }),
            ),
            h(
              'div',
              { className: 'ou-cols' },
              h(
                'div',
                { className: 'ou-card' },
                h('div', { className: 'ou-card-head' }, h('div', { className: 'ou-card-title' }, t('windowsCard')), h('div', { className: 'ou-card-hint' }, t('windowsHint'))),
                h(WindowRow, { label: t('kpiRolling'), win: windows.rolling, t }),
                h(WindowRow, { label: t('kpiWeekly'), win: windows.weekly, t }),
                h(WindowRow, { label: t('kpiMonthly'), win: windows.monthly, t }),
                h(
                  'div',
                  { className: 'ou-note' },
                  t('note1') + ' ' + t('reconcile') + '：' + t('official') + ' ' + cny(windows.monthly ? windows.monthly.usedCNY : null) + ' · ' + t('localGo') + ' ' + cny(localGoCost),
                ),
              ),
              h(
                'div',
                { className: 'ou-card' },
                h('div', { className: 'ou-card-head' }, h('div', { className: 'ou-card-title' }, t('distribute')), h('div', { className: 'ou-card-hint' }, t('distributeHint'))),
                localItems.length ? h(Donut, { items: localItems, total: local ? local.costCNY : 0, totalLabel: t('kpiLocal') }) : h('div', { className: 'ou-empty' }, t('noLocal')),
                local
                  ? h('div', { className: 'ou-note' }, t('tokensIn') + ' ' + int(local.input) + ' · ' + t('cacheRead') + ' ' + int(local.cacheRead) + ' · ' + t('tokensOut') + ' ' + int(local.output))
                  : null,
              ),
            ),
            h(
              'div',
              { className: 'ou-card', style: { marginBottom: 12 } },
              h('div', { className: 'ou-card-head' }, h('div', { className: 'ou-card-title' }, t('planCard')), h('div', { className: 'ou-card-hint' }, t('planNote'))),
              d.plans.map((p) =>
                h(
                  'div',
                  { className: 'ou-plan-row' + (p.id === activePlanId ? ' on' : ''), key: p.id },
                  h('span', null, p.label, p.id === activePlanId ? h('span', { className: 'ou-chip good' }, t('current')) : null),
                  h('span', null, usd(p.usd) + (p.minMembers > 1 ? t('perMember') : '')),
                  h('span', null, cny(p.cny)),
                  h('span', null, cny(p.cny * 0.2)),
                  h('span', null, cny(p.cny * 0.5)),
                  h('span', null, d.models.length && d.models[0].limitUSD != null ? usd(d.models[0].limitUSD) : '—'),
                ),
              ),
            ),
            h(
              'div',
              { className: 'ou-card', style: { marginBottom: 12 } },
              h('div', { className: 'ou-card-head' }, h('div', { className: 'ou-card-title' }, t('forecastCard')), h('div', { className: 'ou-card-hint' }, t('forecastHint'))),
              h(
                'div',
                { className: 'ou-forecast' },
                WINDOW_KEYS.map((k) => {
                  const f = forecast[k] || {};
                  const label = k === 'rolling' ? t('kpiRolling') : k === 'weekly' ? t('kpiWeekly') : t('kpiMonthly');
                  const eta = f.hoursToLimit;
                  return h(
                    'div',
                    { className: 'ou-forecast-item', key: k },
                    h('div', { className: 'ou-forecast-k' }, label + ' · ' + t('forecastRate')),
                    h('div', { className: 'ou-forecast-v' }, f.rate != null ? f.rate.toFixed(2) + ' ' + t('perHour') : '—'),
                    h(
                      'div',
                      { className: 'ou-forecast-k', style: { marginTop: 6 } },
                      t('forecastEta') + '：' +
                        (f.rate == null
                          ? t('forecastNone')
                          : eta == null
                            ? t('forecastSafe')
                            : eta < 1
                              ? Math.round(eta * 60) + t('minutes')
                              : eta < 48
                                ? eta.toFixed(1) + t('hours')
                                : (eta / 24).toFixed(1) + t('days')),
                    ),
                  );
                }),
              ),
            ),
            h(
              'div',
              { className: 'ou-card', style: { marginBottom: 12 } },
              h('div', { className: 'ou-card-head' }, h('div', { className: 'ou-card-title' }, t('modelsCard')), h('div', { className: 'ou-card-hint' }, t('modelsHint'))),
              h(
                'div',
                { className: 'ou-tools', style: { marginBottom: 10 } },
                h('input', { className: 'ou-input', value: query, placeholder: t('search'), onChange: (e) => setQuery(e.target.value) }),
                h(
                  'select',
                  { className: 'ou-select', value: sortBy, onChange: (e) => setSortBy(e.target.value) },
                  h('option', { value: 'remain' }, t('sortRemain')),
                  h('option', { value: 'limit' }, t('sortLimit')),
                  h('option', { value: 'price' }, t('sortPrice')),
                  h('option', { value: 'name' }, t('sortName')),
                ),
                h('span', { className: 'ou-meta' }, shownModels.length + ' / ' + d.models.length),
              ),
              h(
                'div',
                { className: 'ou-scroll' },
                h(
                  'table',
                  { className: 'ou-table' },
                  h(
                    'thead',
                    null,
                    h(
                      'tr',
                      null,
                      h('th', null, t('colModel')),
                      h('th', null, t('colType')),
                      h('th', { className: 'num' }, t('colMonth')),
                      h('th', { className: 'num' }, t('colLeft')),
                      h('th', null, ''),
                      h('th', { className: 'num' }, t('colTokens')),
                      h('th', { className: 'num' }, t('colPrice')),
                      h('th', { className: 'num' }, t('colTrend')),
                    ),
                  ),
                  h(
                    'tbody',
                    null,
                    shownModels.map((m) => {
                      const prev = prevRemain ? prevRemain[m.id] : null;
                      const deltaUSD = prev != null && m.remain.minUSD != null ? m.remain.minUSD - prev : null;
                      const deltaCNY = deltaUSD == null ? null : deltaUSD * d.rate;
                      const barPct = m.free ? 100 : maxRemain > 0 ? ((m.remain.minCNY || 0) / maxRemain) * 100 : 0;
                      return h(
                        'tr',
                        { key: m.id },
                        h(
                          'td',
                          null,
                          h(
                            'div',
                            { className: 'ou-model' },
                            h('span', { className: 'ou-model-name', title: m.name }, m.name),
                            h('span', { className: 'ou-model-id' }, m.id),
                          ),
                        ),
                        h(
                          'td',
                          null,
                          h('span', { className: 'ou-chip' }, typeLabel(t, m.type)),
                          m.training
                            ? h('span', { className: 'ou-chip warn', style: { marginLeft: 4 } }, t('trains'))
                            : m.zdr
                              ? h('span', { className: 'ou-chip good', style: { marginLeft: 4 } }, t('zdr'))
                              : h('span', { className: 'ou-chip warn', style: { marginLeft: 4 } }, t('notZdr')),
                        ),
                        h('td', { className: 'num' }, m.free ? t('free') : cny(m.limitCNY)),
                        h('td', { className: 'num', style: { fontWeight: 600 } }, m.free ? t('unlimited') : cny(m.remain.minCNY)),
                        h('td', null, h('div', { className: 'ou-track' }, h('i', { style: { width: barPct + '%' } }))),
                        h('td', { className: 'num', style: { color: 'var(--dsw-alias-label-secondary)' } }, mill(m.tokensM)),
                        h('td', { className: 'num', style: { color: 'var(--dsw-alias-label-secondary)' } }, (m.price.input == null ? '—' : '$' + m.price.input) + ' / ' + (m.price.output == null ? '—' : '$' + m.price.output)),
                        h(
                          'td',
                          { className: 'num' + (deltaCNY == null || Math.abs(deltaCNY) < 0.01 ? '' : deltaCNY < 0 ? ' ou-neg' : ' ou-pos') },
                          deltaCNY == null || Math.abs(deltaCNY) < 0.01 ? '—' : (deltaCNY > 0 ? '+' : '−') + cny(Math.abs(deltaCNY)),
                        ),
                      );
                    }),
                  ),
                ),
              ),
              h('div', { className: 'ou-note' }, t('note2')),
            ),
            h(
              'div',
              { className: 'ou-card' },
              h('div', { className: 'ou-card-head' }, h('div', { className: 'ou-card-title' }, t('trend')), h('div', { className: 'ou-card-hint' }, t('trendHint', { n: trendPoints.length }))),
              h(Spark, { points: trendPoints, emptyText: t('noLocal') }),
              h('div', { className: 'ou-note' }, t('note3')),
            ),
          );
        })();

        return h('div', { className: 'ou-page' }, h('style', null, css), header, body);
      };
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        try {
          ctx.locale.register(NS, 'zh', DICT.zh);
          ctx.locale.register(NS, 'en', DICT.en);
        } catch {
          /* 缺 locale 服务时组件仍用内置中文 */
        }

        const Page = makePage(ctx);

        ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_ID }, Page));

        ctx.slots.inject('sidebar.panellist', () =>
          ctx.slots.register(
            {
              name: 'sidebar.panellist',
              id: PANEL_ID,
              order: 40,
              label: () => {
                try {
                  const id = ctx.locale.getLocale().id || 'zh';
                  return (DICT[id] || DICT.zh).nav;
                } catch {
                  return DICT.zh.nav;
                }
              },
            },
            PanelIcon,
          ),
        );
      },
    };
  },
});

// The profile's live pictures (2026-11-01): the chain building, the week's ships and the fixes sent upstream.
// Each is an animated SVG in a light and a dark version, drawn from public data only, with no dependency.
// Every animation is CSS inside the SVG, so it plays where GitHub shows the image, and stops for readers who ask
// for reduced motion.

const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";
const MONO = "ui-monospace,SFMono-Regular,'SF Mono',Menlo,Consolas,monospace";
export const THEMES = {
  dark: { bg: '#0B0E11', panel: '#14181D', line: '#272D35', ink: '#E9ECF0', sec: '#94A0AD', faint: '#3A424D', lime: '#C2FB03', limeSoft: 'rgba(194,251,3,0.16)', base: '#0000FF', baseSoft: 'rgba(0,0,255,0.18)', baseText: '#E9ECF0' },
  light: { bg: '#F5F6F8', panel: '#FFFFFF', line: '#DDE1E7', ink: '#0B0E11', sec: '#535B66', faint: '#C5CBD3', lime: '#4F7A00', limeSoft: 'rgba(79,122,0,0.14)', base: '#0000FF', baseSoft: 'rgba(0,0,255,0.08)', baseText: '#0000FF' },
};
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const clip = (s, max) => (s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s);
const n = (v) => v.toLocaleString('en-US');
// HEY's own brand is spelled "HEY Research Lab" (founder, 2026-11-10); a feed that still carries the older spelling of
// HEY's own name is drawn in the current one. Every other project's name is drawn as HEY's API gives it.
const brand = (s) => String(s).replace(/\bHey(?= Research Lab\b)/g, 'HEY');
const REDUCED = '@media (prefers-reduced-motion: reduce){*{animation:none!important}}';

/** Every shipping or active project as a star; the newest ship at the centre, last week's ships lit. */
export function constellation(projects, theme, now = Date.now(), week7 = null) {
  const t = THEMES[theme];
  const w = 1200, h = 520, cx = 600, cy = 250, R = 225;
  const sorted = [...projects].sort((a, b) => (b.lastShippedAt ?? '').localeCompare(a.lastShippedAt ?? ''));
  const golden = Math.PI * (3 - Math.sqrt(5));
  const week = now - 7 * 86_400_000;
  const stars = sorted.map((p, i) => {
    const r = R * Math.sqrt((i + 0.5) / sorted.length);
    const a = i * golden;
    const x = (cx + r * Math.cos(a)).toFixed(1), y = (cy + r * Math.sin(a)).toFixed(1);
    const fresh = p.lastShippedAt && Date.parse(p.lastShippedAt) >= week;
    if (!fresh) return `<circle cx="${x}" cy="${y}" r="1.7" fill="${t.faint}"/>`;
    const delay = ((i * 0.37) % 6).toFixed(2);
    return `<circle class="p" style="animation-delay:-${delay}s" cx="${x}" cy="${y}" r="2.8" fill="${t.lime}"/>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(`${n(sorted.length)} Robinhood Chain projects HEY reads as shipping or active, the newest ship at the centre; lit ones shipped in the last 7 days`)}">
<style>.g{transform-origin:${cx}px ${cy}px;animation:spin 300s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}.p{animation:pulse 6s ease-in-out infinite}@keyframes pulse{0%,100%{opacity:.45}50%{opacity:1}}${REDUCED}</style>
<rect width="${w}" height="${h}" rx="14" fill="${t.bg}"/>
<circle cx="${cx}" cy="${cy}" r="${R + 18}" fill="none" stroke="${t.line}" stroke-dasharray="2 6"/>
<circle cx="${cx}" cy="${cy}" r="60" fill="${t.limeSoft}"/>
<g class="g">${stars}</g>
<text x="40" y="58" font-family="${MONO}" font-size="13" letter-spacing="2" fill="${t.lime}">ROBINHOOD CHAIN · LIVE</text>
<text x="40" y="96" font-family="${FONT}" font-size="30" font-weight="700" fill="${t.ink}">The chain,</text>
<text x="40" y="128" font-family="${FONT}" font-size="30" font-weight="700" fill="${t.ink}">building.</text>
<text x="40" y="160" font-family="${FONT}" font-size="15" fill="${t.sec}">${n(sorted.length)} projects HEY reads as</text>
<text x="40" y="180" font-family="${FONT}" font-size="15" fill="${t.sec}">shipping or active, newest ship</text>
<text x="40" y="200" font-family="${FONT}" font-size="15" fill="${t.sec}">at the centre.</text>
${[[week7?.shipped?.projects, 'projects shipped this week'], [week7?.shipped?.ships, 'ships, each with its source'], [week7?.newBuilders?.total, 'new Verified Builders'], [week7?.backToShipping?.total, 'back to shipping']].filter(([v]) => Number.isInteger(v)).map(([v, l], i) => `<text x="${w - 40}" y="${86 + i * 92}" text-anchor="end" font-family="${FONT}" font-size="36" font-weight="700" letter-spacing="-1" fill="${i === 0 ? t.lime : t.ink}">${n(v)}</text><text x="${w - 40}" y="${110 + i * 92}" text-anchor="end" font-family="${FONT}" font-size="15" fill="${t.sec}">${esc(l)}</text>`).join('')}
<circle cx="48" cy="${h - 52}" r="4" fill="${t.lime}"/><text x="60" y="${h - 47}" font-family="${FONT}" font-size="13" fill="${t.sec}">shipped in the last 7 days</text>
<circle cx="48" cy="${h - 30}" r="3" fill="${t.faint}"/><text x="60" y="${h - 25}" font-family="${FONT}" font-size="13" fill="${t.sec}">shipped earlier, still active</text>
<text x="${w - 40}" y="${h - 25}" text-anchor="end" font-family="${MONO}" font-size="12" fill="${t.sec}">heyresearch.xyz · every ship with its source</text>
</svg>
`;
}

/** The week's newest ships, one line at a time, as a feed reads. */
export function shipTicker(week, theme) {
  const t = THEMES[theme];
  // A title that is only a date says nothing about the ship (a changelog keyed by day): left out of the ticker.
  const items = (week.shipped?.items ?? []).filter((it) => it.latest?.title && !/^\d{4}-\d{2}-\d{2}$/.test(it.latest.title.trim())).slice(0, 7);
  const w = 1200, rowH = 44, top = 96, h = top + items.length * rowH + 52;
    const kind = (e) => ({ GITHUB_RELEASE: 'release', CODE_ACTIVITY: 'code', CONTRACT_DEPLOY_FOLLOWUP: 'deploy', CONTRACT_UPGRADE: 'upgrade', FEATURE_RELEASE: 'feature' }[e] ?? 'ship');
  const rows = items.map((it, i) => {
    const y = top + i * rowH;
    const delay = (0.2 + i * 0.15).toFixed(2);
    const day = (it.latest.publishedAt ?? '').slice(0, 10);
    return `<g class="r" style="animation-delay:${delay}s">
<rect x="32" y="${y - 26}" width="${w - 64}" height="${rowH - 8}" rx="9" fill="${t.panel}" stroke="${t.line}"/>
<text x="52" y="${y}" font-family="${MONO}" font-size="13" fill="${t.lime}">${esc(kind(it.latest.eventType))}</text>
<text x="140" y="${y}" font-family="${FONT}" font-size="16" font-weight="600" fill="${t.ink}">${esc(clip(brand(it.project?.name ?? ''), 28))}</text>
<text x="420" y="${y}" font-family="${FONT}" font-size="15" fill="${t.sec}">${esc(clip(it.latest.title, 62))}</text>
<text x="${w - 52}" y="${y}" text-anchor="end" font-family="${MONO}" font-size="13" fill="${t.sec}">${esc(day)}</text>
</g>`;
  }).join('\n');
  const summary = week.shipped ? `${n(week.shipped.ships)} ships from ${n(week.shipped.projects)} projects in the last 7 days` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(`Shipped this week on Robinhood Chain: ${summary}`)}">
<style>.r{animation:in .7s ease-out both}@keyframes in{from{opacity:0;transform:translateY(6px)}}.s{animation:sweep ${(items.length * 1.2).toFixed(1)}s steps(${items.length}) infinite}@keyframes sweep{from{transform:translateY(0)}to{transform:translateY(${items.length * rowH}px)}}.c{animation:blink 1s steps(1) infinite}@keyframes blink{50%{opacity:0}}${REDUCED}</style>
<rect width="${w}" height="${h}" rx="14" fill="${t.bg}"/>
<text x="32" y="50" font-family="${MONO}" font-size="13" letter-spacing="2" fill="${t.lime}">SHIPPED THIS WEEK<tspan class="c"> ▌</tspan></text>

<text x="${w - 32}" y="50" text-anchor="end" font-family="${FONT}" font-size="14" fill="${t.sec}">${esc(summary)}</text>
${rows}
${items.length ? `<rect class="s" x="32" y="${top - 26}" width="4" height="${rowH - 8}" rx="2" fill="${t.lime}"/>` : ''}
<text x="32" y="${h - 20}" font-family="${MONO}" font-size="12" fill="${t.sec}">Every ship with its source: heyresearch.xyz/ships</text>
</svg>
`;
}

/** One square per repository HEY sent a fix to: merged lit, open outlined, closed dim. */
export function fixesMap(prs, repoOf, theme) {
  const t = THEMES[theme];
  const byRepo = new Map();
  for (const pr of prs) {
    const repo = repoOf(pr);
    const state = pr.pull_request?.merged_at ? 'merged' : pr.state === 'open' ? 'open' : 'closed';
    const rank = { merged: 3, open: 2, closed: 1 };
    if (!byRepo.has(repo) || rank[state] > rank[byRepo.get(repo)]) byRepo.set(repo, state);
  }
  const order = { merged: 0, open: 1, closed: 2 };
  const repos = [...byRepo.entries()].sort((a, b) => order[a[1]] - order[b[1]] || a[0].localeCompare(b[0]));
  const w = 1200, cols = 37, size = 22, gap = 6, left = 40, top = 104;
  const rowsN = Math.ceil(repos.length / cols);
  const h = top + rowsN * (size + gap) + 62;
  const cells = repos.map(([repo, state], i) => {
    const x = left + (i % cols) * (size + gap), y = top + Math.floor(i / cols) * (size + gap);
    const title = `<title>${esc(`${repo}: ${state}`)}</title>`;
    if (state === 'merged') return `<rect class="m" style="animation-delay:${((i * 0.23) % 4).toFixed(2)}s" x="${x}" y="${y}" width="${size}" height="${size}" rx="5" fill="${t.lime}">${title}</rect>`;
    if (state === 'open') return `<rect x="${x + 0.75}" y="${y + 0.75}" width="${size - 1.5}" height="${size - 1.5}" rx="5" fill="${t.panel}" stroke="${t.sec}" stroke-width="1.5">${title}</rect>`;
    return `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="5" fill="${t.line}">${title}</rect>`;
  }).join('');
  const count = (s) => repos.filter(([, st]) => st === s).length;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(`Fixes sent to ${repos.length} repositories: ${count('merged')} merged, ${count('open')} open`)}">
<style>.m{animation:glow 4s ease-in-out infinite}@keyframes glow{0%,100%{opacity:.7}50%{opacity:1}}${REDUCED}</style>
<rect width="${w}" height="${h}" rx="14" fill="${t.bg}"/>
<text x="40" y="52" font-family="${MONO}" font-size="13" letter-spacing="2" fill="${t.lime}">FIXES WE SENT UPSTREAM</text>
<text x="40" y="82" font-family="${FONT}" font-size="15" fill="${t.sec}">One square per repository we don’t own. Each fix is the team’s call to take.</text>
${cells}
<rect x="40" y="${h - 38}" width="12" height="12" rx="3" fill="${t.lime}"/><text x="60" y="${h - 28}" font-family="${FONT}" font-size="13" fill="${t.sec}">merged · ${n(count('merged'))}</text>
<rect x="170" y="${h - 38}" width="12" height="12" rx="3" fill="${t.panel}" stroke="${t.sec}"/><text x="190" y="${h - 28}" font-family="${FONT}" font-size="13" fill="${t.sec}">open · ${n(count('open'))}</text>
<rect x="290" y="${h - 38}" width="12" height="12" rx="3" fill="${t.line}"/><text x="310" y="${h - 28}" font-family="${FONT}" font-size="13" fill="${t.sec}">closed · ${n(count('closed'))}</text>
<text x="${w - 40}" y="${h - 28}" text-anchor="end" font-family="${MONO}" font-size="12" fill="${t.sec}">heyresearch.xyz/contributions</text>
</svg>
`;
}

// ---------------------------------------------------------------- charts (2026-11-01)

/** Rounds a maximum up to a tidy axis top, and the ticks under it. */
function axis(max, count = 4) {
  if (max <= 0) return { top: 1, ticks: [0, 1] };
  const raw = max / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw);
  const top = Math.ceil(max / step) * step;
  return { top, ticks: Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step) };
}
const compact = (v) => (v >= 1000 ? `${(v / 1000).toFixed(v >= 10000 ? 0 : 1).replace(/\.0$/, '')}K` : n(v));
const shortDay = (d) => { const [, m, day] = d.split('-'); return `${Number(day)} ${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][Number(m) - 1]}`; };

/** Token launches a day against builders shipping a day, the same 14 days, each on its own scale. */
export function launchesVsBuilders(chain, theme) {
  const t = THEMES[theme];
  const days = (chain.days ?? []).filter((d) => Number.isFinite(d.launches) && Number.isFinite(d.buildersShipping));
  const w = 1200, h = 470, left = 92, right = 40, plotW = w - left - right;
  const panels = [
    { key: 'launches', label: 'Token launches a day', top: 104, height: 110, color: t.faint, value: (d) => d.launches },
    { key: 'builders', label: 'Builders who shipped that day', top: 290, height: 110, color: t.lime, value: (d) => d.buildersShipping },
  ];
  const bw = plotW / Math.max(days.length, 1);
  const today = days.at(-1)?.day;
  const parts = panels.map((panel) => {
    const max = Math.max(...days.map(panel.value));
    const { top, ticks } = axis(max, 3);
    const y = (v) => panel.top + panel.height - (v / top) * panel.height;
    const grid = ticks.map((tick) => `<line x1="${left}" x2="${w - right}" y1="${y(tick).toFixed(1)}" y2="${y(tick).toFixed(1)}" stroke="${t.line}"/><text x="${left - 10}" y="${(y(tick) + 4).toFixed(1)}" text-anchor="end" font-family="${MONO}" font-size="11" fill="${t.sec}">${compact(tick)}</text>`).join('');
    const bars = days.map((d, i) => {
      const v = panel.value(d), x = left + i * bw + bw * 0.18, bh = (v / top) * panel.height;
      const partial = d.day === today;
      return `<rect class="b" style="animation-delay:${(i * 0.05).toFixed(2)}s" x="${x.toFixed(1)}" y="${(panel.top + panel.height - bh).toFixed(1)}" width="${(bw * 0.64).toFixed(1)}" height="${bh.toFixed(1)}" rx="3" fill="${panel.color}" opacity="${partial ? 0.45 : 1}"><title>${esc(`${d.day}: ${n(v)}${partial ? ' (day in progress)' : ''}`)}</title></rect>`;
    }).join('');
    return `<text x="${left}" y="${panel.top - 16}" font-family="${FONT}" font-size="15" font-weight="600" fill="${t.ink}">${esc(panel.label)}</text>${grid}${bars}`;
  }).join('');
  const labels = days.map((d, i) => (i % 2 === 0 || i === days.length - 1 ? `<text x="${(left + i * bw + bw / 2).toFixed(1)}" y="${h - 46}" text-anchor="middle" font-family="${MONO}" font-size="11" fill="${t.sec}">${esc(shortDay(d.day))}</text>` : '')).join('');
  const first = days[0], launched = days.slice(0, -1).reduce((sum, d) => sum + (d.launches ?? 0), 0);
  const builders = days.slice(0, -1).map((d) => d.buildersShipping);
  const range = builders.length ? `${Math.min(...builders)} to ${Math.max(...builders)}` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(`Token launches a day and builders who shipped a day on Robinhood Chain, ${first?.day} to ${days.at(-1)?.day}`)}">
<style>.b{transform-box:fill-box;transform-origin:bottom;animation:grow .9s ease-out both}@keyframes grow{from{transform:scaleY(0)}}${REDUCED}</style>
<rect width="${w}" height="${h}" rx="14" fill="${t.bg}"/>
<text x="40" y="44" font-family="${MONO}" font-size="13" letter-spacing="2" fill="${t.lime}">THE LAST 14 DAYS ON ROBINHOOD CHAIN</text>
<text x="${w - 40}" y="44" text-anchor="end" font-family="${FONT}" font-size="14" fill="${t.sec}">${esc(`${compact(launched)} token launches in ${days.length - 1} full days. ${range} builders shipped on each of them.`)}</text>
${parts}
${labels}
<text x="40" y="${h - 20}" font-family="${MONO}" font-size="12" fill="${t.sec}">Today's bars are lighter: the day is still being read. Source: heyresearch.xyz/api/chain</text>
</svg>
`;
}

/** A cumulative line with its area, labelled at the end; points are { x: label, y: value }. */
function lineChart({ points, theme, title, caption, note, label, w = 1200, h = 360, series2 }) {
  const t = THEMES[theme];
  const left = 76, right = 150, top = 92, plotH = h - top - 70, plotW = w - left - right;
  const max = Math.max(...points.map((p) => p.y), ...(series2?.points ?? []).map((p) => p.y));
  const { top: yTop, ticks } = axis(max, 4);
  const X = (i) => left + (points.length === 1 ? plotW : (i / (points.length - 1)) * plotW);
  const Y = (v) => top + plotH - (v / yTop) * plotH;
  const path = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(p.y).toFixed(1)}`).join('');
  const area = `${path(points)}L${X(points.length - 1).toFixed(1)},${Y(0).toFixed(1)}L${X(0).toFixed(1)},${Y(0).toFixed(1)}Z`;
  const grid = ticks.map((tick) => `<line x1="${left}" x2="${w - right}" y1="${Y(tick).toFixed(1)}" y2="${Y(tick).toFixed(1)}" stroke="${t.line}"/><text x="${left - 10}" y="${(Y(tick) + 4).toFixed(1)}" text-anchor="end" font-family="${MONO}" font-size="11" fill="${t.sec}">${compact(tick)}</text>`).join('');
  const every = Math.max(1, Math.ceil(points.length / 7));
  const xl = points.map((p, i) => (i % every === 0 || i === points.length - 1 ? `<text x="${X(i).toFixed(1)}" y="${top + plotH + 22}" text-anchor="middle" font-family="${MONO}" font-size="11" fill="${t.sec}">${esc(p.x)}</text>` : '')).join('');
  const end = points.at(-1);
  const second = series2
    ? `<path class="ln" d="${path(series2.points)}" fill="none" stroke="${t.sec}" stroke-width="2.5" stroke-dasharray="1 0"/><circle cx="${X(series2.points.length - 1).toFixed(1)}" cy="${Y(series2.points.at(-1).y).toFixed(1)}" r="4.5" fill="${t.sec}"/><text x="${(X(series2.points.length - 1) + 12).toFixed(1)}" y="${(Y(series2.points.at(-1).y) + 5).toFixed(1)}" font-family="${FONT}" font-size="14" fill="${t.sec}">${esc(`${n(series2.points.at(-1).y)} ${series2.label}`)}</text>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(`${title}: ${caption}`)}">
<style>.ln{stroke-dasharray:3000;animation:draw 2.4s ease-out both}@keyframes draw{from{stroke-dashoffset:3000}}.ar{animation:fade 2.4s ease-out both}@keyframes fade{from{opacity:0}}${REDUCED}</style>
<rect width="${w}" height="${h}" rx="14" fill="${t.bg}"/>
<text x="40" y="44" font-family="${MONO}" font-size="13" letter-spacing="2" fill="${t.lime}">${esc(title)}</text>
<text x="40" y="70" font-family="${FONT}" font-size="15" fill="${t.sec}">${esc(caption)}</text>
${grid}${xl}
<path class="ar" d="${area}" fill="${t.limeSoft}"/>
${second}
<path class="ln" d="${path(points)}" fill="none" stroke="${t.lime}" stroke-width="3" stroke-linejoin="round"/>
<circle cx="${X(points.length - 1).toFixed(1)}" cy="${Y(end.y).toFixed(1)}" r="5" fill="${t.lime}"/>
<text x="${(X(points.length - 1) + 12).toFixed(1)}" y="${(Y(end.y) + 5).toFixed(1)}" font-family="${FONT}" font-size="15" font-weight="700" fill="${t.ink}">${esc(`${n(end.y)} ${label}`)}</text>
<text x="40" y="${h - 18}" font-family="${MONO}" font-size="12" fill="${t.sec}">${esc(note)}</text>
</svg>
`;
}

/** Agents registered on Robinhood Chain (ERC-8004), the running total by day; HEY is agent #8783. */
export function agentsChart(stats, theme) {
  const days = (stats.erc8004Registrations?.days ?? []).filter((d) => d.complete !== false);
  const points = days.map((d) => ({ x: shortDay(d.day), y: d.cumulative }));
  return lineChart({
    points, theme,
    title: 'AI AGENTS REGISTERED ON ROBINHOOD CHAIN',
    caption: 'The ERC-8004 Identity Registry, read from the chain each day. HEY is one of them, agent #8783.',
    note: 'Counts only, no owner or agent kept. Source: heyresearch.xyz/developers/agents/stats',
    label: 'agents',
  });
}

/** Pull requests sent upstream and merged, the running totals by day. */
export function fixesTimeline(prs, theme) {
  const day = (iso) => iso.slice(0, 10);
  const first = prs.map((p) => day(p.created_at)).sort()[0];
  const today = new Date().toISOString().slice(0, 10);
  const days = [];
  for (let d = new Date(`${first}T00:00:00Z`); day(d.toISOString()) <= today; d.setUTCDate(d.getUTCDate() + 1)) days.push(day(d.toISOString()));
  const sent = days.map((d) => ({ x: shortDay(d), y: prs.filter((p) => day(p.created_at) <= d).length }));
  const merged = days.map((d) => ({ x: shortDay(d), y: prs.filter((p) => p.pull_request?.merged_at && day(p.pull_request.merged_at) <= d).length }));
  return lineChart({
    points: sent, theme,
    title: 'FIXES SENT UPSTREAM, DAY BY DAY',
    caption: 'Pull requests we opened in repositories we do not own (lime), and how many their teams merged (grey).',
    note: 'Every fix, open, merged or closed: heyresearch.xyz/contributions',
    label: 'sent',
    series2: { points: merged, label: 'merged' },
  });
}

/** HEY as one agent on three chains: its ERC-8004 registrations and what an agent gets. */
export function agentCard(theme) {
  const t = THEMES[theme];
  const w = 1200, h = 300;
  const chains = [
    ['Robinhood Chain', '#8783', 'eip155:4663'],
    ['Ethereum', '#56081', 'eip155:1'],
    ['Base', '#1148006', 'eip155:8453'],
  ];
  const tiles = chains.map(([name, id, caip], i) => {
    const y = 74 + i * 66;
    return `<g><rect x="40" y="${y}" width="380" height="54" rx="10" fill="${t.panel}" stroke="${t.line}"/>
<rect x="40" y="${y + 12}" width="4" height="30" rx="2" fill="${t.lime}"/>
<text x="62" y="${y + 24}" font-family="${FONT}" font-size="16" font-weight="600" fill="${t.ink}">${esc(name)}</text>
<text x="62" y="${y + 43}" font-family="${MONO}" font-size="12" fill="${t.sec}">${esc(caip)}</text>
<text x="400" y="${y + 34}" text-anchor="end" font-family="${MONO}" font-size="18" font-weight="600" fill="${t.ink}">${esc(id)}</text></g>`;
  }).join('');
  const wires = chains.map((_, i) => `<path class="w" style="animation-delay:${(i * 0.4).toFixed(1)}s" d="M420 ${101 + i * 66} C 480 ${101 + i * 66} 480 160 540 160" fill="none" stroke="${t.lime}" stroke-width="2" opacity=".55"/>`).join('');
  const services = [['MCP server', 'heyresearch.xyz/mcp'], ['A2A agent card', '/.well-known/agent-card.json'], ['Public API', 'OpenAPI 3.1'], ['llms.txt', 'heyresearch.xyz/llms.txt']];
  const svc = services.map(([a, b], i) => `<rect x="580" y="${92 + i * 44}" width="580" height="36" rx="8" fill="${t.panel}" stroke="${t.line}"/><text x="598" y="${115 + i * 44}" font-family="${FONT}" font-size="15" fill="${t.ink}">${esc(a)}</text><text x="1142" y="${115 + i * 44}" text-anchor="end" font-family="${MONO}" font-size="13" fill="${t.sec}">${esc(b)}</text>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="HEY Research Lab is one ERC-8004 agent on Robinhood Chain (#8783), Ethereum (#56081) and Base (#1148006), with an MCP server, an A2A card, a public API and llms.txt; free, no key, no wallet">
<style>.w{stroke-dasharray:6 6;animation:flow 1.6s linear infinite}@keyframes flow{to{stroke-dashoffset:-24}}${REDUCED}</style>
<rect width="${w}" height="${h}" rx="14" fill="${t.bg}"/>
<text x="40" y="48" font-family="${MONO}" font-size="13" letter-spacing="2" fill="${t.lime}">ONE AGENT · THREE CHAINS · ERC-8004</text>
<text x="580" y="48" font-family="${FONT}" font-size="15" fill="${t.sec}">What an agent gets, free, with no key and no wallet</text>
${tiles}${wires}
<circle cx="545" cy="160" r="6" fill="${t.lime}"/>
${svc}
<text x="40" y="${h - 20}" font-family="${MONO}" font-size="12" fill="${t.sec}">Registration file: heyresearch.xyz/.well-known/agent-registration.json</text>
</svg>
`;
}

// ---------------------------------------------------------------- credited advisories (2026-11-03)

const isoWeekStart = (iso) => {
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
};

/**
 * One square per private advisory we filed on GitHub. Published ones (read live, crediting hey-research-lab) are filled,
 * accepted-but-unpublished ones outlined, the rest faint; then the published ones by the week GitHub published them.
 * The unpublished side is counts only, from github.com/hey-research-lab/security's data/advisories.json: a project is
 * named only when that file names it.
 */
export function creditedAdvisories({ hand, published }, theme, now = new Date()) {
  const t = THEMES[theme];
  const rows = hand.acceptedOrPublished.named.map((p) => {
    const live = published.filter((a) => a.project === p.project).length;
    return { label: p.project, published: live, accepted: Math.max(p.count - live, 0) };
  });
  // Accepted but not yet public: a count only, never a project (2026-12-03).
  const awaiting = hand.states?.acceptedNotPublished ?? hand.acceptedOrPublished.unnamed;
  if (awaiting) rows.push({ label: 'Accepted, not yet public', published: 0, accepted: awaiting });
  const acceptedOrPublished = Math.max(hand.acceptedOrPublished.total, rows.reduce((s, r) => s + r.published + r.accepted, 0));
  // The rest of what we filed, by its state on GitHub (data/advisories.json's states); without them, one row as before.
  const st = hand.states;
  if (st && [st.triage, st.closed, st.notReachable].every(Number.isInteger)) {
    if (st.triage) rows.push({ label: 'In triage', published: 0, accepted: 0, filed: st.triage });
    if (st.closed + st.notReachable) rows.push({ label: 'Closed, or no longer reachable', published: 0, accepted: 0, filed: st.closed + st.notReachable, note: `${st.closed} closed · ${st.notReachable} unreachable` });
  } else {
    const waiting = Math.max(hand.filed.advisories - acceptedOrPublished, 0);
    if (waiting) rows.push({ label: 'Filed, not accepted or published', published: 0, accepted: 0, filed: waiting });
  }
  const publishedTotal = published.length;

  const w = 1200, top = 112, rowH = 46, size = 22, gap = 7, sq = 650;
  // A row wraps its squares onto more lines once it reaches the right edge (the filed row runs to dozens).
  // The ones that are not public (in triage, closed) are drawn smaller, so the published ones stay what the eye meets.
  const grid = (cell, space) => ({ cell, step: cell + space, perLine: Math.floor((w - 40 - 56 - sq) / (cell + space)) });
  const full = grid(size, gap), small = { ...grid(12, 5), perLine: 18 }; // 18 leaves room for the note after the last square
  let cursor = top;
  const squares = rows.map((r, i) => {
    const y = cursor;
    const total = r.published + r.accepted + (r.filed ?? 0);
    const g = r.filed ? small : full;
    const lines = Math.max(1, Math.ceil(total / g.perLine));
    cursor += rowH + (lines - 1) * g.step;
    const inset = r.filed ? 5 : 0;
    const at = (k) => ({ x: sq + (k % g.perLine) * g.step, y: y + inset + Math.floor(k / g.perLine) * g.step });
    const cells = [];
    for (let k = 0; k < r.published; k++) { const c = at(k); cells.push(`<rect class="m" style="animation-delay:${((i + k) * 0.31 % 4).toFixed(2)}s" x="${c.x}" y="${c.y}" width="${size}" height="${size}" rx="5" fill="${t.lime}"/>`); }
    for (let k = 0; k < r.accepted; k++) { const c = at(r.published + k); cells.push(`<rect x="${c.x + 0.75}" y="${c.y + 0.75}" width="${size - 1.5}" height="${size - 1.5}" rx="5" fill="${t.panel}" stroke="${t.lime}" stroke-width="1.5"/>`); }
    for (let k = 0; k < (r.filed ?? 0); k++) { const c = at(k); cells.push(`<rect x="${c.x}" y="${c.y}" width="${g.cell}" height="${g.cell}" rx="3" fill="${t.line}"/>`); }
    const note = r.filed ? (r.note ?? `${r.filed}`) : [r.published && `${r.published} published`, r.accepted && `${r.accepted} accepted`].filter(Boolean).join(' · ');
    const end = at(total - 1);
    return `<text x="380" y="${y + 16}" font-family="${FONT}" font-size="15" font-weight="${r.filed ? 400 : 600}" fill="${r.filed ? t.sec : t.ink}">${esc(r.label)}</text>${cells.join('')}<text x="${end.x + g.cell + 8}" y="${end.y + (r.filed ? 10 : 16)}" font-family="${MONO}" font-size="12" fill="${t.sec}">${esc(note)}</text>`;
  }).join('\n');
  const weeksTop = Math.max(cursor, top + 230) + 40;
  const h = weeksTop + 196;

  // Published by the week GitHub published them, from the first such week to this one.
  const weeks = [];
  if (published.length) {
    const first = published.map((a) => isoWeekStart(a.publishedAt)).sort()[0];
    const last = isoWeekStart(now.toISOString());
    for (let d = new Date(`${first}T00:00:00Z`); d.toISOString().slice(0, 10) <= last; d.setUTCDate(d.getUTCDate() + 7)) weeks.push(d.toISOString().slice(0, 10));
  }
  // The tallest week fits the 100 px under the heading: a busy week draws thinner bricks, never taller ones.
  const most = Math.max(1, ...weeks.map((wk) => published.filter((a) => isoWeekStart(a.publishedAt) === wk).length));
  const bw = 64, brickGap = most > 12 ? 2 : 3, unit = Math.max(2, Math.min(14, Math.floor(100 / most) - brickGap)), baseY = weeksTop + 126;
  const weekBars = weeks.map((wk, i) => {
    const count = published.filter((a) => isoWeekStart(a.publishedAt) === wk).length;
    const x = 380 + i * (bw + 16);
    const stack = Array.from({ length: count }, (_, k) => `<rect x="${x + 12}" y="${baseY - (k + 1) * (unit + brickGap)}" width="${bw - 24}" height="${unit}" rx="3" fill="${t.lime}"/>`).join('');
    return `${stack}<text x="${x + bw / 2}" y="${baseY + 20}" text-anchor="middle" font-family="${MONO}" font-size="11" fill="${t.sec}">${esc(shortDay(wk))}</text><text x="${x + bw / 2}" y="${baseY - count * (unit + brickGap) - 8}" text-anchor="middle" font-family="${MONO}" font-size="12" fill="${t.ink}">${count}</text>`;
  }).join('');
  const total = (value, label, y, lit) => `<text x="40" y="${y}" font-family="${FONT}" font-size="40" font-weight="700" letter-spacing="-1" fill="${lit ? t.lime : t.ink}">${esc(n(value))}</text><text x="40" y="${y + 24}" font-family="${FONT}" font-size="14" fill="${t.sec}">${esc(label)}</text>`;
  const asOf = shortDay(hand.asOf);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(`Security advisories that credit HEY Research Lab: ${hand.filed.advisories} filed privately on GitHub across ${hand.filed.projects} projects, ${acceptedOrPublished} accepted or published, ${publishedTotal} published`)}">
<style>.m{animation:glow 4s ease-in-out infinite}@keyframes glow{0%,100%{opacity:.72}50%{opacity:1}}${REDUCED}</style>
<rect width="${w}" height="${h}" rx="14" fill="${t.bg}"/>
<text x="40" y="50" font-family="${MONO}" font-size="13" letter-spacing="2" fill="${t.lime}">SECURITY ADVISORIES THAT CREDIT US</text>
<text x="40" y="78" font-family="${FONT}" font-size="15" fill="${t.sec}">One square per advisory we filed privately on GitHub. Filled: published with our credit. Outlined: accepted by the team, not yet published.</text>
${total(hand.filed.advisories, `filed, across ${n(hand.filed.projects)} projects`, top + 30, false)}
${total(acceptedOrPublished, 'accepted or published', top + 110, false)}
${total(publishedTotal, 'published with our credit', top + 190, true)}
<line x1="340" x2="340" y1="${top - 6}" y2="${h - 50}" stroke="${t.line}"/>
${squares}
<text x="380" y="${weeksTop + 6}" font-family="${FONT}" font-size="15" font-weight="600" fill="${t.ink}">Published, by week</text>
<line x1="380" x2="${w - 40}" y1="${baseY}" y2="${baseY}" stroke="${t.line}"/>
${weekBars}
<text x="40" y="${h - 20}" font-family="${MONO}" font-size="12" fill="${t.sec}">${esc(`Published: read daily from GitHub. Not yet public: counts only, read on ${asOf}. Policy: github.com/hey-research-lab/security`)}</text>
</svg>
`;
}

// ---------------------------------------------------------------- the hero, launchpads and the validator (2026-11-13)

/**
 * The profile's hero: HEY's line on the left, and on the right the last 14 days on Robinhood Chain as columns of squares,
 * one square for every five builders HEY read shipping that day (rounded up), today's column lighter while it is read.
 * Under the line, the seven chains as HEY stages them: Robinhood Chain, then Base, Ethereum, BNB Smart Chain and Elysium
 * (website, API and MCP), then Solana and Algorand on a second row (website only). Complete at rest: the squares only rise in.
 */
export function hero({ chain, builders, pages, baseChain, preview }, theme) {
  const t = THEMES[theme];
  const w = 1200, h = 424;
  const days = (chain.days ?? []).filter((d) => Number.isFinite(d.buildersShipping)).slice(-14);
  const today = days.at(-1)?.day;
  const per = 5, base = 332;
  const rowsMax = Math.max(1, ...days.map((d) => Math.ceil(d.buildersShipping / per)));
  const colW = Math.max(8, Math.min(20, Math.floor(224 / rowsMax))), gap = colW >= 16 ? 5 : colW >= 12 ? 4 : 3, size = colW - gap;
  const gridRight = w - 56, gridLeft = gridRight - days.length * colW + gap;
  const cols = days.map((d, i) => {
    const count = Math.ceil(d.buildersShipping / per);
    const x = gridLeft + i * colW;
    const partial = d.day === today;
    const cells = Array.from({ length: count }, (_, k) => {
      const y = base - (k + 1) * colW + gap;
      const delay = (i * 0.06 + k * 0.035).toFixed(2);
      return `<rect class="q" style="animation-delay:${delay}s" x="${x}" y="${y}" width="${size}" height="${size}" rx="${(size / 4).toFixed(1)}" fill="${t.lime}" opacity="${partial ? 0.4 : k === count - 1 ? 1 : 0.82}"/>`;
    }).join('');
    const label = i === 0 || i === days.length - 1 ? `<text x="${x + size / 2}" y="${base + 22}" text-anchor="middle" font-family="${MONO}" font-size="11" fill="${t.sec}">${esc(shortDay(d.day))}</text>` : '';
    return `<g><title>${esc(`${d.day}: ${n(d.buildersShipping)} builders shipped${partial ? ' (day in progress)' : ''}`)}</title>${cells}</g>${label}`;
  }).join('');
  // Robinhood Chain's chip in HEY's green; the chains added since in neutral chips, never pooled with home's count:
  // the four the API and MCP also read beside it, and the two on the website only on a row of their own.
  const chip = (x, label, sub, accent, soft, y = 300) => {
    const wch = 24 + label.length * 8.6 + sub.length * 7.2 + 16;
    return `<g><rect x="${x}" y="${y}" width="${wch.toFixed(0)}" height="36" rx="18" fill="${soft}" stroke="${accent}"/>
<circle cx="${x + 20}" cy="${y + 18}" r="4.5" fill="${accent}"/>
<text x="${x + 34}" y="${y + 23}" font-family="${FONT}" font-size="15" font-weight="600" fill="${t.ink}">${esc(label)}<tspan font-weight="400" fill="${t.sec}">${esc(sub)}</tspan></text></g>`;
  };
  const homeSub = ` · home · ${n(builders)} Verified Builders`;
  const homeW = 24 + 'Robinhood Chain'.length * 8.6 + homeSub.length * 7.2 + 16;
  const baseLine = Number.isFinite(baseChain?.verifiedBuilders) ? `${n(baseChain.verifiedBuilders)} Verified Builders on Base` : null;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(`HEY Research Lab: the public record of building onchain, every ship with its source. Live on Robinhood Chain, Base, Ethereum, BNB Smart Chain and Elysium; Solana and Algorand on the website only${preview ? '; a first preview of Arbitrum One' : ''}. Robinhood Chain, home: ${n(builders)} Verified Builders, ${n(pages)} project pages.${baseLine ? ` ${baseLine}.` : ''} Each chain is counted on its own.`)}">
<style>.q{transform-box:fill-box;transform-origin:bottom;animation:rise .6s ease-out both}@keyframes rise{from{opacity:0;transform:scaleY(.2)}}.k{animation:blink 1.1s steps(1) infinite}@keyframes blink{50%{opacity:0}}${REDUCED}</style>
<rect width="${w}" height="${h}" rx="16" fill="${t.bg}"/>
<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="15.5" fill="none" stroke="${t.line}"/>
<rect x="48" y="50" width="14" height="14" rx="3" fill="${t.lime}"/>
<text x="72" y="63" font-family="${MONO}" font-size="14" letter-spacing="3" fill="${t.ink}">HEY RESEARCH LAB<tspan class="k" fill="${t.lime}"> _</tspan></text>
<text x="48" y="128" font-family="${FONT}" font-size="46" font-weight="800" letter-spacing="-1.6" fill="${t.ink}">The public record of building</text>
<text x="48" y="184" font-family="${FONT}" font-size="46" font-weight="800" letter-spacing="-1.6" fill="${t.lime}">onchain<tspan fill="${t.ink}">, every ship</tspan></text>
<text x="48" y="240" font-family="${FONT}" font-size="46" font-weight="800" letter-spacing="-1.6" fill="${t.ink}">with its source.</text>
<text x="48" y="278" font-family="${FONT}" font-size="17" fill="${t.sec}">${esc(`Price is context, never the verdict. Each chain counted on its own · free, no wallet.`)}</text>
${chip(48, 'Robinhood Chain', homeSub, t.lime, t.limeSoft)}
${chip(48 + homeW + 12, 'Also live', ' · Base · Ethereum · BNB Smart Chain · Elysium', t.sec, t.panel)}
${chip(48, 'Website only', ' · Solana · Algorand', t.sec, t.panel, 346)}
${preview ? chip(48 + 24 + 'Website only'.length * 8.6 + ' · Solana · Algorand'.length * 7.2 + 16 + 12, 'First preview', ' · Arbitrum One', t.sec, t.panel, 346) : ''}
<text x="${gridRight}" y="63" text-anchor="end" font-family="${MONO}" font-size="12" letter-spacing="2" fill="${t.lime}">ROBINHOOD CHAIN · BUILDERS SHIPPING · 14 DAYS</text>
<text x="${gridRight}" y="84" text-anchor="end" font-family="${FONT}" font-size="13" fill="${t.sec}">one square, five builders who shipped that day</text>
<line x1="${gridLeft - 4}" x2="${gridRight + 4}" y1="${base + 4}" y2="${base + 4}" stroke="${t.line}"/>
${cols}
<text x="${w - 48}" y="${h - 30}" text-anchor="end" font-family="${MONO}" font-size="12" fill="${t.sec}">heyresearch.xyz</text>
</svg>
`;
}

/**
 * The launchpads HEY credits by name, A to Z (never ordered by a count): what HEY reads from each, and how many published
 * project pages on HEY were launched there, read live; then the launch factories HEY indexes in all.
 */
export function launchpads({ pads, factories, credited }, theme) {
  const t = THEMES[theme];
  const w = 1200, h = 340, top = 96, gap = 18, tw = (w - 80 - gap * (pads.length - 1)) / pads.length, th = 178;
  const tiles = pads.map((p, i) => {
    const x = 40 + i * (tw + gap);
    const lines = [];
    for (const word of p.reads.split(' ')) {
      const last = lines.at(-1);
      if (last !== undefined && `${last} ${word}`.length <= 40) lines[lines.length - 1] = `${last} ${word}`;
      else lines.push(word);
    }
    return `<g class="t" style="animation-delay:${(i * 0.15).toFixed(2)}s"><rect x="${x}" y="${top}" width="${tw}" height="${th}" rx="12" fill="${t.panel}" stroke="${t.line}"/>
<rect x="${x}" y="${top + 18}" width="4" height="28" rx="2" fill="${t.lime}"/>
<text x="${x + 22}" y="${top + 40}" font-family="${FONT}" font-size="22" font-weight="700" fill="${t.ink}">${esc(p.name)}</text>
<text x="${x + tw - 20}" y="${top + 39}" text-anchor="end" font-family="${MONO}" font-size="12" fill="${t.sec}">${esc(p.host)}</text>
${lines.map((line, j) => `<text x="${x + 22}" y="${top + 72 + j * 19}" font-family="${FONT}" font-size="14" fill="${t.sec}">${esc(line)}</text>`).join('')}
<line x1="${x + 22}" x2="${x + tw - 20}" y1="${top + 124}" y2="${top + 124}" stroke="${t.line}"/>
<text x="${x + 22}" y="${top + th - 20}" font-family="${FONT}" font-size="26" font-weight="700" letter-spacing="-0.5" fill="${t.lime}">${Number.isFinite(p.pages) ? esc(n(p.pages)) : 'not read'}</text>
<text x="${x + tw - 20}" y="${top + th - 22}" text-anchor="end" font-family="${FONT}" font-size="13" fill="${t.sec}">published pages on HEY launched here</text></g>`;
  }).join('\n');
  const tail = [
    Number.isFinite(credited) ? `${n(credited)} launchpads credited in the Token Passport` : null,
    Number.isFinite(factories) ? `${n(factories)} launch factories indexed in all` : 'Launch factories indexed: not read',
  ].filter(Boolean).join(' · ');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(`Three launchpads whose launches HEY reads closely on Robinhood Chain, A to Z: ${pads.map((p) => `${p.name}, ${Number.isFinite(p.pages) ? n(p.pages) : 'not read'} published pages`).join('; ')}. ${tail}.`)}">
<style>.t{animation:in .7s ease-out both}@keyframes in{from{opacity:0;transform:translateY(6px)}}${REDUCED}</style>
<rect width="${w}" height="${h}" rx="14" fill="${t.bg}"/>
<text x="40" y="48" font-family="${MONO}" font-size="13" letter-spacing="2" fill="${t.lime}">LAUNCHPADS · THREE READ CLOSELY · A TO Z</text>
<text x="40" y="74" font-family="${FONT}" font-size="15" fill="${t.sec}">Every token credits the launchpad that made it, with a Launched stamp in its Token Passport. Same rules for every one.</text>
${tiles}
<text x="40" y="${h - 22}" font-family="${MONO}" font-size="12" fill="${t.sec}">${esc(`${tail} · heyresearch.xyz/passport`)}</text>
</svg>
`;
}

/**
 * HEY's ERC-8004 validator: the one claim it answers, and what it read and answered on each chain, live from
 * /api/agent/stats. A chain HEY reads but does not answer on says so.
 */
export function validator(stats, theme) {
  const t = THEMES[theme];
  const v = stats.erc8004Validations ?? {};
  const order = [4663, 8453, 1];
  const chains = order.map((id) => (v.chains ?? []).find((c) => c.chainId === id)).filter(Boolean);
  const w = 1200, h = 360;
  const steps = [
    ['1', 'An agent asks', 'it names a project and a window in the request itself'],
    ['2', 'HEY checks the tie', 'only an agent tied to the project by evidence HEY holds'],
    ['3', 'HEY answers on chain', 'from its counted ships; a response endorses nothing'],
  ];
  const flow = steps.map(([k, a, b], i) => {
    const y = 150 + i * 60;
    return `<g class="t" style="animation-delay:${(i * 0.25).toFixed(2)}s"><circle cx="58" cy="${y - 5}" r="13" fill="${t.limeSoft}" stroke="${t.lime}"/><text x="58" y="${y}" text-anchor="middle" font-family="${MONO}" font-size="13" font-weight="700" fill="${t.ink}">${k}</text>
<text x="84" y="${y - 8}" font-family="${FONT}" font-size="16" font-weight="600" fill="${t.ink}">${esc(a)}</text><text x="84" y="${y + 12}" font-family="${FONT}" font-size="13" fill="${t.sec}">${esc(b)}</text></g>`;
  }).join('') + `<path class="w" d="M58 159 L58 191 M58 219 L58 251" stroke="${t.lime}" stroke-width="2" fill="none"/>`;
  const tile = (c, i) => {
    const x = 560, y = 92 + i * 78, tw = 600;
    const answers = c.answers !== false;
    const fig = (value, label, dx, lit) => `<text x="${x + dx}" y="${y + 36}" text-anchor="end" font-family="${FONT}" font-size="24" font-weight="700" fill="${lit ? t.lime : t.ink}">${Number.isFinite(value) ? esc(n(value)) : '–'}</text><text x="${x + dx}" y="${y + 54}" text-anchor="end" font-family="${FONT}" font-size="12" fill="${t.sec}">${esc(label)}</text>`;
    return `<g><rect x="${x}" y="${y}" width="${tw}" height="64" rx="10" fill="${t.panel}" stroke="${t.line}"/>
<rect x="${x}" y="${y + 17}" width="4" height="30" rx="2" fill="${answers ? t.lime : t.faint}"/>
<text x="${x + 22}" y="${y + 29}" font-family="${FONT}" font-size="16" font-weight="600" fill="${t.ink}">${esc(c.chain)}</text>
<text x="${x + 22}" y="${y + 49}" font-family="${MONO}" font-size="12" fill="${t.sec}">${esc(answers ? `eip155:${c.chainId} · answers` : `eip155:${c.chainId} · read only`)}</text>
${fig(c.requestsRead, 'requests read', 300, false)}${fig(c.answered, 'answered on chain', 440, false)}${fig(c.responses?.shipped, 'of them "shipped"', 580, true)}</g>`;
  };
  const tiles = chains.length ? chains.map(tile).join('\n') : `<text x="560" y="130" font-family="${FONT}" font-size="15" fill="${t.sec}">Validator counts: not read</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(`HEY's ERC-8004 validator answers one claim, that a project shipped between two times, from its counted ships. ${chains.map((c) => `${c.chain}: ${c.requestsRead ?? 'not read'} requests read, ${c.answered ?? 'not read'} answered`).join('; ')}.`)}">
<style>.t{animation:in .7s ease-out both}@keyframes in{from{opacity:0;transform:translateX(-6px)}}.w{stroke-dasharray:4 5;animation:flow 1.4s linear infinite}@keyframes flow{to{stroke-dashoffset:-18}}${REDUCED}</style>
<rect width="${w}" height="${h}" rx="14" fill="${t.bg}"/>
<text x="40" y="48" font-family="${MONO}" font-size="13" letter-spacing="2" fill="${t.lime}">AGENTS CHECKING AGENTS · ERC-8004 VALIDATOR</text>
<text x="560" y="48" font-family="${FONT}" font-size="15" fill="${t.sec}">One claim, read from the Validation Registry on each chain</text>
<rect x="40" y="70" width="480" height="38" rx="8" fill="${t.panel}" stroke="${t.line}"/>
<text x="56" y="94" font-family="${MONO}" font-size="13" fill="${t.ink}">hey-ship-claim:1:<tspan fill="${t.lime}">&lt;slug&gt;</tspan>:<tspan fill="${t.lime}">&lt;since&gt;</tspan>:<tspan fill="${t.lime}">&lt;until&gt;</tspan></text>
${flow}
${tiles}
<text x="40" y="${h - 22}" font-family="${MONO}" font-size="12" fill="${t.sec}">How to ask: heyresearch.xyz/developers/agents#validate · counts: heyresearch.xyz/api/agent/stats</text>
</svg>
`;
}

// ---------------------------------------------------------------- Base, live (2026-12-01)

/**
 * Base beside Robinhood Chain, each chain counted on its own and never added: published pages and Verified Builders per
 * chain from /api/projects's catalogue.byChain, then the activity status of every page HEY publishes on Base and the
 * newest Base ships, from the same listing with chain=8453. A figure not read says so, never 0. Complete at rest.
 */
const STATUS_WORDS = [
  ['SHIPPING', 'Shipping'],
  ['ACTIVE', 'Active'],
  ['QUIET', 'Quiet'],
  ['DORMANT', 'Dormant'],
  ['UNKNOWN', 'Not measured'],
];
const NOT_BASE_BUILDERS = new Set(['gloam', 'bitty-vaults', 'strato-net-strato-platform', 'rainlanguage-rainix', 'lagoon', 'flooor-fun-flooor.fun', 'symbiosis-finance-sdk-types']);
export function baseLive({ byChain, items, total }, theme) {
  const t = THEMES[theme];
  const w = 1200, h = 470;
  const home = byChain.find((c) => c.chainId === 4663);
  const base = byChain.find((c) => c.chainId === 8453);
  const figure = (v) => (Number.isFinite(v) ? n(v) : 'not read');
  const tile = (c, name, note, y, accent, ink) => `<g><rect x="40" y="${y}" width="420" height="132" rx="12" fill="${t.panel}" stroke="${t.line}"/>
<rect x="40" y="${y + 20}" width="4" height="30" rx="2" fill="${accent}"/>
<text x="62" y="${y + 42}" font-family="${FONT}" font-size="20" font-weight="700" fill="${t.ink}">${esc(name)}</text>
<text x="440" y="${y + 41}" text-anchor="end" font-family="${MONO}" font-size="12" fill="${t.sec}">${esc(note)}</text>
<text x="62" y="${y + 92}" font-family="${FONT}" font-size="32" font-weight="700" letter-spacing="-1" fill="${t.ink}">${esc(figure(c?.published))}</text>
<text x="62" y="${y + 114}" font-family="${FONT}" font-size="13" fill="${t.sec}">published project pages</text>
<text x="262" y="${y + 92}" font-family="${FONT}" font-size="32" font-weight="700" letter-spacing="-1" fill="${ink}">${esc(figure(c?.verifiedBuilders))}</text>
<text x="262" y="${y + 114}" font-family="${FONT}" font-size="13" fill="${t.sec}">Verified Builders on this chain</text></g>`;

  // The activity status of every page on Base, read from the listing itself.
  const read = Array.isArray(items) && items.length > 0 && items.length === total;
  const counts = STATUS_WORDS.map(([code, word]) => ({ code, word, count: read ? items.filter((p) => p.activityStatus === code).length : 0 }));
  const BLUE = new Set(['SHIPPING', 'ACTIVE', 'QUIET']);
  const mark = (code, x, y, w, h, r, extra = '') => {
    if (code === 'SHIPPING') return `<rect ${extra} x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${t.base}"`;
    if (code === 'ACTIVE') return `<rect ${extra} x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(#hatch-${theme})" stroke="${t.base}" stroke-width="1.5"`;
    if (code === 'QUIET') return `<rect ${extra} x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${t.panel}" stroke="${t.base}" stroke-width="1.5"`;
    return `<rect ${extra} x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${code === 'DORMANT' ? t.faint : t.line}"`;
  };
  const barX = 500, barW = 660, barY = 128, barH = 30;
  let x = barX;
  const segs = read ? counts.filter((c) => c.count > 0).map((c, i) => {
    const sw = (c.count / total) * barW;
    const seg = `${mark(c.code, x.toFixed(1), barY, Math.max(sw - 2, 1).toFixed(1), barH, 4, `class="s" style="animation-delay:${(i * 0.12).toFixed(2)}s"`)}><title>${esc(`${c.word}: ${n(c.count)}`)}</title></rect>`;
    x += sw;
    return seg;
  }).join('') : `<text x="${barX}" y="${barY + 20}" font-family="${FONT}" font-size="15" fill="${t.sec}">Activity on Base: not read</text>`;
  const legend = read ? counts.map((c, i) => {
    const lx = barX + i * 134;
    return `${mark(c.code, lx, barY + 48, 12, 12, 3)}/><text x="${lx + 18}" y="${barY + 58}" font-family="${FONT}" font-size="13" fill="${t.sec}">${esc(c.word)}</text><text x="${lx + 18}" y="${barY + 80}" font-family="${FONT}" font-size="18" font-weight="700" fill="${t.ink}">${esc(n(c.count))}</text>`;
  }).join('') : '';

  // The newest Base ships: the listing is newest counted ship first. Only Base builders: a page published on Base alone, or
  // one holding Base contract evidence. A page on both chains with no contract on Base is not a Base builder (founder
  // ruling, Base film), and the pages that ruling named are left out by name as well.
  const newest = (items ?? [])
    .filter((p) => !NOT_BASE_BUILDERS.has(p.slug))
    .filter((p) => p.alsoOnRobinhoodChain === false || (p.evidence?.contractDeploys ?? 0) > 0 || (p.evidence?.contractSources ?? 0) > 0)
    .filter((p) => p.latestShip?.title && !/^\d{4}-\d{2}-\d{2}$/.test(p.latestShip.title.trim()))
    .slice(0, 4);
  const rows = newest.map((p, i) => {
    const y = 288 + i * 40;
    return `<g class="r" style="animation-delay:${(0.3 + i * 0.15).toFixed(2)}s"><rect x="${barX}" y="${y - 24}" width="${barW}" height="32" rx="8" fill="${t.panel}" stroke="${t.line}"/>
<text x="${barX + 16}" y="${y - 3}" font-family="${FONT}" font-size="14" font-weight="600" fill="${t.ink}">${esc(clip(brand(p.name ?? ''), 22))}</text>
<text x="${barX + 200}" y="${y - 3}" font-family="${FONT}" font-size="13" fill="${t.sec}">${esc(clip(p.latestShip.title.replace(/^Code changes, week of \d{4}-\d{2}-\d{2} – (\d{4}-\d{2}-\d{2})$/, (_, end) => `Code changes, week to ${shortDay(end)}`), 52))}</text>
<text x="${barX + barW - 14}" y="${y - 3}" text-anchor="end" font-family="${MONO}" font-size="12" fill="${t.sec}">${esc((p.latestShip.publishedAt ?? '').slice(0, 10))}</text></g>`;
  }).join('\n');
  const both = read ? items.filter((p) => p.alsoOnRobinhoodChain).length : null;
  const foot = [
    Number.isFinite(both) ? `${n(both)} Base pages are also published on Robinhood Chain` : null,
    'HEY reads no market on Base yet',
    'heyresearch.xyz/base',
  ].filter(Boolean).join(' · ');
  const label = `Base on HEY, counted on its own: ${figure(base?.published)} published pages and ${figure(base?.verifiedBuilders)} Verified Builders on Base; Robinhood Chain, home: ${figure(home?.published)} pages and ${figure(home?.verifiedBuilders)} Verified Builders.${read ? ` Activity on Base: ${counts.map((c) => `${c.word} ${c.count}`).join(', ')}.` : ''}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">
<style>.s{transform-box:fill-box;transform-origin:left;animation:grow .9s ease-out both}@keyframes grow{from{transform:scaleX(0)}}.r{animation:in .7s ease-out both}@keyframes in{from{opacity:0;transform:translateY(6px)}}${REDUCED}</style>
<rect width="${w}" height="${h}" rx="14" fill="${t.bg}"/>
<defs><pattern id="hatch-${theme}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="${t.panel}"/><rect width="3" height="6" fill="${t.base}"/></pattern></defs>
<rect x="40" y="39" width="12" height="12" rx="3" fill="${t.base}"/>
<text x="60" y="50" font-family="${MONO}" font-size="13" letter-spacing="2" fill="${t.baseText}">BASE · LIVE ON HEY</text>
<text x="40" y="78" font-family="${FONT}" font-size="15" fill="${t.sec}">Robinhood Chain stays home. Each chain is counted on its own, with its own Verified Builders; the two are never added.</text>
${tile(home, 'Robinhood Chain', 'home', 108, t.lime, t.lime)}
${tile(base, 'Base', 'added, public since 28 Nov 2026', 256, t.base, t.baseText)}
<text x="${barX}" y="${barY - 14}" font-family="${FONT}" font-size="15" font-weight="600" fill="${t.ink}">${esc(read ? `Activity status of the ${n(total)} pages on Base` : 'Activity status on Base')}</text>
${segs}
${legend}
<text x="${barX}" y="252" font-family="${FONT}" font-size="15" font-weight="600" fill="${t.ink}">Newest ships on Base</text>
${rows}
<text x="40" y="${h - 22}" font-family="${MONO}" font-size="12" fill="${t.sec}">${esc(foot)}</text>
</svg>
`;
}

// ---------------------------------------------------------------- the chains HEY reads (2026-12-03)

/**
 * Every chain on HEY by its stage, each with its own mark, as heyresearch.xyz's chain switcher draws it: the mark
 * unmodified, Ethereum's and Algorand's on a light tile. Live and public: Robinhood Chain, home and every default, and
 * Base, Ethereum, BNB Smart Chain and Elysium, each counted on its own from /api/projects?chain=8453's catalogue.byChain
 * (the API and MCP read all four when a call names their chain id, since 11 Dec 2026); on the website only, every page
 * checked by hand: Algorand (public since 13 Dec 2026) and Solana (since 14 Dec 2026), counted from each chain page's
 * own list. Never an endorsement: HEY is independent of every chain named.
 * `marks` maps a chain key to a data: URI, so the picture carries its marks and loads nothing (GitHub serves an SVG
 * image without its external references).
 */
export function chains({ byChain, marks, preview }, theme) {
  const t = THEMES[theme];
  const w = 1200, h = preview ? 762 : 666;
  const figure = (v) => (Number.isFinite(v) ? n(v) : 'not read');
  const chainOf = (id) => (byChain ?? []).find((c) => c.chainId === id);
  let clipN = 0;
  // A mark in a rounded square; Ethereum's diamond and Algorand's mark, black on a transparent ground, sit on a white
  // tile with a hairline, as on the site.
  const markAt = (key, x, y, size) => {
    const uri = marks?.[key];
    if (!uri) return `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${size / 5}" fill="${t.line}"/>`;
    const id = `cm-${theme}-${clipN++}`;
    const r = (size / 5).toFixed(1);
    if (key === 'ethereum' || key === 'algorand' || key === 'arbitrum') {
      const pad = Math.round(size * 0.12);
      return `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${r}" fill="#FFFFFF" stroke="${t.line}"/><image href="${uri}" x="${x + pad}" y="${y + pad}" width="${size - 2 * pad}" height="${size - 2 * pad}"/>`;
    }
    return `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${r}"/></clipPath><image href="${uri}" x="${x}" y="${y}" width="${size}" height="${size}" clip-path="url(#${id})"/>`;
  };
  const heading = (x, y, text) => `<text x="${x}" y="${y}" font-family="${MONO}" font-size="12" letter-spacing="2" fill="${t.sec}">${esc(text)}</text>`;

  // Live and public, the two largest: a wide card each, with the chain's own figures.
  const live = (c, key, name, note, x, accent, ink) => `<g class="c"><rect x="${x}" y="120" width="550" height="150" rx="12" fill="${t.panel}" stroke="${t.line}"/>
<rect x="${x}" y="140" width="4" height="40" rx="2" fill="${accent}"/>
${markAt(key, x + 24, 138, 44)}
<text x="${x + 82}" y="157" font-family="${FONT}" font-size="20" font-weight="700" fill="${t.ink}">${esc(name)}</text>
<text x="${x + 82}" y="179" font-family="${FONT}" font-size="13" fill="${t.sec}">${esc(note)}</text>
<text x="${x + 24}" y="234" font-family="${FONT}" font-size="30" font-weight="700" letter-spacing="-1" fill="${t.ink}">${esc(figure(c?.published))}</text>
<text x="${x + 24}" y="255" font-family="${FONT}" font-size="13" fill="${t.sec}">published project pages</text>
<text x="${x + 260}" y="234" font-family="${FONT}" font-size="30" font-weight="700" letter-spacing="-1" fill="${ink}">${esc(figure(c?.verifiedBuilders))}</text>
<text x="${x + 260}" y="255" font-family="${FONT}" font-size="13" fill="${t.sec}">${esc(`Verified Builders on ${name}`)}</text></g>`;
  // Live and public, the newer three: a smaller card each, the same two figures.
  const small = (c, key, name, note, x, y, wd) => `<g class="c"><rect x="${x}" y="${y}" width="${wd}" height="132" rx="12" fill="${t.panel}" stroke="${t.line}"/>
${markAt(key, x + 20, y + 18, 34)}
<text x="${x + 66}" y="${y + 33}" font-family="${FONT}" font-size="17" font-weight="700" fill="${t.ink}">${esc(name)}</text>
<text x="${x + 66}" y="${y + 52}" font-family="${FONT}" font-size="12" fill="${t.sec}">${esc(note)}</text>
<text x="${x + 20}" y="${y + 98}" font-family="${FONT}" font-size="26" font-weight="700" letter-spacing="-1" fill="${t.ink}">${esc(figure(c?.published))}</text>
<text x="${x + 20}" y="${y + 117}" font-family="${FONT}" font-size="12" fill="${t.sec}">published pages</text>
<text x="${x + 180}" y="${y + 98}" font-family="${FONT}" font-size="26" font-weight="700" letter-spacing="-1" fill="${t.ink}">${esc(figure(c?.verifiedBuilders))}</text>
<text x="${x + 180}" y="${y + 117}" font-family="${FONT}" font-size="12" fill="${t.sec}">Verified Builders</text></g>`;
  // Not public yet; and checked by hand: one row each, a mark, a name and a short note.
  const row = (key, name, note, x, y, wd) => `<g class="c"><rect x="${x}" y="${y}" width="${wd}" height="44" rx="10" fill="${t.panel}" stroke="${t.line}"/>
${markAt(key, x + 12, y + 10, 24)}
<text x="${x + 48}" y="${y + 27}" font-family="${FONT}" font-size="15" font-weight="600" fill="${t.ink}">${esc(name)}</text>
<text x="${x + wd - 14}" y="${y + 27}" text-anchor="end" font-family="${MONO}" font-size="12" fill="${t.sec}">${esc(note)}</text></g>`;
  const home = chainOf(4663);
  const base = chainOf(8453);
  const eth = chainOf(1);
  const bnb = chainOf(56);
  const ely = chainOf(99901);
  const sol = chainOf(792703809);
  const alg = chainOf(4160);
  const said = (name, c) => `${name}, ${figure(c?.published)} pages and ${figure(c?.verifiedBuilders)} Verified Builders on ${name}`;
  const label = `The chains HEY reads, each counted on its own and never added. Live and public: Robinhood Chain, home and every default, ${figure(home?.published)} published pages and ${figure(home?.verifiedBuilders)} Verified Builders; ${said('Base', base)}; ${said('Ethereum', eth)}; ${said('BNB Smart Chain', bnb)}; ${said('Elysium', ely)}. On the website only, every page checked by hand: ${said('Solana', sol)}; ${said('Algorand', alg)}.${preview ? ` A first preview, with no status, score or badge: ${n(preview.total)} builders on Arbitrum One, checked by hand on ${preview.checked}.` : ''} Independent of every chain named.`;
  const third = (1120 - 2 * 20) / 3;
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">
<style>.c{animation:in .7s ease-out both}@keyframes in{from{opacity:.4;transform:translateY(4px)}}${REDUCED}</style>
<rect width="${w}" height="${h}" rx="14" fill="${t.bg}"/>
<rect x="40" y="39" width="12" height="12" rx="3" fill="${t.lime}"/>
<text x="60" y="50" font-family="${MONO}" font-size="13" letter-spacing="2" fill="${t.lime}">THE CHAINS HEY READS</text>
<text x="40" y="78" font-family="${FONT}" font-size="15" fill="${t.sec}">The same rules on every chain. Each chain is counted on its own, with its own Verified Builders, and never added.</text>
${heading(40, 108, 'LIVE AND PUBLIC ON HEYRESEARCH.XYZ')}
${live(home, 'robinhood', 'Robinhood Chain', 'home · every default', 40, t.lime, t.lime)}
${live(base, 'base', 'Base', 'public since 28 Nov 2026 · API chain=8453', 610, t.base, t.baseText ?? t.ink)}
${small(eth, 'ethereum', 'Ethereum', 'beta · API chain=1', 40, 290, third)}
${small(bnb, 'bnb', 'BNB Smart Chain', 'beta · API chain=56', 40 + third + 20, 290, third)}
${small(ely, 'elysium', 'Elysium', 'beta · API chain=99901', 40 + 2 * (third + 20), 290, third)}
${heading(40, 462, 'ON THE WEBSITE ONLY · EVERY PAGE CHECKED BY HAND')}
${small(sol, 'solana', 'Solana', 'beta · public since 14 Dec 2026 · not in the API yet', 40, 474, 550)}
${small(alg, 'algorand', 'Algorand', 'beta · public since 13 Dec 2026 · not in the API yet', 610, 474, 550)}
${preview ? `${heading(40, 646, 'FIRST PREVIEW · NO STATUS, SCORE OR BADGE YET')}${row('arbitrum', 'Arbitrum One', `${n(preview.total)} builders shipping there, checked by hand on ${preview.checked}`, 40, 658, 1120)}` : ''}
<text x="40" y="${h - 24}" font-family="${MONO}" font-size="12" fill="${t.sec}">${esc('Independent: not affiliated with or endorsed by any chain, company or foundation named here · heyresearch.xyz')}</text>
</svg>
`;
}

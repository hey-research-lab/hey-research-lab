// The profile's pictures added on 28 December 2026: how HEY reads a project, the teams that fixed what we reported, the
// products built on HEY, and the versions a phone is served (GitHub shows a 1,200 px picture at 300 px on a phone, where
// its small print cannot be read). Drawn from public data only, light and dark, complete at rest; no dependency.
import { THEMES } from './visuals.mjs';

const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";
const MONO = "ui-monospace,SFMono-Regular,'SF Mono',Menlo,Consolas,monospace";
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const n = (v) => (Number.isFinite(v) ? v.toLocaleString('en-US') : 'not read');
const REDUCED = '@media (prefers-reduced-motion: reduce){*{animation:none!important}}';
const wrap = (text, max) => {
  const lines = [''];
  for (const word of String(text).split(/\s+/)) {
    const next = `${lines.at(-1)} ${word}`.trim();
    if (next.length > max && lines.at(-1)) lines.push(word);
    else lines[lines.length - 1] = next;
  }
  return lines;
};
const text = (x, y, size, fill, body, more = '') => `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" fill="${fill}"${more ? ` ${more}` : ''}>${esc(body)}</text>`;
const mono = (x, y, size, fill, body, more = '') => `<text x="${x}" y="${y}" font-family="${MONO}" font-size="${size}" fill="${fill}"${more ? ` ${more}` : ''}>${esc(body)}</text>`;
const frame = (w, h, label, t, body, style = '') => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">
<style>${style}${REDUCED}</style>
<rect width="${w}" height="${h}" rx="14" fill="${t.bg}"/>
${body}
</svg>
`;

// ---------------------------------------------------------------- how HEY reads a project
const READS = ['Code and releases', 'Published packages', 'Contracts on chain', 'Changelogs and docs'];
const STATUSES = [['Shipping', 1], ['Active', 0.7], ['Quiet', 0.45], ['Dormant', 0.2]];
const PLACES = [['Website', '14 languages'], ['API and SDK', 'free, no key'], ['MCP server', 'for AI agents'], ['Telegram bot', 'in any chat'], ['HEY Check', 'Chrome, Firefox, npx']];
const HOW_LABEL = 'How HEY reads a project. It reads code and releases, published packages, contracts on chain, changelogs and docs. Each thing a team ships is kept with its source and its time. From that comes an activity status: shipping, active, quiet or dormant, never set by price. You can ask on the website, the API, the MCP server, the Telegram bot or HEY Check.';
export function how(theme) {
  const t = THEMES[theme];
  const w = 1200, h = 432, top = 104, ch = 268, cw = 256, gap = 32;
  const x = (i) => 40 + i * (cw + gap);
  const column = (i, step, title, body) => `<g><rect x="${x(i)}" y="${top}" width="${cw}" height="${ch}" rx="12" fill="${t.panel}" stroke="${t.line}"/>
${mono(x(i) + 20, top + 34, 13, t.lime, step)}${text(x(i) + 46, top + 34, 18, t.ink, title, 'font-weight="700"')}
${body}</g>`;
  const wire = (i) => {
    const y = top + ch / 2;
    return `<line class="w" x1="${x(i) + cw + 4}" x2="${x(i + 1) - 4}" y1="${y}" y2="${y}" stroke="${t.lime}" stroke-width="2.5" stroke-dasharray="4 5"/>`;
  };
  const reads = READS.map((r, i) => `<rect x="${x(0) + 20}" y="${top + 58 + i * 48}" width="${cw - 40}" height="38" rx="8" fill="${t.bg}" stroke="${t.line}"/><rect x="${x(0) + 34}" y="${top + 73 + i * 48}" width="8" height="8" rx="2" fill="${t.lime}"/>${text(x(0) + 54, top + 82 + i * 48, 15, t.ink, r)}`).join('');
  const ship = `<rect x="${x(1) + 20}" y="${top + 58}" width="${cw - 40}" height="134" rx="8" fill="${t.bg}" stroke="${t.line}"/>
${mono(x(1) + 36, top + 84, 12, t.lime, 'release')}${text(x(1) + 36, top + 110, 17, t.ink, 'What was shipped', 'font-weight="600"')}
${text(x(1) + 36, top + 136, 14, t.sec, 'its source, one click away')}${text(x(1) + 36, top + 158, 14, t.sec, 'when it happened')}${text(x(1) + 36, top + 180, 14, t.sec, 'when HEY read it')}
${text(x(1) + 20, top + 220, 14, t.sec, 'No source, no ship.')}${text(x(1) + 20, top + 240, 14, t.sec, 'Maintenance is not counted.')}`;
  const status = STATUSES.map(([s, o], i) => `<rect x="${x(2) + 20}" y="${top + 58 + i * 38}" width="${cw - 40}" height="30" rx="15" fill="${t.bg}" stroke="${t.line}"/><circle cx="${x(2) + 38}" cy="${top + 73 + i * 38}" r="5" fill="${t.lime}" opacity="${o}"/>${text(x(2) + 54, top + 78 + i * 38, 15, t.ink, s)}`).join('')
    + text(x(2) + 20, top + 232, 14, t.sec, 'Set by what the team ships.') + text(x(2) + 20, top + 252, 14, t.sec, 'Price never moves it.');
  const places = PLACES.map(([p, note], i) => `${text(x(3) + 20, top + 76 + i * 40, 15, t.ink, p, 'font-weight="600"')}${text(x(3) + cw - 20, top + 76 + i * 40, 13, t.sec, note, 'text-anchor="end"')}${i < PLACES.length - 1 ? `<line x1="${x(3) + 20}" x2="${x(3) + cw - 20}" y1="${top + 91 + i * 40}" y2="${top + 91 + i * 40}" stroke="${t.line}"/>` : ''}`).join('');
  return frame(w, h, HOW_LABEL, t, `${mono(40, 50, 13, t.lime, 'HOW HEY READS A PROJECT', 'letter-spacing="2"')}
${text(40, 78, 15, t.sec, 'One question, answered with evidence: who is still building, and what did they ship?')}
${column(0, '1', 'Read what is public', reads)}${column(1, '2', 'Keep each ship', ship)}${column(2, '3', 'Say what it adds up to', status)}${column(3, '4', 'Ask from anywhere', places)}
${[0, 1, 2].map(wire).join('')}
${mono(40, h - 24, 12, t.sec, 'The rules are public: heyresearch.xyz/methodology')}`, '.w{animation:flow 1.4s linear infinite}@keyframes flow{to{stroke-dashoffset:-18}}');
}
export function howPhone(theme) {
  const t = THEMES[theme];
  const w = 600;
  const steps = [
    ['1', 'Read what is public', ['Code and releases, published packages,', 'contracts on chain, changelogs and docs.']],
    ['2', 'Keep each ship', ['What was shipped, its source and when it', 'happened. No source, no ship.']],
    ['3', 'Say what it adds up to', ['Shipping, active, quiet or dormant.', 'Price never moves it.']],
    ['4', 'Ask from anywhere', ['Website, API, MCP server, Telegram bot', 'and the HEY Check extension.']],
  ];
  const h = 84 + steps.length * 146;
  return frame(w, h, HOW_LABEL, t, `${mono(28, 50, 20, t.lime, 'HOW HEY READS A PROJECT', 'letter-spacing="2"')}
${steps.map(([k, title, lines], i) => { const y = 76 + i * 146; return `<rect x="24" y="${y}" width="${w - 48}" height="130" rx="14" fill="${t.panel}" stroke="${t.line}"/>${mono(44, y + 42, 24, t.lime, k)}${text(76, y + 42, 26, t.ink, title, 'font-weight="700"')}${lines.map((l, j) => text(76, y + 76 + j * 30, 22, t.sec, l)).join('')}`; }).join('\n')}`);
}

// ---------------------------------------------------------------- the teams that fixed what we reported
// From github.com/hey-research-lab/security's data/hall-of-fame.json, in its own order (the largest projects first). A
// name and how fast it was fixed, nothing else: what we reported and how severe it was are one click away.
const shortFix = (s) => {
  const c = String(s).split(/[;,(]/)[0].replace(/^the same day$/i, 'Same day').replace(/^Fixed in /, 'Fixed in ').trim();
  if (/^(Hosted service closed the same day)$/i.test(c)) return 'Closed the same day';
  if (/^Published 0 to 15 days/i.test(c)) return 'Published in 0 to 15 days';
  if (/^The last within hours$/i.test(c)) return 'The last within hours';
  return c;
};
export function teams(list, theme, phone = false) {
  const t = THEMES[theme];
  const w = phone ? 600 : 1200, cols = phone ? 2 : 5, gap = 12, side = phone ? 24 : 40;
  const cw = (w - side * 2 - gap * (cols - 1)) / cols, rowH = phone ? 84 : 66, top = phone ? 112 : 100;
  const rows = Math.ceil(list.length / cols), h = top + rows * (rowH + gap) + (phone ? 40 : 44);
  const cells = list.map((team, i) => {
    const x = side + (i % cols) * (cw + gap), y = top + Math.floor(i / cols) * (rowH + gap);
    const fix = shortFix(team.timeToFix);
    return `<g><title>${esc(`${team.team}: ${team.timeToFix}`)}</title><rect x="${x.toFixed(1)}" y="${y}" width="${cw.toFixed(1)}" height="${rowH}" rx="10" fill="${t.panel}" stroke="${t.line}"/>
<circle class="p" style="animation-delay:-${((i * 0.7) % 4).toFixed(1)}s" cx="${(x + cw - 18).toFixed(1)}" cy="${y + 20}" r="${phone ? 5 : 4}" fill="${t.lime}"/>
${text((x + 16).toFixed(1), y + (phone ? 36 : 28), phone ? 23 : 17, t.ink, team.team, 'font-weight="700"')}${text((x + 16).toFixed(1), y + (phone ? 64 : 50), phone ? 18 : 13.5, t.sec, fix)}</g>`;
  }).join('\n');
  return frame(w, h, `Teams that fixed what we reported and said so in public: ${list.map((x) => `${x.team}, ${x.timeToFix}`).join('; ')}`, t, `${mono(side, phone ? 46 : 46, phone ? 20 : 13, t.lime, 'THEY FIXED WHAT WE REPORTED', 'letter-spacing="2"')}
${text(side, phone ? 80 : 74, phone ? 20 : 15, t.sec, phone ? `${list.length} teams, and how fast each one fixed it` : `${list.length} teams that fixed what we sent them privately and said so in public, with how fast each one did it. The largest projects first.`)}
${cells}
${mono(side, h - 18, phone ? 16 : 12, t.sec, phone ? 'Not an audit, and not proof of safe code.' : 'A name here says the team handled a report well. It is not an audit, and not a statement that the code is safe.')}`, '.p{animation:pulse 4s ease-in-out infinite}@keyframes pulse{50%{opacity:.35}}');
}

// ---------------------------------------------------------------- products built on HEY
export function builtOn(products, theme, phone = false) {
  const t = THEMES[theme];
  const w = phone ? 600 : 1200, cols = phone ? 2 : 6, gap = 12, side = phone ? 24 : 40;
  const cw = (w - side * 2 - gap * (cols - 1)) / cols, rowH = phone ? 84 : 66, top = phone ? 112 : 100;
  const h = top + Math.ceil(products.length / cols) * (rowH + gap) + (phone ? 16 : 40);
  const clip = (s, max) => (s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s);
  const cells = products.map((p, i) => {
    const x = side + (i % cols) * (cw + gap), y = top + Math.floor(i / cols) * (rowH + gap);
    const host = new URL(p.site).hostname.replace(/^www\./, '');
    return `<g><title>${esc(`${p.name}, ${host}`)}</title><rect x="${x.toFixed(1)}" y="${y}" width="${cw.toFixed(1)}" height="${rowH}" rx="10" fill="${t.panel}" stroke="${t.line}"/><rect x="${x.toFixed(1)}" y="${y + 16}" width="4" height="${rowH - 32}" rx="2" fill="${t.lime}"/>
${text((x + 18).toFixed(1), y + (phone ? 36 : 29), (phone ? 22 : 16) * (p.name.length > 18 ? 0.84 : 1), t.ink, clip(p.name, 24), 'font-weight="700"')}${mono((x + 18).toFixed(1), y + (phone ? 64 : 50), phone ? 16 : 11.5, t.sec, host)}</g>`;
  }).join('\n');
  return frame(w, h, `Products that read HEY's builder record and name themselves on their calls, A to Z: ${products.map((p) => p.name).join(', ')}`, t, `${mono(side, 46, phone ? 20 : 13, t.lime, 'BUILT ON HEY · A TO Z', 'letter-spacing="2"')}
${text(side, phone ? 80 : 74, phone ? 20 : 15, t.sec, phone ? `${products.length} products that read HEY's record` : `${products.length} products that read HEY's builder record and name themselves on their calls. A credit, never a ranking.`)}
${cells}
${phone ? '' : mono(side, h - 18, 12, t.sec, 'heyresearch.xyz/developers/built-with')}`);
}

// ---------------------------------------------------------------- phone versions of the first pictures
export function heroPhone({ chain, builders }, theme) {
  const t = THEMES[theme];
  const w = 600, h = 640;
  const days = (chain.days ?? []).filter((d) => Number.isFinite(d.buildersShipping)).slice(-14);
  const today = days.at(-1)?.day;
  const top = 368, base = 560, most = Math.max(1, ...days.map((d) => d.buildersShipping));
  const cw = (w - 64) / Math.max(days.length, 1);
  const bars = days.map((d, i) => { const bh = Math.max(4, ((base - top) * d.buildersShipping) / most); return `<rect x="${(32 + i * cw + 3).toFixed(1)}" y="${(base - bh).toFixed(1)}" width="${(cw - 6).toFixed(1)}" height="${bh.toFixed(1)}" rx="4" fill="${t.lime}" opacity="${d.day === today ? 0.4 : 0.9}"/>`; }).join('');
  return frame(w, h, `HEY Research Lab: the public record of building onchain, every ship with its source. ${n(builders)} Verified Builders on Robinhood Chain.`, t, `<rect x="32" y="42" width="20" height="20" rx="4" fill="${t.lime}"/>${mono(64, 60, 22, t.ink, 'HEY RESEARCH LAB', 'letter-spacing="3"')}
${['The public record', 'of building onchain,', 'every ship with its source.'].map((l, i) => text(32, 128 + i * 52, 43, i === 1 ? t.lime : t.ink, l, 'font-weight="800" letter-spacing="-1.4"')).join('')}
${text(32, 284, 23, t.sec, 'Price is context, never the verdict.')}
${mono(32, 342, 18, t.lime, 'BUILDERS SHIPPING · LAST 14 DAYS', 'letter-spacing="1"')}
${bars}<line x1="32" x2="${w - 32}" y1="${base + 3}" y2="${base + 3}" stroke="${t.line}"/>
${text(32, base + 44, 22, t.sec, `Robinhood Chain · ${n(builders)} Verified Builders`)}`);
}
/** The stats card on a phone: two tiles a row. `tiles` are the wide card's own. */
export function statsPhone(tiles, theme) {
  const t = THEMES[theme];
  const w = 600, gap = 14, tw = (w - 48 - gap) / 2, th = 152, h = 24 + Math.ceil(tiles.length / 2) * (th + gap) + 10;
  return frame(w, h, `HEY Research Lab in numbers: ${tiles.map(([v, l]) => `${v} ${l}`).join('; ')}`, t, tiles.map(([value, label, lit], i) => {
    const x = 24 + (i % 2) * (tw + gap), y = 24 + Math.floor(i / 2) * (th + gap);
    return `<rect x="${x}" y="${y}" width="${tw}" height="${th}" rx="12" fill="${t.panel}" stroke="${t.line}"/>${text(x + 18, y + 48, 38, lit ? t.lime : t.ink, value, 'font-weight="700" letter-spacing="-1"')}${wrap(label, 24).slice(0, 3).map((l, j) => text(x + 18, y + 80 + j * 25, 19, t.sec, l)).join('')}`;
  }).join('\n'));
}
/** The chains on a phone: one row a chain, its own pages and its own Verified Builders, never a total. */
export function chainsPhone({ rows, marks, preview }, theme) {
  const t = THEMES[theme];
  const w = 600, rowH = 78, top = 128;
  const h = top + rows.length * rowH + (preview ? 74 : 0) + 24;
  const markOf = (key, x, y, size) => {
    const plate = key === 'ethereum' || key === 'algorand' || key === 'arbitrum';
    const pad = plate ? 5 : 0;
    return `<clipPath id="p-${theme}-${key}"><rect x="${x}" y="${y}" width="${size}" height="${size}" rx="9"/></clipPath>${plate ? `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="9" fill="#FFFFFF" stroke="${t.line}"/>` : ''}<image href="${marks[key]}" x="${x + pad}" y="${y + pad}" width="${size - 2 * pad}" height="${size - 2 * pad}" clip-path="url(#p-${theme}-${key})"/>`;
  };
  return frame(w, h, `The chains HEY reads, each counted on its own: ${rows.map((r) => `${r.name}, ${n(r.published)} pages and ${n(r.verifiedBuilders)} Verified Builders`).join('; ')}${preview ? `; and a first preview of ${n(preview.total)} builders on Arbitrum One` : ''}`, t, `${mono(28, 48, 20, t.lime, 'THE CHAINS HEY READS', 'letter-spacing="2"')}
${text(28, 80, 20, t.sec, 'Each counted on its own, never added.')}
${text(w - 206, 116, 17, t.sec, 'pages', 'text-anchor="end"')}${text(w - 42, 116, 17, t.sec, 'Verified Builders', 'text-anchor="end"')}
${rows.map((r, i) => { const y = top + i * rowH; return `<rect x="24" y="${y}" width="${w - 48}" height="${rowH - 10}" rx="12" fill="${t.panel}" stroke="${t.line}"/>${markOf(r.key, 38, y + 14, 40)}${text(92, y + 42, 23, t.ink, r.name, 'font-weight="700"')}${text(w - 206, y + 42, 23, t.ink, n(r.published), 'text-anchor="end"')}${text(w - 42, y + 42, 23, i === 0 ? t.lime : t.ink, n(r.verifiedBuilders), 'text-anchor="end" font-weight="700"')}`; }).join('\n')}
${preview ? `<rect x="24.75" y="${top + rows.length * rowH + 0.75}" width="${w - 49.5}" height="66.5" rx="12" fill="none" stroke="${t.line}" stroke-dasharray="5 5"/>${markOf('arbitrum', 38, top + rows.length * rowH + 14, 40)}${text(92, top + rows.length * rowH + 42, 23, t.ink, 'Arbitrum One', 'font-weight="700"')}${text(w - 42, top + rows.length * rowH + 42, 19, t.sec, `preview · ${n(preview.total)} builders`, 'text-anchor="end"')}` : ''}`);
}

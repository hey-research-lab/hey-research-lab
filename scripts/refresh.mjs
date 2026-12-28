// Refreshes the live parts of this profile: the pictures (light and dark), the "fixes sent upstream" table, the Uniswap v4
// hooks line and the MCP registry line. Reads only public sources: GitHub's API (pull requests this account opened in
// repositories it does not own, advisories that credit it), HEY's public API and the Official MCP Registry. No
// dependency; Node 22.
//   GITHUB_TOKEN=... node scripts/refresh.mjs
import { readFileSync, writeFileSync } from 'node:fs';

import { agentCard, agentsChart, baseLive, chains, constellation, creditedAdvisories, fixesMap, fixesTimeline, hero, launchesVsBuilders, launchpads, shipTicker, THEMES, validator } from './visuals.mjs';
import { builtOn, chainsPhone, heroPhone, how, howPhone, statsPhone, teams } from './visuals-dec.mjs';

const ACCOUNT = 'hey-research-lab';
const HEY = 'https://heyresearch.xyz';
// Listings of HEY itself in other people's lists, directories and awesome-lists are not fixes: a pull request that adds
// (or re-points) one of HEY's own names — HEY Research Lab, hey-research, heyresearch.xyz, hey-check — is a listing
// (public-apis#8410, awesome-web3#863, apd-core#955, buildwithclaude#563 …). They are left out of every fix count, table
// and picture, and the merged ones are named on their own line ("Where HEY is listed").
const NOT_FIXES = new Set(['punkpeye/awesome-remote-mcp-servers', 'punkpeye/awesome-mcp-servers']);
const HEY_NAME = /hey research lab|hey-research|heyresearch|hey-check/i;
const LISTING_VERB = /(^|:\s*)(add|point)\b/i;
const isListing = (item) => NOT_FIXES.has(repoOf(item)) || (HEY_NAME.test(item.title) && LISTING_VERB.test(item.title));
const headers = { accept: 'application/vnd.github+json', 'user-agent': 'hey-research-lab-profile' };
if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

async function search(q) {
  const items = [];
  for (let page = 1; page <= 10; page++) {
    // GitHub's search can answer a 5xx for a moment (2026-11-23, a 502 failed the run): three tries, a pause between.
    let res;
    for (let attempt = 1; ; attempt++) {
      res = await fetch(`https://api.github.com/search/issues?q=${encodeURIComponent(q)}&per_page=100&page=${page}`, { headers });
      if (res.ok || res.status < 500 || attempt === 3) break;
      await new Promise((resolve) => setTimeout(resolve, attempt * 10_000));
    }
    if (!res.ok) throw new Error(`GitHub search ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const body = await res.json();
    items.push(...body.items);
    if (items.length >= body.total_count || body.items.length < 100) break;
  }
  return items;
}

const repoOf = (item) => item.repository_url.replace('https://api.github.com/repos/', '');
const allPrs = await search(`is:pr author:${ACCOUNT} -user:${ACCOUNT}`);
const prs = allPrs.filter((item) => !isListing(item));
const listedIn = allPrs
  .filter((item) => isListing(item) && item.pull_request?.merged_at)
  .sort((a, b) => a.pull_request.merged_at.localeCompare(b.pull_request.merged_at));
const merged = prs.filter((item) => item.pull_request?.merged_at).sort((a, b) => b.pull_request.merged_at.localeCompare(a.pull_request.merged_at));
const repos = new Set(prs.map(repoOf));

const heyHeaders = { 'user-agent': 'hey-internal/profile-refresh' };
// HEY can answer a slow read with a 5xx at the edge: three tries, a pause between, then fail the run.
async function heyFetch(url) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, { headers: heyHeaders });
    if (res.ok || res.status < 500 || attempt === 3) return res;
    await new Promise((resolve) => setTimeout(resolve, attempt * 15_000));
  }
}
// A read can also answer 200 while a figure is being recomputed: `complete` says what it must hold, three tries again.
async function heyJson(path, complete = () => true) {
  for (let attempt = 1; ; attempt++) {
    const res = await heyFetch(`${HEY}${path}`);
    if (!res.ok) throw new Error(`HEY ${path} ${res.status}`);
    const body = await res.json();
    if (complete(body) || attempt === 3) return body;
    await new Promise((resolve) => setTimeout(resolve, attempt * 15_000));
  }
}
const catalogComplete = (c) => [c?.published, c?.verifiedBuildersOnChain, c?.hidden].every((v) => Number.isFinite(v));
const status = await heyJson('/api/status', (body) => catalogComplete(body.catalog));
const catalog = status.catalog ?? {};
const pages = catalog.published;
const builders = catalog.verifiedBuildersOnChain;
const records = typeof catalog.hidden === 'number' && typeof pages === 'number' ? catalog.hidden + pages : undefined;
if (![pages, builders, records].every((n) => Number.isFinite(n))) throw new Error('HEY status did not answer with the catalogue counts');

const n = (v) => v.toLocaleString('en-US');
const today = new Date().toISOString().slice(0, 10);

// ---------------------------------------------------------------- the stats card
// The figures, once: the wide card and the phone card draw the same ones. The third marks the ones drawn in lime.
const statTiles = () => [
  [n(records), 'Robinhood Chain projects and tokens on record'],
  [n(pages), 'project pages on Robinhood Chain, each claim with its source'],
  [n(builders), 'Verified Builders on Robinhood Chain', true],
  // Base, counted on its own and never added to Robinhood Chain's figures (2026-12-03).
  [baseChain ? n(baseChain.verifiedBuilders) : 'not read', baseChain ? `Verified Builders on Base, of ${n(baseChain.published)} Base pages` : 'Verified Builders on Base'],
  [n(prs.length), `fixes sent upstream, ${n(merged.length)} merged by their teams`],
  [n(publishedAdvisories.length), 'security advisories teams published with our credit'],
];
function card(theme) {
  const tiles = statTiles();
  // The same palette as every other picture on this profile (2026-11-01): HEY's ground, panels and lime.
  const t = { ...THEMES[theme], green: THEMES[theme].lime };
  const w = 1200, h = 188, gap = 12, tw = (w - 48 - gap * (tiles.length - 1)) / tiles.length;
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const body = tiles.map(([value, label], i) => {
    const x = 24 + i * (tw + gap);
    const words = label.split(' ');
    const lines = [''];
    for (const word of words) (lines[lines.length - 1] + ' ' + word).trim().length > 22 ? lines.push(word) : (lines[lines.length - 1] = (lines[lines.length - 1] + ' ' + word).trim());
    return `<g><rect x="${x}" y="24" width="${tw}" height="${h - 48}" rx="10" fill="${t.panel}" stroke="${t.line}"/>
<text x="${x + 16}" y="70" font-size="32" font-weight="700" fill="${i === 2 ? t.green : i === 3 ? t.baseText : t.ink}" font-family="-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif" letter-spacing="-1">${esc(value)}</text>
${lines.map((line, j) => `<text x="${x + 16}" y="${96 + j * 17}" font-size="13" fill="${t.sec}" font-family="-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif">${esc(line)}</text>`).join('\n')}</g>`;
  }).join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="HEY Research Lab in numbers">
<rect width="${w}" height="${h}" rx="14" fill="${t.bg}"/>
${body}
</svg>
`;
}

// ---------------------------------------------------------------- the live pictures (2026-11-01)
async function listProjects(status) {
  const items = [];
  for (let offset = 0; offset < 5000; ) {
    const res = await heyFetch(`${HEY}/api/projects?status=${status}&limit=100&offset=${offset}`);
    if (!res.ok) throw new Error(`HEY projects ${res.status}`);
    const body = await res.json();
    items.push(...body.items.map((p) => ({ slug: p.slug, lastShippedAt: p.lastShippedAt ?? null })));
    if (body.nextOffset == null || body.items.length === 0) break;
    offset = body.nextOffset;
  }
  return items;
}
const building = [...(await listProjects('SHIPPING')), ...(await listProjects('ACTIVE'))];
const week = await heyJson('/api/this-week');
const chain = await heyJson('/api/chain');
const agentStats = await heyJson('/api/agent/stats');
// The Uniswap v4 hooks directory (2026-11-05): how many hooks HEY ties to a published project, of how many it has seen.
const hooksAggregate = (await heyJson('/api/v4-hooks?limit=1', (body) => [body?.aggregate?.listed, body?.aggregate?.listedProjects, body?.aggregate?.seen].every((v) => Number.isInteger(v)))).aggregate;
if (![hooksAggregate?.listed, hooksAggregate?.listedProjects, hooksAggregate?.seen].every((v) => Number.isInteger(v))) throw new Error('HEY v4-hooks did not answer with its aggregate counts');
// The launchpads HEY credits by name (2026-11-13), A to Z: published project pages launched on each, read from
// /api/projects's own launchpad filter (its `total`), and the launch factories HEY indexes, from /api/status. A failed
// read draws "not read", never 0.
const PADS = [
  { key: 'fobo', name: 'FOBO', host: 'fobo.fun', reads: 'HEY reads its launch factory on chain, and every FOBO launch says "Launched via FOBO".' },
  { key: 'pons', name: 'Pons', host: 'ponsfamily.com', reads: 'HEY reads each launch record and the day a launch graduates into a Uniswap v4 pool.' },
  { key: 'torch', name: 'Torch', host: 'torchpad.fun', reads: 'The Torch team sent HEY its factory, and every Torch launch says "Launched via Torch".' },
];
for (const pad of PADS) {
  try {
    const body = await heyJson(`/api/projects?launchpad=${pad.key}&limit=1`, (b) => Number.isInteger(b?.total));
    pad.pages = Number.isInteger(body?.total) ? body.total : undefined;
  } catch {
    pad.pages = undefined;
  }
}
const factorySource = (status.sources ?? []).find((s) => s.id === 'FACTORIES');
const factories = Number.isInteger(factorySource?.count) ? factorySource.count : undefined;
// The MCP server's newest version in the Official MCP Registry. Not HEY's own service: a failed read keeps yesterday's line.
const MCP_NAME = 'io.github.hey-research-lab/hey-research';
let mcpVersion = null;
try {
  const res = await fetch(`https://registry.modelcontextprotocol.io/v0/servers/${encodeURIComponent(MCP_NAME)}/versions/latest`, { headers: { 'user-agent': headers['user-agent'] } });
  const body = res.ok ? await res.json() : null;
  if (body?.server?.name === MCP_NAME && /^\d+\.\d+\.\d+$/.test(body.server.version ?? '')) mcpVersion = body.server.version;
} catch {}
if (!mcpVersion) console.warn('MCP registry not read: keeping the README line as it is');
// The README's npm badge (2026-11-10), served from assets/badges like the others so GitHub's image proxy never waits on
// shields.io in a reader's browser: redrawn here once a day. A failed read keeps yesterday's file.
try {
  const res = await fetch('https://img.shields.io/npm/v/@hey-research-lab/sdk?style=flat-square&color=0B0E11&labelColor=1F242B&label=sdk', { headers: { 'user-agent': headers['user-agent'] } });
  const svg = res.ok ? await res.text() : '';
  if (/^<svg [^>]*aria-label="sdk: v\d+\.\d+\.\d+"/.test(svg) && svg.length < 4_000) writeFileSync('assets/badges/npm-sdk.svg', svg);
  else console.warn('npm badge not read: keeping the file as it is');
} catch {
  console.warn('npm badge not read: keeping the file as it is');
}
// Security advisories that credit this account (2026-11-03). The counts of unpublished ones are kept in the
// security repository (counts only, a project named only once its hall of fame lists it); published ones are read live.
const securityData = await (await fetch('https://raw.githubusercontent.com/hey-research-lab/security/main/data/advisories.json', { headers: { 'user-agent': headers['user-agent'] } })).json();
if (!Number.isInteger(securityData?.filed?.advisories) || !Number.isInteger(securityData?.acceptedOrPublished?.total)) throw new Error('security data/advisories.json did not parse');
const publishedAdvisories = [];
for (const { project, repository } of securityData.publishedReadFrom ?? []) {
  // Every page, by the Link header's cursor (this endpoint ignores ?page=): a repository can publish more than 100
  // advisories (Priors has), and a first page alone drops ours.
  let url = `https://api.github.com/repos/${repository}/security-advisories?state=published&per_page=100`;
  for (let pages = 0; url && pages < 20; pages++) {
    const res = await fetch(url, { headers });
    if (!res.ok) throw new Error(`GitHub advisories ${repository} ${res.status}`);
    for (const a of await res.json()) {
      if (a.state === 'published' && a.published_at && (a.credits ?? []).some((c) => c.login === ACCOUNT) && !publishedAdvisories.some((p) => p.id === a.ghsa_id)) publishedAdvisories.push({ project, id: a.ghsa_id, publishedAt: a.published_at });
    }
    url = res.headers.get('link')?.match(/<([^>]+)>;\s*rel="next"/)?.[1] ?? null;
  }
}
// Base, live on HEY since 28 Nov 2026 (2026-12-01): every page HEY publishes on Base, read from /api/projects?chain=8453,
// and each chain's own published pages and Verified Builders from the same answer's catalogue.byChain. Robinhood Chain and
// Base are counted apart and never added. A failed read draws "not read" and leaves the README line as it is, never 0.
let baseChains = null;
let baseItems = null;
let baseTotal = null;
try {
  const items = [];
  for (let offset = 0; offset < 5000; ) {
    const body = await heyJson(`/api/projects?chain=8453&limit=100&offset=${offset}`, (b) => Number.isInteger(b?.total) && Array.isArray(b?.catalogue?.byChain));
    if (!Array.isArray(body?.items) || !Number.isInteger(body?.total)) throw new Error('Base listing did not parse');
    if (offset === 0) { baseChains = body.catalogue?.byChain ?? null; baseTotal = body.total; }
    items.push(...body.items);
    if (body.nextOffset == null || body.items.length === 0) break;
    offset = body.nextOffset;
  }
  baseItems = items;
} catch (error) {
  console.warn(`Base not read (${error.message}): keeping the README line as it is`);
}
const chainOf = (id) => (Array.isArray(baseChains) ? baseChains.find((c) => c.chainId === id && Number.isInteger(c.published) && Number.isInteger(c.verifiedBuilders)) : undefined);
// One number for Robinhood Chain's Verified Builders everywhere on the page (2026-12-28): the count on that chain alone, as
// the website's homepage shows it. The listing's own byChain also counts pages whose badge is held on another chain.
const homeChain = chainOf(4663) && { ...chainOf(4663), published: pages, verifiedBuilders: builders };
const baseChain = chainOf(8453);
// The chains public on the website since 6–7 Dec 2026 (2026-12-07): Ethereum, BNB Smart Chain and Elysium from the same
// catalogue.byChain (the API reads all three since 11 Dec 2026), else from the chain page's own
// counts (its `<slug>-counts` list). Each is counted on its own and never added; a page that does not say draws "not read".
async function chainFromPage(slug, chainId, name) {
  try {
    const page = await (await heyFetch(`${HEY}/${slug}`)).text();
    const block = page.match(new RegExp(`data-testid="${slug}-counts"[^>]*>([\\s\\S]*?)</dl>`))?.[1] ?? '';
    const read = (label) => {
      const m = block.match(new RegExp(`<dt[^>]*>${label}</dt><dd[^>]*>([0-9,]+)<`));
      return m ? Number(m[1].replace(/,/g, '')) : undefined;
    };
    const published = read(`published on ${name}`);
    const verifiedBuilders = read(`Verified Builders on ${name}`);
    if (Number.isInteger(published) && Number.isInteger(verifiedBuilders)) return { chainId, chain: name, published, verifiedBuilders };
  } catch {}
  console.warn(`${name} not read from /${slug}`);
  return undefined;
}
const ethereumChain = chainOf(1) ?? (await chainFromPage('ethereum', 1, 'Ethereum'));
const bnbChain = chainOf(56) ?? (await chainFromPage('bsc', 56, 'BNB Smart Chain'));
const elysiumChain = chainOf(99901) ?? (await chainFromPage('elysium', 99901, 'Elysium'));
// Algorand (public on the website since 13 Dec 2026) and Solana (since 14 Dec 2026) are on the website only: the API and
// MCP do not read them, so their counts come from each chain page's own list. Every page published on either was checked
// by hand. Counted on their own and never added; a page that does not say draws "not read".
const solanaChain = await chainFromPage('solana', 792703809, 'Solana');
const algorandChain = await chainFromPage('algorand', 4160, 'Algorand');
// Arbitrum One (2026-12-28): a first preview on the website, a list checked by hand with no status, score or badge. The
// page's own count and check date; when the page stops saying either, the preview leaves the pictures.
let arbitrumPreview = null;
try {
  const page = (await (await heyFetch(`${HEY}/arbitrum`)).text()).replace(/<!--[\s\S]*?-->/g, '');
  const total = Number(page.match(/Showing 1[–-]\d+ of (\d+)\s+Arbitrum One builders/)?.[1]);
  const checked = page.match(/checked by hand on (\d{1,2} [A-Z][a-z]{2} \d{4})/)?.[1];
  if (Number.isInteger(total) && total > 0 && checked) arbitrumPreview = { total, checked };
} catch {}
if (!arbitrumPreview) console.warn('Arbitrum One preview not read: leaving it out');
// The teams that fixed what we reported, as the security repository's hall of fame lists them (public, kept by hand).
const hall = (await (await fetch('https://raw.githubusercontent.com/hey-research-lab/security/main/data/hall-of-fame.json', { headers: { 'user-agent': headers['user-agent'] } })).json()).teams;
if (!Array.isArray(hall) || !hall.length || !hall.every((x) => x.team && x.timeToFix)) throw new Error('security data/hall-of-fame.json did not parse');
// How many launchpads the Token Passport credits for the Launched stamp (2026-12-01). The page feeds no API, so this
// counts the partner links of its "launched" kind; a page that does not say leaves the number out of the picture.
let launchpadsCredited;
try {
  const page = await (await fetch(`${HEY}/passport`, { headers: { 'user-agent': headers['user-agent'] } })).text();
  const block = page.match(/data-kind="launched"[\s\S]*?<\/li>/)?.[0] ?? '';
  const count = (block.match(/data-testid="passport-partner-link"/g) ?? []).length;
  if (count > 0) launchpadsCredited = count;
} catch {}
if (!Number.isFinite(launchpadsCredited)) console.warn('Token Passport launchpads not read: leaving the count out');
// The products heyresearch.xyz/developers/built-with lists (2026-11-24), in the page's own order (A to Z): its name, its
// site, the oldest call HEY's 90-day request log holds and its HEY page when it has one. The page feeds no API, so this
// reads the page's own data-testid marks; a page that lists nothing readable leaves the README table as it is.
const unescapeHtml = (s) => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
let builtWith = [];
try {
  const page = await (await fetch(`${HEY}/developers/built-with`, { headers: { 'user-agent': headers['user-agent'] } })).text();
  for (const m of page.matchAll(/data-testid="built-with-entry"[^>]*>([\s\S]*?)<\/li>/g)) {
    const block = m[1];
    const name = block.match(/data-testid="built-with-name">([^<]+)</)?.[1];
    const site = block.match(/<a href="(https:\/\/[^"]+)"[^>]*data-testid="built-with-site"/)?.[1];
    const since = block.match(/dateTime="(\d{4}-\d{2}-\d{2})T/)?.[1];
    const project = block.match(/data-testid="built-with-project" href="(\/project\/[a-z0-9-]+)"/)?.[1] ?? null;
    if (!name || !site) { builtWith = []; break; }
    builtWith.push({ name: unescapeHtml(name).trim(), site: unescapeHtml(site), since: since ?? null, project });
  }
} catch {
  builtWith = [];
}
if (!builtWith.length) console.warn('Built with HEY not read: keeping the README table as it is');

// The chains' own marks (2026-12-03), as heyresearch.xyz's chain switcher draws them (apps/web/public/brand/chains), kept
// unmodified in assets/chains and carried inside the picture as data: URIs.
const MARK_FILES = { robinhood: 'robinhood-chain.png', base: 'base.svg', ethereum: 'ethereum.svg', bnb: 'bnb-chain.png', solana: 'solana.png', elysium: 'elysium.png', algorand: 'algorand.png', arbitrum: 'arbitrum.png' };
const chainMarks = Object.fromEntries(Object.entries(MARK_FILES).map(([key, file]) => [key, `data:${file.endsWith('.svg') ? 'image/svg+xml' : 'image/png'};base64,${readFileSync(`assets/chains/${file}`).toString('base64')}`]));

writeFileSync('assets/stats-light.svg', card('light'));
writeFileSync('assets/stats-dark.svg', card('dark'));
for (const theme of ['light', 'dark']) {
  if (homeChain && baseChain) writeFileSync(`assets/chains-${theme}.svg`, chains({ byChain: [homeChain, baseChain, ethereumChain, bnbChain, elysiumChain, solanaChain, algorandChain].filter(Boolean), marks: chainMarks, preview: arbitrumPreview }, theme));
  writeFileSync(`assets/advisories-${theme}.svg`, creditedAdvisories({ hand: securityData, published: publishedAdvisories }, theme));
  writeFileSync(`assets/chain-${theme}.svg`, constellation(building, theme, Date.now(), week));
  writeFileSync(`assets/ships-${theme}.svg`, shipTicker(week, theme));
  writeFileSync(`assets/fixes-${theme}.svg`, fixesMap(prs, repoOf, theme));
  writeFileSync(`assets/launches-${theme}.svg`, launchesVsBuilders(chain, theme));
  writeFileSync(`assets/agents-${theme}.svg`, agentsChart(agentStats, theme));
  writeFileSync(`assets/fixes-timeline-${theme}.svg`, fixesTimeline(prs, theme));
  writeFileSync(`assets/agent-${theme}.svg`, agentCard(theme));
  writeFileSync(`assets/hero-${theme}.svg`, hero({ chain, builders, pages, baseChain, preview: arbitrumPreview }, theme));
  writeFileSync(`assets/base-${theme}.svg`, baseLive({ byChain: [homeChain, baseChain].filter(Boolean), items: baseItems, total: baseTotal }, theme));
  writeFileSync(`assets/launchpads-${theme}.svg`, launchpads({ pads: PADS, factories, credited: launchpadsCredited }, theme));
  writeFileSync(`assets/validator-${theme}.svg`, validator(agentStats, theme));
  writeFileSync(`assets/how-${theme}.svg`, how(theme));
  writeFileSync(`assets/teams-${theme}.svg`, teams(hall, theme));
  if (builtWith.length) writeFileSync(`assets/built-${theme}.svg`, builtOn(builtWith, theme));
  // What a phone is served instead: the same figures, drawn to be read at 300 px.
  writeFileSync(`assets/hero-phone-${theme}.svg`, heroPhone({ chain, builders }, theme));
  writeFileSync(`assets/stats-phone-${theme}.svg`, statsPhone(statTiles(), theme));
  writeFileSync(`assets/how-phone-${theme}.svg`, howPhone(theme));
  writeFileSync(`assets/teams-phone-${theme}.svg`, teams(hall, theme, true));
  if (builtWith.length) writeFileSync(`assets/built-phone-${theme}.svg`, builtOn(builtWith, theme, true));
  if (homeChain && baseChain) writeFileSync(`assets/chains-phone-${theme}.svg`, chainsPhone({
    rows: [['robinhood', 'Robinhood Chain', homeChain], ['base', 'Base', baseChain], ['ethereum', 'Ethereum', ethereumChain], ['bnb', 'BNB Smart Chain', bnbChain], ['elysium', 'Elysium', elysiumChain], ['solana', 'Solana', solanaChain], ['algorand', 'Algorand', algorandChain]].map(([key, name, c]) => ({ key, name, published: c?.published, verifiedBuilders: c?.verifiedBuilders })),
    marks: chainMarks, preview: arbitrumPreview }, theme));
}

// ---------------------------------------------------------------- the README's live sections
const md = (s) => s.replace(/\|/g, '\\|').replace(/[<>]/g, '');
const shown = merged.slice(0, 12);
const fixes = [
  `**${n(prs.length)} pull requests** sent to **${n(repos.size)} repositories** we don’t own, **${n(merged.length)} merged** so far. `
    + 'When we read a team’s code to check what they shipped and find a bug we can fix, we send the fix: dead explorer links, '
    + 'wrong chain config, block-time maths, stale contract addresses. Each one is the team’s call to take.',
  '',
  '| Merged into | The fix |',
  '| --- | --- |',
  ...shown.map((item) => `| [${md(repoOf(item))}](${item.html_url}) | ${md(item.title)} |`),
  '',
  `Every fix, open, merged or closed: **[heyresearch.xyz/contributions](${HEY}/contributions)** · <sub>refreshed daily</sub>`,
].join('\n');

let readme = readFileSync('README.md', 'utf8');
const between = (name, content) => {
  const re = new RegExp(`(<!-- ${name}:START -->)[\\s\\S]*?(<!-- ${name}:END -->)`);
  if (!re.test(readme)) throw new Error(`README has no ${name} markers`);
  // A function replacer: a pull request title containing `$&` or `$1` must stay text, never a replacement pattern.
  readme = readme.replace(re, (_whole, start, end) => `${start}\n${content}\n${end}`);
};
between('FIXES', fixes);
const listedLinks = [...new Map(listedIn.map((item) => [repoOf(item), item])).values()].map((item) => `[${md(repoOf(item))}](${item.html_url})`);
between('LISTED', listedLinks.length
  ? `**Where HEY is listed:** ${listedLinks.join(' · ')}. These are pull requests that add HEY to someone else's list or directory, so they are not counted as fixes.`
  : '**Where HEY is listed:** none merged yet.');
between('HOOKS', `Of the **${n(hooksAggregate.seen)} hook contracts** HEY has seen in Robinhood Chain's Uniswap v4 pools, **${n(hooksAggregate.listed)}** are tied to **${n(hooksAggregate.listedProjects)} published projects**, each with the evidence that ties it: on chain, an address linked to the project, the project's factory, or HEY's review. **[heyresearch.xyz/integrations/uniswap/hooks](${HEY}/integrations/uniswap/hooks)** · <sub>refreshed daily</sub>`);
if (mcpVersion) between('MCP', `It is also listed in the [Official MCP Registry](https://registry.modelcontextprotocol.io/v0/servers/${encodeURIComponent(MCP_NAME)}/versions/latest) as \`${MCP_NAME}\`, version ${mcpVersion}, and on [mcptry](https://mcptry.com/servers/${MCP_NAME}).`);
if (homeChain && baseChain) between('BASE', `**${n(baseChain.published)} project pages on Base, ${n(baseChain.verifiedBuilders)} of them Verified Builders on Base.** Same rules as every page, no price or valuation: HEY measures no market on Base yet. **[heyresearch.xyz/base](${HEY}/base)** · <sub>refreshed daily</sub>`);
if (homeChain && baseChain) {
  const line = (c, name) => `**${name}** ${c ? `${n(c.published)} pages, ${n(c.verifiedBuilders)} Verified Builders` : 'not read'}`;
  between('CHAINS', `${[line(homeChain, 'Robinhood Chain'), line(baseChain, 'Base'), line(ethereumChain, 'Ethereum'), line(bnbChain, 'BNB Smart Chain'), line(elysiumChain, 'Elysium')].join(' · ')} · on the website only, every page checked by hand: ${[line(solanaChain, 'Solana'), line(algorandChain, 'Algorand')].join(' · ')}. ${arbitrumPreview ? ` First preview, no status, score or badge: **Arbitrum One** ${n(arbitrumPreview.total)} builders, checked by hand on ${arbitrumPreview.checked}.` : ''} Each chain counted on its own, never added · <sub>refreshed daily</sub>`);
}
if (builtWith.length) between('BUILTWITH', [
  '| Product | Using HEY since | On HEY |',
  '| --- | --- | --- |',
  ...builtWith.map((p) => `| [${md(p.name)}](${p.site}) | ${p.since ? `${p.since} or earlier` : 'not read'} | ${p.project ? `[its page](${HEY}${p.project})` : 'no page'} |`),
  '',
  `As listed on **[heyresearch.xyz/developers/built-with](${HEY}/developers/built-with)**, A to Z, a credit and never a ranking. "Using HEY since" is the oldest call HEY's request log still holds (it keeps 90 days) · <sub>refreshed daily</sub>`,
].join('\n'));
// The advisories that are not public yet (2026-11-24): filed (kept by hand in the security repository) less the published
// ones read live above, as of the day the hand count was made.
// Since 2026-12-03 the security repository keeps every advisory's state as read from GitHub (counts only): accepted and
// awaiting publication, in triage, closed, no longer reachable. Never a project, repository or severity for any of them.
{
  const asOf = new Date(`${securityData.asOf}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const st = securityData.states;
  if (st && [st.acceptedNotPublished, st.triage, st.closed, st.notReachable].every(Number.isInteger)) {
    between('NOTPUBLIC', `Read on ${asOf}: of the ${n(securityData.filed.advisories)} advisories we filed on GitHub across ${n(securityData.filed.projects)} projects, ${n(st.acceptedNotPublished)} are accepted and awaiting publication, ${n(st.triage)} are still in triage,\n${n(st.closed)} were closed by the team and ${n(st.notReachable)} are no longer reachable. ${Number.isInteger(securityData.elsewhere?.moreThan) ? `More than ${n(securityData.elsewhere.moreThan)} other reports` : 'More reports'} went by email,\ndirect message or a bounty programme. We name none of them until the team has fixed the issue and published it.`);
  } else {
    const notPublic = securityData.filed.advisories - publishedAdvisories.length;
    if (notPublic >= 0) between('NOTPUBLIC', `As of ${asOf}, ${n(notPublic)} more advisories we filed on GitHub are not public yet, and more reports went by email or direct\nmessage. We name none of them until the team has fixed the issue and published it.`);
  }
}
writeFileSync('README.md', readme);
console.log(`arbitrum=${arbitrumPreview ? `${arbitrumPreview.total} on ${arbitrumPreview.checked}` : 'not read'} hall=${hall.length} eth=${ethereumChain ? `${ethereumChain.published}/${ethereumChain.verifiedBuilders}` : 'not read'} bsc=${bnbChain ? `${bnbChain.published}/${bnbChain.verifiedBuilders}` : 'not read'} elysium=${elysiumChain ? `${elysiumChain.published}/${elysiumChain.verifiedBuilders}` : 'not read'} base=${baseChain ? `${baseChain.published}/${baseChain.verifiedBuilders}` : 'not read'} home=${homeChain ? `${homeChain.published}/${homeChain.verifiedBuilders}` : 'not read'} baseItems=${baseItems?.length ?? 'not read'} passportPads=${launchpadsCredited ?? 'not read'} launchpads=${PADS.map((p) => `${p.key}:${p.pages ?? 'not read'}`).join(',')} factories=${factories ?? 'not read'} hooks=${hooksAggregate.listed}/${hooksAggregate.seen} mcp=${mcpVersion ?? 'not read'} advisories=${publishedAdvisories.length} prs=${prs.length} repos=${repos.size} merged=${merged.length} listings=${allPrs.length - prs.length} listed=${listedIn.length} pages=${pages} builders=${builders} records=${records}`);

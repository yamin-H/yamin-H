// scripts/generate.mjs — zero dependencies, Node 20+
import { mkdir, writeFile } from "node:fs/promises";

/* ═══════════════ CONFIG ═══════════════ */
const USER = process.env.GH_USER || "yamin-H";
const TOKEN = process.env.GH_TOKEN || "";
const CFG = {
  name: "Yamin Hossain",
  title: "Fullstack AI Engineer",
  tagline: "I build AI agents that reproduce bugs, write the fix and open the PR.",
  country: "Bangladesh",
  city: { lat: 23.8103, lon: 90.4125, tz: "Asia/Dhaka" }, // ← window weather + wall clock: put YOUR city here
  stack: ["TypeScript", "Python", "React", "Next.js", "Node.js", "Docker", "PostgreSQL", "LangChain", "OpenAI", "Git"], // ← edit
    buttons: [
    { file: "btn-linkedin", label: "LINKEDIN", color: "#4aa8ff" },
    { file: "btn-website", label: "WEBSITE", color: "#4ade80" },
  ],,
};

/* ═══════════════ HELPERS ═══════════════ */
const MONO = "ui-monospace,SFMono-Regular,Menlo,Consolas,'Liberation Mono',monospace";
const SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";
const MON = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const n2 = (v) => +Number(v).toFixed(2);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const cut = (s, m) => (s.length > m ? s.slice(0, m - 1) + "…" : s);
const hash = (s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = (s) => () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
const wrap = (s = "", m, lines) => {
  const out = []; let cur = "";
  for (const w of s.split(/\s+/).filter(Boolean)) {
    if (cur && (cur + " " + w).length > m) { out.push(cur); cur = w; } else cur = cur ? cur + " " + w : w;
  }
  if (cur) out.push(cur);
  const r = out.slice(0, lines);
  if (out.length > lines) r[lines - 1] = cut(r[lines - 1] + "…", m);
  return r;
};

/* 5×7 pixel font, drawn as merged <rect> runs (no font files needed) */
const GLYPH = {
  A: ".###./#...#/#...#/#####/#...#/#...#/#...#", B: "####./#...#/#...#/####./#...#/#...#/####.",
  C: ".###./#...#/#..../#..../#..../#...#/.###.", D: "####./#...#/#...#/#...#/#...#/#...#/####.",
  E: "#####/#..../#..../####./#..../#..../#####", F: "#####/#..../#..../####./#..../#..../#....",
  G: ".###./#...#/#..../#.###/#...#/#...#/.####", H: "#...#/#...#/#...#/#####/#...#/#...#/#...#",
  I: ".###./..#../..#../..#../..#../..#../.###.", J: "..###/...#./...#./...#./...#./#..#./.##..",
  K: "#...#/#..#./#.#../##.../#.#../#..#./#...#", L: "#..../#..../#..../#..../#..../#..../#####",
  M: "#...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#", N: "#...#/##..#/#.#.#/#..##/#...#/#...#/#...#",
  O: ".###./#...#/#...#/#...#/#...#/#...#/.###.", P: "####./#...#/#...#/####./#..../#..../#....",
  Q: ".###./#...#/#...#/#...#/#.#.#/#..#./.##.#", R: "####./#...#/#...#/####./#.#../#..#./#...#",
  S: ".####/#..../#..../.###./....#/....#/####.", T: "#####/..#../..#../..#../..#../..#../..#..",
  U: "#...#/#...#/#...#/#...#/#...#/#...#/.###.", V: "#...#/#...#/#...#/#...#/#...#/.#.#./..#..",
  W: "#...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#", X: "#...#/#...#/.#.#./..#../.#.#./#...#/#...#",
  Y: "#...#/#...#/.#.#./..#../..#../..#../..#..", Z: "#####/....#/...#./..#../.#.../#..../#####",
  0: ".###./#...#/#..##/#.#.#/##..#/#...#/.###.", 1: "..#../.##../..#../..#../..#../..#../.###.",
  2: ".###./#...#/....#/...#./..#../.#.../#####", 3: "####./....#/....#/.###./....#/....#/####.",
  4: "...#./..##./.#.#./#..#./#####/...#./...#.", 5: "#####/#..../####./....#/....#/#...#/.###.",
  6: ".###./#..../#..../####./#...#/#...#/.###.", 7: "#####/....#/...#./..#../.#.../.#.../.#...",
  8: ".###./#...#/#...#/.###./#...#/#...#/.###.", 9: ".###./#...#/#...#/.####/....#/....#/.###.",
  " ": "...../...../...../...../...../...../.....", ">": "#..../.#.../..#../...#./..#../.#.../#....",
  _: "...../...../...../...../...../...../#####", "-": "...../...../...../#####/...../...../.....",
  ".": "...../...../...../...../...../.##../.##..", ":": "...../.##../.##../...../.##../.##../.....",
  "/": "....#/....#/...#./..#../.#.../#..../#....", "+": "...../..#../..#../#####/..#../..#../.....",
  "%": "##..#/##..#/...#./..#../.#.../#..##/#..##", "!": "..#../..#../..#../..#../..#../...../..#..",
  "?": ".###./#...#/....#/...#./..#../...../..#..", "=": "...../...../#####/...../#####/...../.....",
};
function px(text, x, y, s = 1, fill = "#fff") {
  let d = "", cx = x;
  for (const ch of String(text).toUpperCase()) {
    const rows = (GLYPH[ch] || GLYPH["?"]).split("/");
    rows.forEach((row, r) => {
      for (let c = 0; c < 5; c++) {
        if (row[c] !== "#") continue;
        let e = c; while (e < 5 && row[e] === "#") e++;
        d += `<rect x="${n2(cx + c * s)}" y="${n2(y + r * s)}" width="${n2((e - c) * s)}" height="${n2(s)}"/>`;
        c = e - 1;
      }
    });
    cx += 6 * s;
  }
  return `<g fill="${fill}" shape-rendering="crispEdges">${d}</g>`;
}
const pxw = (t, s = 1) => String(t).length * 6 * s - s;

function sprite(rows, x, y, pal, s = 1) {
  let d = "";
  rows.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      const k = row[c]; if (k === "." || !pal[k]) continue;
      let e = c; while (e < row.length && row[e] === k) e++;
      d += `<rect x="${n2(x + c * s)}" y="${n2(y + r * s)}" width="${n2((e - c) * s)}" height="${n2(s)}" fill="${pal[k]}"/>`;
      c = e - 1;
    }
  });
  return `<g shape-rendering="crispEdges">${d}</g>`;
}

/* symmetric pixel "invader" icon, unique per seed */
function invader(seed, s, color) {
  const r = rng(hash(seed) + 1); let a = "", b = "";
  for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) {
    const on = x > 2 && y > 0 && y < 7 ? r() > 0.2 : r() > 0.52, hi = r() > 0.82;
    if (!on) continue;
    for (const xx of [x, 7 - x]) { const q = `<rect x="${xx * s}" y="${y * s}" width="${s}" height="${s}"/>`; a += q; if (hi) b += q; }
  }
  return `<g shape-rendering="crispEdges"><g fill="${color}">${a}</g><g fill="#fff" opacity=".35">${b}</g></g>`;
}

/* typewriter reveal + blinking block cursor (pure SMIL) */
function typing(id, x, y, w, h, n, col, hold, step) {
  const v = [];
  for (let i = 0; i <= n; i++) v.push(n2((w * i) / n));
  for (let i = 0; i < hold; i++) v.push(w);
  for (let i = 0; i < 4; i++) v.push(0);
  const dur = n2(v.length * step), wv = v.join(";"), xv = v.map((q) => n2(x + q)).join(";");
  return `<clipPath id="${id}"><rect x="${x}" y="${y}" width="0" height="${h}"><animate attributeName="width" values="${wv}" dur="${dur}s" calcMode="discrete" repeatCount="indefinite"/></rect></clipPath>` +
    `<rect x="${x}" y="${y}" width="${n2(Math.max(2, w / n / 1.7))}" height="${h}" fill="${col}"><animate attributeName="x" values="${xv}" dur="${dur}s" calcMode="discrete" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0" dur=".9s" calcMode="discrete" repeatCount="indefinite"/></rect>`;
}

/* pixel odometer: digits roll up to the real number, then loop */
function odo(id, value, x, y, s, fill, delay = 0) {
  const str = String(value), H = 9 * s, w = pxw(str, s); let cols = "";
  [...str].forEach((ch, i) => {
    const d = +ch; let strip = "";
    for (let k = 0; k <= d; k++) strip += px(k, x + i * 6 * s, y + k * H, s, fill);
    const to = -d * H;
    cols += `<g>${strip}<animateTransform attributeName="transform" type="translate" values="0 0;0 ${to};0 ${to}" keyTimes="0;.22;1" calcMode="spline" keySplines=".16 1 .3 1;0 0 1 1" dur="10s" begin="${n2(delay + i * 0.12)}s" repeatCount="indefinite"/></g>`;
  });
  return `<clipPath id="${id}"><rect x="${x - 1}" y="${y - 1}" width="${w + 2}" height="${7 * s + 2}"/></clipPath><g clip-path="url(#${id})">${cols}</g>`;
}

/* shared CSS (works inside <img> on GitHub: inline <style> is allowed) */
const CSS = `text{font-family:${MONO}}.sans{font-family:${SANS}}
@keyframes fall{from{transform:translate(0,-6px)}to{transform:translate(-5px,56px)}}
@keyframes snow{from{transform:translate(0,-4px)}to{transform:translate(6px,54px)}}
@keyframes drift{from{transform:translateX(-24px)}to{transform:translateX(50px)}}
@keyframes twinkle{0%,100%{opacity:.2}50%{opacity:1}}
@keyframes mote{0%,100%{transform:translate(0,0);opacity:.1}50%{transform:translate(var(--dx),var(--dy));opacity:.9}}
@keyframes steam{0%{transform:translate(0,0);opacity:0}25%{opacity:.7}100%{transform:translate(var(--dx),-9px);opacity:0}}
@keyframes rise{0%{transform:translateY(0);opacity:0}15%{opacity:.9}100%{transform:translateY(-12px);opacity:0}}
@keyframes zf{0%{transform:translate(0,0);opacity:0}20%{opacity:1}100%{transform:translate(9px,-20px);opacity:0}}
@keyframes breathe{0%,100%{transform:scaleY(1)}50%{transform:scaleY(1.07)}}
@keyframes scroll{to{transform:translateY(var(--to))}}
@keyframes wave{0%,72%,100%{transform:scale(1)}84%{transform:scale(1.32)}}
@keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
@keyframes sweep{from{transform:translateX(-80px)}to{transform:translateX(480px)}}
@keyframes flame{0%,100%{transform:scale(1,1)}50%{transform:scale(.94,1.1)}}
@keyframes flash{0%,90%,100%{opacity:0}91%{opacity:.85}92%{opacity:.1}93%{opacity:.7}96%{opacity:0}}
@keyframes fog{from{transform:translateX(-30px)}to{transform:translateX(30px)}}
.fall{animation:fall var(--t) linear var(--d) infinite}.snow{animation:snow var(--t) linear var(--d) infinite}
.drift{animation:drift var(--t) linear var(--d) infinite}.tw{animation:twinkle var(--t) ease-in-out var(--d) infinite}
.mote{animation:mote var(--t) ease-in-out var(--d) infinite}.steam{animation:steam var(--t) ease-out var(--d) infinite}
.rise{animation:rise var(--t) ease-out var(--d) infinite}.zf{animation:zf 5s ease-out var(--d) infinite}
.breathe{transform-box:fill-box;transform-origin:50% 100%;animation:breathe 3.4s ease-in-out infinite}
.scroll{animation:scroll var(--t) steps(var(--n)) infinite}
.wave{transform-box:fill-box;transform-origin:center;animation:wave 6s ease-in-out var(--d) infinite}
.bob{animation:bob 3.2s ease-in-out var(--d) infinite}.sweep{animation:sweep var(--t) linear var(--d) infinite}
.flame{transform-box:fill-box;transform-origin:50% 100%;animation:flame .9s ease-in-out infinite}
.flash{animation:flash 8s linear var(--d) infinite}.fog{animation:fog var(--t) ease-in-out var(--d) infinite alternate}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}`;

const wrapSvg = (w, h, body, defs = "", outW = w, title = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${outW}" height="${n2((h * outW) / w)}" role="img">${title ? `<title>${esc(title)}</title>` : ""}<style>${CSS}</style><defs>${defs}</defs>${body}</svg>`;

const frameDefs = (id, w) =>
  `<linearGradient id="bg${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#131b28"/><stop offset="1" stop-color="#0c1118"/></linearGradient>
<linearGradient id="bd${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${w}" y2="0"><stop offset="0" stop-color="#1e2837"/><stop offset=".5" stop-color="#4ade80" stop-opacity=".7"/><stop offset="1" stop-color="#1e2837"/><animateTransform attributeName="gradientTransform" type="translate" values="${-w} 0;${w} 0" dur="8s" repeatCount="indefinite"/></linearGradient>
<pattern id="dots${id}" width="14" height="14" patternUnits="userSpaceOnUse"><rect x="6" y="6" width="1.2" height="1.2" fill="#fff" opacity=".05"/></pattern>
<filter id="blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter>`;
const frame = (id, w, h) =>
  `<rect width="${w}" height="${h}" rx="14" fill="url(#bg${id})"/><rect width="${w}" height="${h}" rx="14" fill="url(#dots${id})"/><rect x=".75" y=".75" width="${w - 1.5}" height="${h - 1.5}" rx="13.25" fill="none" stroke="url(#bd${id})" stroke-width="1.5"/>`;

function header(id, label, w, color = "#4ade80") {
  const t = "> " + label, tw = pxw(t, 3);
  return typing(`h${id}`, 36, 24, tw, 21, t.length, color, 70, 0.12) +
    `<g clip-path="url(#h${id})">${px(t, 36, 24, 3, color)}</g>` +
    `<line x1="${36 + tw + 18}" y1="35" x2="${w - 36}" y2="35" stroke="#243247" stroke-width="1.5" stroke-dasharray="3 6"><animate attributeName="stroke-dashoffset" from="0" to="-18" dur="1.2s" repeatCount="indefinite"/></line>`;
}

/* ═══════════════ DATA ═══════════════ */
const Q = `query($login:String!){user(login:$login){
 login avatarUrl(size:28) followers{totalCount}
 repositories(ownerAffiliations:OWNER,privacy:PUBLIC,first:100,orderBy:{field:PUSHED_AT,direction:DESC}){
  totalCount
  nodes{name description stargazerCount isFork primaryLanguage{name color}
   languages(first:6,orderBy:{field:SIZE,direction:DESC}){edges{size node{name color}}}
   defaultBranchRef{target{...on Commit{history(first:4){nodes{messageHeadline oid committedDate}}}}}}}
 pinnedItems(first:4,types:REPOSITORY){nodes{...on Repository{name description stargazerCount primaryLanguage{name color}}}}
 contributionsCollection{totalCommitContributions totalPullRequestContributions
  contributionCalendar{totalContributions weeks{contributionDays{contributionCount weekday date}}}}
}}`;

async function gql(query, variables) {
  const r = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `bearer ${TOKEN}`, "Content-Type": "application/json", "User-Agent": "profile-visuals" },
    body: JSON.stringify({ query, variables }),
  });
  const j = await r.json();
  if (!r.ok || j.errors) throw new Error(JSON.stringify(j.errors || r.statusText));
  return j.data;
}

function streaks(days) {
  let best = 0, run = 0;
  for (const d of days) { run = d.c > 0 ? run + 1 : 0; best = Math.max(best, run); }
  let cur = 0, i = days.length - 1;
  if (days[i] && days[i].c === 0) i--; // today may not have happened yet
  for (; i >= 0 && days[i].c > 0; i--) cur++;
  return { best, cur };
}

async function github() {
  const { user: u } = await gql(Q, { login: USER });
  const repos = u.repositories.nodes.filter((r) => !r.isFork);
  const cc = u.contributionsCollection, cal = cc.contributionCalendar;
  const weeks = cal.weeks.map((w) => w.contributionDays.map((d) => ({ c: d.contributionCount, wd: d.weekday, date: d.date })));
  const bytes = {};
  for (const r of repos) for (const e of r.languages.edges) { const b = (bytes[e.node.name] ??= { size: 0, color: e.node.color }); b.size += e.size; }
  const total = Object.values(bytes).reduce((a, b) => a + b.size, 0) || 1;
  const langs = Object.entries(bytes).sort((a, b) => b[1].size - a[1].size).slice(0, 6)
    .map(([name, v]) => ({ name, color: v.color || "#8b949e", pct: v.size / total, lv: clamp(Math.floor(Math.log2(v.size / 500 + 1)), 1, 99) }));
  const pinned = u.pinnedItems.nodes.filter(Boolean);
  const topRepos = [...repos].sort((a, b) => b.stargazerCount - a.stargazerCount).slice(0, 4);
  const projects = (pinned.length ? pinned : topRepos).map((r) => ({
    name: r.name, desc: r.description || "A project in progress.", stars: r.stargazerCount,
    lang: r.primaryLanguage?.name || "Code", color: r.primaryLanguage?.color || "#8b949e",
  }));
  const log = repos.slice(0, 10)
    .flatMap((r) => (r.defaultBranchRef?.target?.history?.nodes || []).map((c) => ({ repo: r.name, msg: c.messageHeadline, at: c.committedDate })))
    .filter((c) => !/^merge /i.test(c.msg)).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 9);
  const { best, cur } = streaks(weeks.flat());
  let avatar = null;
  try {
    const av = await fetch(u.avatarUrl);
    if (av.ok) avatar = `data:${av.headers.get("content-type") || "image/png"};base64,${Buffer.from(await av.arrayBuffer()).toString("base64")}`;
  } catch {}
  return {
    followers: u.followers.totalCount, repoCount: u.repositories.totalCount,
    stars: repos.reduce((a, r) => a + r.stargazerCount, 0),
    commits: cc.totalCommitContributions, prs: cc.totalPullRequestContributions, year: cal.totalContributions,
    best, cur, weeks: weeks.slice(-30), langs, projects, log, latest: repos[0]?.name || "something new", avatar,
  };
}

const demoWeeks = () => { const r = rng(3); return Array.from({ length: 30 }, (_, w) => Array.from({ length: 7 }, (_, d) => ({ c: r() > 0.55 ? Math.floor(r() * 9) : 0, wd: d, date: new Date(Date.now() - ((29 - w) * 7 + (6 - d)) * 864e5).toISOString().slice(0, 10) }))); };
const demo = () => ({
  followers: 2, repoCount: 47, stars: 15, commits: 323, prs: 58, year: 440, best: 7, cur: 0, weeks: demoWeeks(), avatar: null, latest: "Portfolio",
  langs: [{ name: "TypeScript", color: "#3178c6", pct: 0.5, lv: 9 }, { name: "Python", color: "#3572A5", pct: 0.25, lv: 7 }, { name: "JavaScript", color: "#f1e05a", pct: 0.15, lv: 6 }, { name: "HTML", color: "#e34c26", pct: 0.07, lv: 4 }, { name: "CSS", color: "#563d7c", pct: 0.03, lv: 3 }],
  projects: [{ name: "ai-pr-reviewer-yamin", desc: "A project in progress.", stars: 1, lang: "TypeScript", color: "#3178c6" }, { name: "Bug-Reproducer-Autonomous-AI-Agent", desc: "Built a full-stack AI agent that autonomously reproduces GitHub bugs, writes tests, generates fixes, and opens PRs", stars: 1, lang: "TypeScript", color: "#3178c6" }],
  log: [{ repo: "portfolio", msg: "feat: pixel room hero" }, { repo: "ai-pr-reviewer", msg: "fix(review): dedupe comments" }, { repo: "bug-reproducer", msg: "feat(agent): open PR with fix" }, { repo: "portfolio", msg: "style: tune the palette" }, { repo: "ai-pr-reviewer", msg: "chore: bump deps" }, { repo: "bug-reproducer", msg: "test: add repro harness" }],
});

async function getWeather() {
  try {
    const { lat, lon, tz } = CFG.city;
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,is_day&timezone=${encodeURIComponent(tz)}`);
    const c = (await r.json()).current;
    return { t: Math.round(c.temperature_2m), code: c.weather_code, day: !!c.is_day };
  } catch { return { t: 28, code: 2, day: true }; }
}
function sky(code) {
  if (code >= 95) return { k: "storm", label: "STORM" };
  if (code >= 85 || (code >= 71 && code <= 77)) return { k: "snow", label: "SNOW" };
  if (code >= 51) return { k: "rain", label: "RAIN" };
  if (code === 45 || code === 48) return { k: "fog", label: "FOG" };
  if (code === 3) return { k: "cloud", label: "CLOUDY" };
  if (code >= 1) return { k: "partly", label: "FAIR" };
  return { k: "clear", label: "CLEAR" };
}
async function data() {
  const weather = await getWeather();
  let g;
  try { g = await github(); } catch (e) { console.warn("GitHub fetch failed, using demo data:", e.message); g = demo(); }
  return { weather, ...g };
}

/* ═══════════════ HERO: THE LIVING PIXEL ROOM (200×100 grid) ═══════════════ */
const SUN = ["..XXXXX..", ".XXYYYXX.", "XXYYYYYXX", "XYYYYYYYX", "XYYYYYYYX", "XYYYYYYYX", "XXYYYYYXX", ".XXYYYXX.", "..XXXXX.."];
const MOON = ["..XXXX...", ".XXXYY...", "XXXYY....", "XXXY.....", "XXXY.....", "XXXY.....", "XXXYY....", ".XXXYY...", "..XXXX..."];
const CLOUD = ["....XXXX........", "..XXXXXXXX..XX..", ".XXXXXXXXXXXXXX.", "XXXXXXXXXXXXXXXX", ".YYYYYYYYYYYYYY."];
const TROPHY = ["X.XXX.X", "XXXYXXX", ".XXYXX.", "..XXX..", "...X...", "...X...", "..XXX..", ".XXXXX."];
const FLAME = ["....X....", "....X....", "...XX....", "..XXX.X..", "..XXXXX..", ".XXYYXXX.", ".XXYYYXX.", ".XYYYYYX.", ".XYYYYYX.", "..XYYYX..", "...XXX..."];

function hero(D) {
  const R = rng(11), Wx = D.weather, S = sky(Wx.code), night = !Wx.day, by = (m) => m[S.k];
  const top = night ? "#070c24" : by({ clear: "#3f9cf0", partly: "#58aaf0", cloud: "#7f93ab", fog: "#97a7b9", rain: "#566882", snow: "#a3b6cc", storm: "#34405a" });
  const bot = night ? "#1c2a5c" : by({ clear: "#a9ddff", partly: "#b6e1ff", cloud: "#b4c2d2", fog: "#cdd6e0", rain: "#8092ab", snow: "#dde8f2", storm: "#58667f" });
  const wet = S.k === "rain" || S.k === "storm";
  const cc = night ? ["#3d4977", "#2c3660"] : wet ? ["#8794a9", "#677387"] : ["#ffffff", "#ccd7e4"];
  const ncl = { clear: night ? 0 : 1, partly: 3, cloud: 5, fog: 2, rain: 5, storm: 5, snow: 4 }[S.k];
  const sunny = !night && (S.k === "clear" || S.k === "partly"), moony = night && (S.k === "clear" || S.k === "partly");
  const starry = night && ["clear", "partly", "cloud"].includes(S.k);

  /* — what the window shows — */
  let sk = "";
  if (starry) for (let i = 0; i < 20; i++) sk += `<rect class="tw" style="--t:${n2(2 + R() * 3)}s;--d:-${n2(R() * 4)}s" x="${14 + Math.floor(R() * 38)}" y="${8 + Math.floor(R() * 26)}" width="1" height="1" fill="#fff"/>`;
  if (sunny) sk += `<circle cx="40.5" cy="18.5" r="12" fill="url(#sunGlow)"><animate attributeName="r" values="11;15;11" dur="5s" repeatCount="indefinite"/></circle><g><animateTransform attributeName="transform" type="rotate" from="0 40.5 18.5" to="360 40.5 18.5" dur="28s" repeatCount="indefinite"/>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<rect x="40" y="10" width="1" height="3" fill="#ffd166" transform="rotate(${a} 40.5 18.5)"/>`).join("")}</g>${sprite(SUN, 36, 14, { X: "#ffb703", Y: "#ffe27a" })}`;
  if (moony) sk += `<circle cx="40.5" cy="18.5" r="13" fill="url(#moonGlow)"/>${sprite(MOON, 36, 14, { X: "#f4efd2", Y: "#d9cf9c" })}`;
  for (let i = 0; i < ncl; i++) sk += `<g class="drift" style="--t:${n2(45 + R() * 45)}s;--d:-${n2(R() * 70)}s"><g transform="translate(14 ${10 + ((i * 7) % 26)})">${sprite(CLOUD, 0, 0, { X: cc[0], Y: cc[1] })}</g></g>`;
  if (wet) for (let i = 0; i < (S.k === "storm" ? 38 : 26); i++) sk += `<rect class="fall" style="--t:${n2(0.5 + R() * 0.4)}s;--d:-${n2(R() * 1.2)}s" x="${n2(14 + R() * 44)}" y="8" width=".7" height="3.4" fill="#bfdcff" opacity=".8"/>`;
  if (S.k === "snow") for (let i = 0; i < 24; i++) sk += `<rect class="snow" style="--t:${n2(3.5 + R() * 3)}s;--d:-${n2(R() * 6)}s" x="${n2(14 + R() * 40)}" y="8" width="1" height="1" fill="#fff"/>`;
  if (S.k === "fog") for (let i = 0; i < 3; i++) sk += `<rect class="fog" style="--t:${6 + i * 2}s;--d:-${i * 2}s" x="6" y="${14 + i * 11}" width="60" height="6" fill="#dfe7ef" opacity=".3"/>`;
  if (S.k === "storm") sk += `<rect class="flash" style="--d:0s" x="14" y="8" width="40" height="38" fill="#fff"/><polygon class="flash" style="--d:0s" points="36,8 31,24 36,24 30,42 42,20 36,20 40,8" fill="#fff6b0"/>`;

  /* — floor planks — */
  let floor = `<rect y="80" width="200" height="20" fill="#2c1e14"/>`;
  for (let r = 0; r < 4; r++) for (let x = -(r % 2) * 9; x < 200; x += 18)
    floor += `<rect x="${x + 1}" y="${80 + r * 5 + 1}" width="17" height="4" fill="${["#4a3424", "#44301f", "#4f392a"][Math.floor(R() * 3)]}"/>`;

  /* — one book per language — */
  const bc = D.langs.map((l) => l.color), spare = ["#7c5cff", "#2dd4bf", "#f59e0b", "#ef4444", "#3b82f6", "#ec4899", "#22c55e"];
  while (bc.length < 6) bc.push(spare[bc.length]);
  let bx = 152, books = "";
  bc.slice(0, 7).forEach((c, i, a) => {
    const w = 3 + Math.floor(R() * 2), h = 9 + Math.floor(R() * 5), y = 40 - h, last = i === a.length - 1;
    books += `<g${last ? ` transform="rotate(-13 ${bx + w} 40)"` : ""}><rect x="${bx}" y="${y}" width="${w}" height="${h}" fill="${c}"/><rect x="${bx}" y="${y}" width="1" height="${h}" fill="#fff" opacity=".2"/><rect x="${bx}" y="${y + 2}" width="${w}" height="1" fill="#fff" opacity=".35"/><rect x="${bx}" y="${y + h - 3}" width="${w}" height="1" fill="#000" opacity=".3"/><rect x="${bx}" y="${y}" width="${w}" height="${h}" fill="#fff" opacity="0"><animate attributeName="opacity" values="0;.45;0;0" keyTimes="0;.08;.16;1" dur="6s" begin="${n2(i * 0.7)}s" repeatCount="indefinite"/></rect></g>`;
    bx += w;
  });
  books += `<rect x="${bx + 1}" y="32" width="2" height="8" fill="#3a4256"/>`;
  const shelf = (y) => `<rect x="148" y="${y}" width="46" height="2" fill="#7a5233"/><rect x="148" y="${y}" width="46" height="1" fill="#96683f"/><rect x="152" y="${y + 2}" width="2" height="3" fill="#3a2a1e"/><rect x="188" y="${y + 2}" width="2" height="3" fill="#3a2a1e"/>`;

  /* — wall clock, set to the time the script ran, then ticking — */
  const p = new Intl.DateTimeFormat("en-GB", { timeZone: CFG.city.tz, hour: "numeric", minute: "numeric", second: "numeric", hourCycle: "h23" }).formatToParts(new Date());
  const g = (k) => +p.find((x) => x.type === k).value, T = { h: g("hour"), m: g("minute"), s: g("second") };
  const hand = (len, w, col, a0, dur) => `<line x1="172" y1="16" x2="172" y2="${16 - len}" stroke="${col}" stroke-width="${w}" stroke-linecap="square"><animateTransform attributeName="transform" type="rotate" from="${n2(a0)} 172 16" to="${n2(a0 + 360)} 172 16" dur="${dur}s" repeatCount="indefinite"/></line>`;

  /* — the monitor: your latest commits, scrolling — */
  let log = D.log.length ? D.log : [{ repo: "portfolio", msg: "feat: ship the new hero" }];
  while (log.length < 6) log = [...log, ...log];
  const N = log.length, LH = 3.3;
  const lines = log.map((l, i) => { const pf = cut(l.repo, 12) + ":"; return `<text x="90" y="${n2(31 + i * LH)}" font-size="2.3" fill="#9be8b0"><tspan fill="#f2c14e">${esc(pf)}</tspan> ${esc(cut(l.msg, 30 - pf.length))}</text>`; }).join("");

  /* — small ambient bits — */
  let motes = "", parts = "", keys = `<rect x="94" y="60" width="24" height="2" fill="#2d3550"/>`;
  for (let i = 0; i < 9; i++) motes += `<rect class="mote" style="--t:${n2(3 + R() * 4)}s;--d:-${n2(R() * 5)}s;--dx:${n2(R() * 6 - 3)}px;--dy:${n2(R() * 6 - 3)}px" x="${n2(68 + R() * 24)}" y="${n2(48 + R() * 12)}" width=".8" height=".8" fill="#ffe3a3"/>`;
  for (let i = 0; i < 6; i++) parts += `<rect class="rise" style="--t:${n2(3 + R() * 2)}s;--d:-${n2(R() * 5)}s" x="${90 + Math.floor(R() * 44)}" y="21" width="1" height="1" fill="#5df08a"/>`;
  for (let i = 0; i < 12; i++) keys += `<rect x="${95 + i * 2}" y="60.4" width="1.2" height="1" fill="#46527a"><animate attributeName="fill" values="#46527a;#7dffb0;#46527a" dur="${n2(1.5 + R() * 3)}s" begin="${n2(R() * 3)}s" repeatCount="indefinite"/></rect>`;

  const defs = `
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bot}"/></linearGradient>
<radialGradient id="sunGlow"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".9"/><stop offset="1" stop-color="#ffd166" stop-opacity="0"/></radialGradient>
<radialGradient id="moonGlow"><stop offset="0" stop-color="#cfd9ff" stop-opacity=".55"/><stop offset="1" stop-color="#cfd9ff" stop-opacity="0"/></radialGradient>
<linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${night ? "#9bb8ff" : "#ffe6a0"}" stop-opacity=".26"/><stop offset="1" stop-color="${night ? "#9bb8ff" : "#ffe6a0"}" stop-opacity="0"/></linearGradient>
<linearGradient id="cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd98a" stop-opacity=".34"/><stop offset="1" stop-color="#ffd98a" stop-opacity=".03"/></linearGradient>
<linearGradient id="band" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7dffb0" stop-opacity="0"/><stop offset=".5" stop-color="#7dffb0" stop-opacity=".16"/><stop offset="1" stop-color="#7dffb0" stop-opacity="0"/></linearGradient>
<linearGradient id="wallShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05070f" stop-opacity=".55"/><stop offset=".6" stop-color="#05070f" stop-opacity="0"/></linearGradient>
<radialGradient id="vig" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient>
<pattern id="wall" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#141a2e"/><rect width="5" height="10" fill="#171f37"/></pattern>
<pattern id="scan" width="2" height="1.2" patternUnits="userSpaceOnUse"><rect width="2" height=".5" fill="#000" opacity=".28"/></pattern>
<pattern id="scan2" width="1" height="1" patternUnits="userSpaceOnUse"><rect width="1" height=".4" fill="#000" opacity=".5"/></pattern>
<filter id="blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3"/></filter>
<filter id="glow" x="-20%" y="-300%" width="140%" height="700%"><feGaussianBlur stdDeviation=".8"/></filter>
<clipPath id="glass"><rect x="14" y="8" width="40" height="38"/></clipPath>
<clipPath id="scr"><rect x="88" y="24" width="48" height="27"/></clipPath>
<clipPath id="logc"><rect x="88" y="28.6" width="48" height="19.4"/></clipPath>
<clipPath id="plate"><rect x="58" y="4" width="84" height="11"/></clipPath>`;

  const body = `
<rect width="200" height="100" fill="url(#wall)"/><rect width="200" height="80" fill="url(#wallShade)"/>
${floor}
<rect y="77" width="200" height="3" fill="#6b4a30"/><rect y="77" width="200" height="1" fill="#85603d"/>

<polygon points="18,80 50,80 76,99 28,99" fill="url(#beam)"><animate attributeName="opacity" values=".7;1;.7" dur="6s" repeatCount="indefinite"/></polygon>
<rect x="9" y="48" width="50" height="4" fill="#7a5233"/><rect x="9" y="48" width="50" height="1" fill="#96683f"/>
<rect x="12" y="6" width="44" height="42" fill="#0a0e19"/>
<g clip-path="url(#glass)"><rect x="14" y="8" width="40" height="38" fill="url(#sky)"/>${sk}</g>
<rect x="33" y="8" width="2" height="38" fill="#0a0e19"/><rect x="14" y="26" width="40" height="2" fill="#0a0e19"/>
<polygon points="15,8 25,8 15,20" fill="#fff" opacity=".07"/>
${px(`${Wx.t}C ${S.label}`, 12, 54, 0.6, "#60708f")}

${shelf(40)}${books}
${shelf(60)}
<rect x="154" y="51" width="12" height="9" fill="#946540"/><rect x="155" y="52" width="10" height="7" fill="#10183a"/><rect x="160" y="54" width="2" height="2" fill="#f4efd2"/><rect x="155" y="57" width="10" height="2" fill="#1f6f4a"/><rect class="tw" style="--t:2s;--d:0s" x="157" y="53" width="1" height="1" fill="#fff"/>
<g><animateTransform attributeName="transform" type="rotate" values="-3 175 56;3 175 56;-3 175 56" dur="5s" repeatCount="indefinite"/><rect x="173" y="51" width="1" height="5" fill="#3aa655"/><rect x="175" y="49" width="1" height="7" fill="#4cc468"/><rect x="177" y="52" width="1" height="4" fill="#3aa655"/><rect x="171" y="53" width="2" height="1" fill="#3aa655"/><rect x="178" y="54" width="2" height="1" fill="#3aa655"/></g>
<rect x="172" y="56" width="6" height="4" fill="#b8623a"/><rect x="171" y="56" width="8" height="1" fill="#c97548"/>
${sprite(TROPHY, 181, 52, { X: "#ffc83d", Y: "#fff1a8" })}<rect class="tw" style="--t:2.4s;--d:-1s" x="183" y="53" width="1" height="2" fill="#fff"/>

<circle cx="172" cy="16" r="7.2" fill="#f1e9d2" stroke="#1b2033" stroke-width="1.4"/>
<rect x="171.7" y="10" width=".6" height="1.3" fill="#1b2033"/><rect x="171.7" y="20.7" width=".6" height="1.3" fill="#1b2033"/><rect x="176.7" y="15.7" width="1.3" height=".6" fill="#1b2033"/><rect x="166" y="15.7" width="1.3" height=".6" fill="#1b2033"/>
${hand(3.6, 1, "#1b2033", (T.h % 12 + T.m / 60) * 30, 43200)}${hand(5.2, 0.8, "#1b2033", (T.m + T.s / 60) * 6, 3600)}${hand(5.6, 0.4, "#e5484d", T.s * 6, 60)}
<circle cx="172" cy="16" r=".8" fill="#e5484d"/>

<rect x="84" y="20" width="56" height="38" fill="#4ade80" opacity=".25" filter="url(#blur)"><animate attributeName="opacity" values=".18;.3;.2;.28;.18" dur="4s" repeatCount="indefinite"/></rect>
<polygon points="76,46 85,44 96,62 64,62" fill="url(#cone)"><animate attributeName="opacity" values=".85;1;.9;1;.8" dur="4s" repeatCount="indefinite"/></polygon>
<rect x="86" y="22" width="52" height="34" fill="#2a3246"/><rect x="86" y="22" width="52" height="1" fill="#46526f"/>
<rect x="88" y="24" width="48" height="27" fill="#07120c"/>
<g clip-path="url(#scr)">
  <text x="90" y="27.4" font-size="2.3" fill="#6fe39a">$ git log --oneline</text><rect x="88" y="28.2" width="48" height=".25" fill="#1d3b2a"/>
  <g clip-path="url(#logc)"><g class="scroll" style="--to:-${n2(N * LH)}px;--n:${N};--t:${n2(N * 1.8)}s">${lines}<g transform="translate(0 ${n2(N * LH)})">${lines}</g></g></g>
  <text x="90" y="50.2" font-size="2.3" fill="#7dd3a0">$</text><rect x="92.4" y="48.4" width="1.3" height="2.3" fill="#9be8b0"><animate attributeName="opacity" values="1;0" dur="1s" calcMode="discrete" repeatCount="indefinite"/></rect>
  <rect x="88" y="24" width="48" height="27" fill="url(#scan)"/>
  <rect x="88" y="18" width="48" height="6" fill="url(#band)"><animate attributeName="y" values="18;52" dur="4.6s" repeatCount="indefinite"/></rect>
</g>
<rect x="131" y="53" width="2" height="1" fill="#4ade80"><animate attributeName="opacity" values="1;.25;1" dur="2.4s" repeatCount="indefinite"/></rect>
<rect x="109" y="56" width="6" height="4" fill="#232a3c"/><rect x="102" y="60" width="20" height="2" fill="#2a3246"/>
${parts}

<rect x="72" y="0" width="1" height="3" fill="#3a4256"/><rect x="128" y="0" width="1" height="3" fill="#3a4256"/>
<rect x="57" y="3" width="86" height="13" fill="#0e1220"/><rect x="58" y="4" width="84" height="11" fill="#f3e8cf"/>
${px(CFG.name, 62, 6, 1, "#231b2e")}
<g clip-path="url(#plate)"><rect y="4" width="6" height="11" fill="#fff" opacity=".45" transform="skewX(-20)"><animate attributeName="x" values="20;190;190" keyTimes="0;.4;1" dur="7s" repeatCount="indefinite"/></rect></g>
<rect x="59" y="5" width="1" height="1" fill="#b8a77e"/><rect x="140" y="5" width="1" height="1" fill="#b8a77e"/><rect x="59" y="13" width="1" height="1" fill="#b8a77e"/><rect x="140" y="13" width="1" height="1" fill="#b8a77e"/>
<rect x="58" y="17" width="84" height="1" fill="#4ade80" filter="url(#glow)"><animate attributeName="fill" values="#4ade80;#38bdf8;#a78bfa;#f472b6;#fbbf24;#4ade80" dur="10s" repeatCount="indefinite"/></rect>
<rect x="58" y="17" width="84" height="1" fill="#4ade80"><animate attributeName="fill" values="#4ade80;#38bdf8;#a78bfa;#f472b6;#fbbf24;#4ade80" dur="10s" repeatCount="indefinite"/></rect>

<g><animateTransform attributeName="transform" type="rotate" values="-2.5 30 70;2.5 30 70;-2.5 30 70" dur="6s" repeatCount="indefinite"/>
 <rect x="29" y="60" width="2" height="10" fill="#2d7a3e"/>
 ${[62, 66].map((y) => `<rect x="22" y="${y}" width="7" height="2" fill="#3aa655"/><rect x="22" y="${y - 1}" width="2" height="1" fill="#3aa655"/><rect x="31" y="${y + 1}" width="7" height="2" fill="#2d7a3e"/><rect x="36" y="${y}" width="2" height="1" fill="#2d7a3e"/>`).join("")}
 <rect x="28" y="58" width="4" height="3" fill="#4cc468"/></g>
<rect x="24" y="70" width="12" height="10" fill="#b8623a"/><rect x="23" y="70" width="14" height="2" fill="#c97548"/><rect x="33" y="72" width="3" height="8" fill="#8f4a2a"/>

<rect x="150" y="84" width="34" height="2" fill="#000" opacity=".3"/>
<g transform="translate(3 0)">
 <g><animateTransform attributeName="transform" type="rotate" values="0 156 82;-8 156 82;0 156 82;0 156 82" keyTimes="0;.12;.24;1" dur="5s" repeatCount="indefinite"/>
  <rect x="147" y="81" width="9" height="2" fill="#e8a35c"/><rect x="145" y="79" width="3" height="2" fill="#e8a35c"/><rect x="145" y="79" width="2" height="1" fill="#b9712f"/></g>
 <g class="breathe">
  <rect x="156" y="77" width="18" height="7" fill="#e8a35c"/><rect x="155" y="79" width="1" height="5" fill="#e8a35c"/><rect x="156" y="82" width="18" height="2" fill="#d98f47"/>
  <rect x="160" y="77" width="1" height="3" fill="#c97f3b"/><rect x="164" y="77" width="1" height="4" fill="#c97f3b"/><rect x="168" y="77" width="1" height="3" fill="#c97f3b"/>
  <rect x="172" y="76" width="9" height="8" fill="#e8a35c"/><rect x="181" y="78" width="1" height="5" fill="#e8a35c"/>
  <rect x="173" y="74" width="2" height="2" fill="#e8a35c"/><rect x="179" y="74" width="2" height="2" fill="#e8a35c"/><rect x="174" y="75" width="1" height="1" fill="#f08aa0"/><rect x="179" y="75" width="1" height="1" fill="#f08aa0"/>
  <rect x="176" y="76" width="2" height="1" fill="#c97f3b"/><rect x="174" y="79" width="2" height="1" fill="#2a1b12"/><rect x="178" y="79" width="2" height="1" fill="#2a1b12"/><rect x="176" y="81" width="2" height="1" fill="#f08aa0"/>
  <rect x="172" y="83" width="6" height="1" fill="#f6c58a"/></g>
</g>
<g class="zf" style="--d:0s">${px("Z", 184, 70, 0.5, "#9db4ff")}</g><g class="zf" style="--d:-1.7s">${px("Z", 184, 70, 0.7, "#9db4ff")}</g><g class="zf" style="--d:-3.4s">${px("Z", 184, 70, 0.9, "#9db4ff")}</g>

<rect x="62" y="80" width="86" height="6" fill="#000" opacity=".25"/>
<rect x="65" y="67" width="4" height="13" fill="#5b3d26"/><rect x="68" y="67" width="1" height="13" fill="#452d1c"/><rect x="141" y="67" width="4" height="13" fill="#5b3d26"/><rect x="144" y="67" width="1" height="13" fill="#452d1c"/>
<rect x="62" y="62" width="86" height="3" fill="#7a5233"/><rect x="62" y="62" width="86" height="1" fill="#96683f"/><rect x="62" y="65" width="86" height="2" fill="#5b3d26"/>
<g><animateTransform attributeName="transform" type="translate" values="0 0;1.5 0;0 0;-1.5 0;0 0" dur="9s" repeatCount="indefinite"/>
 <rect x="106" y="64" width="12" height="10" fill="#262d42"/><rect x="106" y="64" width="12" height="1" fill="#3b4560"/><rect x="105" y="66" width="1" height="7" fill="#262d42"/><rect x="118" y="66" width="1" height="7" fill="#262d42"/>
 <rect x="102" y="74" width="20" height="3" fill="#2f3750"/><rect x="102" y="74" width="20" height="1" fill="#44506f"/>
 <rect x="111" y="77" width="2" height="2" fill="#1c2132"/><rect x="104" y="79" width="16" height="1" fill="#1c2132"/><rect x="104" y="80" width="2" height="1" fill="#1c2132"/><rect x="118" y="80" width="2" height="1" fill="#1c2132"/><rect x="111" y="80" width="2" height="1" fill="#1c2132"/></g>

<rect x="64" y="60" width="9" height="2" fill="#1f2638"/><rect x="64" y="60" width="9" height="1" fill="#2e3850"/>
<rect x="68" y="47" width="1" height="13" fill="#3a4560"/><rect x="67" y="46" width="3" height="2" fill="#4a5675"/>
<line x1="69" y1="46.5" x2="76" y2="41.5" stroke="#3a4560" stroke-width="1.2"/>
<polygon points="74,40 85,38 86,44 76,46" fill="#f0a93b"/><polygon points="76,46 86,44 86,45 76,47" fill="#ffe9b0"/>
${keys}<rect x="94" y="62" width="24" height=".6" fill="#7dffb0" filter="url(#glow)"><animate attributeName="fill" values="#7dffb0;#38bdf8;#a78bfa;#f472b6;#7dffb0" dur="8s" repeatCount="indefinite"/></rect>
<rect x="130" y="57" width="5" height="5" fill="#e9e1d3"/><rect x="130" y="57" width="5" height="1" fill="#5a3a22"/><rect x="135" y="58" width="2" height="1" fill="#e9e1d3"/><rect x="136" y="59" width="1" height="1" fill="#e9e1d3"/><rect x="135" y="60" width="2" height="1" fill="#e9e1d3"/>
${[0, 1, 2].map((i) => `<rect class="steam" style="--t:${n2(2.4 + i * 0.5)}s;--d:-${n2(i * 0.8)}s;--dx:${i % 2 ? 2 : -2}px" x="${n2(131 + i * 1.6)}" y="55" width=".8" height="2" fill="#e8f0ff"/>`).join("")}
${motes}

<rect width="200" height="100" fill="url(#vig)"/><rect width="200" height="100" fill="url(#scan2)" opacity=".35"/>`;
  return wrapSvg(200, 100, body, defs, 1000, "Pixel room: live weather in the window, latest commits on the monitor, one book per language, a sleeping cat");
}

/* ═══════════════ CARDS ═══════════════ */
function about(D) {
  const w = 840, h = 236, id = "a";
  const sub = `${CFG.title}. Working on ${D.latest} right now.`;
  const tag = "> " + CFG.tagline, tl = Math.round(tag.length * 7.8);
  const meta = [CFG.country.toUpperCase(), `${D.followers} FOLLOWERS`, `${D.repoCount} REPOSITORIES`, `★ ${D.stars} STARS`].join("   ·   ");
  const spark = (x, y, d) => `<g class="tw" style="--t:2.6s;--d:${d}s" fill="#4ade80"><rect x="${x + 3}" y="${y}" width="3" height="9"/><rect x="${x}" y="${y + 3}" width="9" height="3"/></g>`;
  const av = D.avatar
    ? `<image href="${D.avatar}" x="692" y="66" width="108" height="108" preserveAspectRatio="xMidYMid slice" style="image-rendering:pixelated" image-rendering="optimizeSpeed"/>`
    : `<rect x="692" y="66" width="108" height="108" fill="#12233a"/><g transform="translate(704 78)">${invader(USER, 10.5, "#4ade80")}</g>`;
  const defs = frameDefs(id, w) + `<linearGradient id="nm" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="420" y2="0"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#7dffb0"/><stop offset="1" stop-color="#fff"/><animateTransform attributeName="gradientTransform" type="translate" values="-420 0;520 0" dur="5s" repeatCount="indefinite"/></linearGradient>`;
  return wrapSvg(w, h, `${frame(id, w, h)}${header(id, "ABOUT", w)}
<text class="sans" x="36" y="100" font-size="40" font-weight="800" fill="url(#nm)">${esc(CFG.name)}</text>
<text class="sans" x="36" y="130" font-size="17" fill="#c9d3e3">${esc(sub)}</text>
${typing("tg", 36, 146, tl, 18, tag.length, "#4ade80", 50, 0.06)}
<g clip-path="url(#tg)"><text x="36" y="160" font-size="13" fill="#7dffb0" textLength="${tl}" lengthAdjust="spacing">${esc(tag)}</text></g>
<text x="36" y="206" font-size="11" fill="#68758c" letter-spacing="1">${esc(meta)}</text>
<g class="bob" style="--d:0s">
 <rect x="680" y="54" width="132" height="132" fill="#4ade80" opacity=".25" filter="url(#blur)"><animate attributeName="opacity" values=".12;.35;.12" dur="4s" repeatCount="indefinite"/></rect>
 <rect x="688" y="62" width="116" height="116" fill="#0b0f16" stroke="#fff" stroke-width="3"/>${av}
 <circle cx="800" cy="172" r="7" fill="#22c55e" stroke="#0c1118" stroke-width="3"/>
 <circle cx="800" cy="172" r="7" fill="#22c55e"><animate attributeName="r" values="7;16" dur="2s" repeatCount="indefinite"/><animate attributeName="opacity" values=".6;0" dur="2s" repeatCount="indefinite"/></circle>
</g>${spark(660, 50, 0)}${spark(822, 84, -1)}${spark(664, 176, -0.5)}`, defs, w, `About ${CFG.name}`);
}

function stats(D) {
  const w = 840, h = 156, id = "s";
  const next = (v) => [10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000].find((m) => m > v) ?? v * 2;
  const items = [["COMMITS", D.commits, "#4ade80", ""], ["PULL REQS", D.prs, "#a78bfa", ""], ["STARS", D.stars, "#fbbf24", ""], ["BEST STREAK", D.best, "#fb923c", "D"]];
  const cols = items.map(([label, v, col, suf], i) => {
    const x = 36 + i * 200, goal = next(v), nw = pxw(String(v), 5), fw = n2(Math.max(2, (150 * v) / goal));
    return `${odo(`o${i}`, v, x, 26, 5, "#fff", i * 0.25)}${suf ? px(suf, x + nw + 8, 40, 3, col) : ""}
${px(label, x, 78, 2, "#7d8aa3")}
<rect x="${x}" y="104" width="150" height="4" rx="2" fill="#1a2230"/>
<rect x="${x}" y="104" width="0" height="4" rx="2" fill="${col}"><animate attributeName="width" values="0;${fw};${fw}" keyTimes="0;.25;1" dur="10s" begin="${i * 0.25}s" calcMode="spline" keySplines=".2 .8 .2 1;0 0 1 1" repeatCount="indefinite"/></rect>
<text x="${x}" y="132" font-size="10" fill="#566178" letter-spacing="1">NEXT MILESTONE · ${goal}</text>
${i ? `<rect x="${x - 20}" y="24" width="1" height="108" fill="#1c2535"/>` : ""}`;
  }).join("");
  return wrapSvg(w, h, frame(id, w, h) + cols, frameDefs(id, w), w, "GitHub stats");
}

function projects(D) {
  const w = 840, cw = 386, ch = 150, id = "p", list = D.projects.slice(0, 4);
  const h = 70 + Math.ceil(list.length / 2) * (ch + 20) + 4, per = 2 * (cw + ch);
  const cards = list.map((p, i) => {
    const x = 24 + (i % 2) * (cw + 20), y = 62 + Math.floor(i / 2) * (ch + 20);
    const desc = wrap(p.desc, 36, 3).map((l, k) => `<text class="sans" x="118" y="${72 + k * 16}" font-size="12" fill="#8d9ab0">${esc(l)}</text>`).join("");
    return `<g transform="translate(${x} ${y})"><clipPath id="pc${i}"><rect width="${cw}" height="${ch}" rx="12"/></clipPath>
<rect width="${cw}" height="${ch}" rx="12" fill="#0f1621" stroke="#202b3c" stroke-width="1.5"/>
<g clip-path="url(#pc${i})"><rect width="60" height="${ch}" fill="url(#sw)" class="sweep" style="--t:${6 + i}s;--d:-${n2(i * 1.7)}s"/></g>
<rect width="${cw}" height="${ch}" rx="12" fill="none" stroke="${p.color}" stroke-width="1.5" stroke-dasharray="70 ${per - 70}" opacity=".85"><animate attributeName="stroke-dashoffset" from="0" to="-${per}" dur="${7 + i}s" repeatCount="indefinite"/></rect>
<rect x="18" y="33" width="84" height="84" rx="9" fill="${p.color}" opacity=".14"/>
<g class="bob" style="--d:-${n2(i * 0.8)}s"><g transform="translate(28 43)">${invader(p.name, 8, p.color)}</g></g>
<text class="sans" x="118" y="46" font-size="15" font-weight="700" fill="#fff">${esc(cut(p.name, 26))}</text>${desc}
<text x="118" y="132" font-size="14" font-weight="700" fill="#4ade80">★ ${p.stars}</text>
<circle cx="${cw - 22 - p.lang.length * 6.6 - 8}" cy="128" r="4" fill="${p.color}"/>
<text x="${cw - 18}" y="132" font-size="11" text-anchor="end" fill="#aab6cb">${esc(p.lang)}</text></g>`;
  }).join("");
  return wrapSvg(w, h, frame(id, w, h) + header(id, "PROJECTS", w) + cards,
    frameDefs(id, w) + `<linearGradient id="sw"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".07"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`, w, "Featured projects");
}

function activity(D) {
  const w = 840, h = 228, id = "c", cell = 12, gap = 3, x0 = 36, y0 = 68, step = cell + gap;
  const weeks = D.weeks, max = Math.max(1, ...weeks.flat().map((d) => d.c));
  const COL = ["#161e2b", "#0e4429", "#006d32", "#26a641", "#3fdc5c"];
  let cells = "", months = "", last = -1, lastX = -99;
  weeks.forEach((wk, c) => {
    const mo = new Date(wk[0].date + "T00:00:00Z").getUTCMonth(), x = x0 + c * step;
    if (mo !== last) { if (x - lastX > 40) { months += px(MON[mo], x, y0 - 14, 1, "#5b687f"); lastX = x; } last = mo; }
    wk.forEach((d) => {
      const lv = d.c ? Math.ceil((4 * d.c) / max) : 0;
      cells += `<rect class="wave" style="--d:${n2((c + d.wd) * 0.09)}s" x="${x}" y="${y0 + d.wd * step}" width="${cell}" height="${cell}" rx="2.5" fill="${COL[lv]}"/>`;
    });
  });
  const lw = weeks[weeks.length - 1], ld = lw[lw.length - 1];
  const today = `<rect class="tw" style="--t:1.6s;--d:0s" x="${x0 + (weeks.length - 1) * step - 1}" y="${y0 + ld.wd * step - 1}" width="${cell + 2}" height="${cell + 2}" rx="3.5" fill="none" stroke="#fff" stroke-width="1.5"/>`;
  const rows = [["CURRENT STREAK", D.cur, 62], ["BEST STREAK", D.best, 114], ["CONTRIBUTIONS · LAST YEAR", D.year, 166]];
  const right = rows.map(([lab, v, y], i) => `<text x="548" y="${y}" font-size="10" fill="#6f7c93" letter-spacing="1.4">${lab}</text>${px(String(v), 548, y + 10, 4, "#fff")}${i < 2 ? px("DAYS", 548 + pxw(String(v), 4) + 10, y + 24, 2, "#6f7c93") : ""}`).join("");
  const fl = D.cur > 0
    ? `<g class="flame">${sprite(FLAME, 750, 64, { X: "#ff7a1a", Y: "#ffd23f" }, 3)}</g>`
    : `${sprite(FLAME, 750, 64, { X: "#2a3446", Y: "#3a465d" }, 3)}<g class="zf" style="--d:0s">${px("Z", 778, 62, 1, "#6f7c93")}</g><g class="zf" style="--d:-2.5s">${px("Z", 778, 62, 1, "#6f7c93")}</g>`;
  const legend = `<text x="36" y="206" font-size="10" fill="#6f7c93">LESS</text>${COL.map((c, i) => `<rect x="${70 + i * 14}" y="196" width="10" height="10" rx="2" fill="${c}"/>`).join("")}<text x="146" y="206" font-size="10" fill="#6f7c93">MORE</text>`;
  return wrapSvg(w, h, frame(id, w, h) + header(id, "ACTIVITY", w) + months + cells + today + right + fl + legend, frameDefs(id, w), w, "Contribution activity");
}

function stack(D) {
  const w = 840, h = 300, id = "k", top = D.langs[0]?.pct || 1, bw = 270;
  const bars = D.langs.slice(0, 5).map((l, i) => {
    const y = 90 + i * 44, fw = n2(Math.max(6, (bw * l.pct) / top)), lv = "LV." + l.lv;
    return `<circle cx="42" cy="${y - 4}" r="4" fill="${l.color}"/><text x="54" y="${y}" font-size="13" font-weight="700" fill="#e4ebf7">${esc(cut(l.name, 14))}</text>
${px(lv, 36 + bw - pxw(lv, 2), y - 12, 2, l.color)}
<rect x="36" y="${y + 8}" width="${bw}" height="10" rx="3" fill="#182130"/>
<rect x="36" y="${y + 8}" width="0" height="10" rx="3" fill="${l.color}"><animate attributeName="width" values="0;${fw};${fw}" keyTimes="0;.25;1" dur="9s" begin="${n2(i * 0.3)}s" calcMode="spline" keySplines=".2 .8 .2 1;0 0 1 1" repeatCount="indefinite"/></rect>
<text x="${36 + bw + 14}" y="${y + 17}" font-size="11" fill="#8896ad">${Math.round(l.pct * 100)}%</text>`;
  }).join("");
  const ABBR = { TypeScript: "TS", JavaScript: "JS", "Next.js": "NX", "Node.js": "ND", PostgreSQL: "PG", LangChain: "LC", OpenAI: "AI", Docker: "DK", Python: "PY", React: "RE", Git: "GT" };
  const items = CFG.stack.slice(0, 10), pos = [];
  const slots = items.map((name, i) => {
    const x = 452 + (i % 5) * 70, y = 88 + Math.floor(i / 5) * 98, ab = ABBR[name] || name.slice(0, 2).toUpperCase(), col = `hsl(${hash(name) % 360},75%,62%)`;
    pos.push([x - 3, y - 3]);
    return `<rect x="${x}" y="${y}" width="56" height="56" rx="7" fill="#0f1622" stroke="#26334a" stroke-width="2"/><rect x="${x + 5}" y="${y + 5}" width="46" height="46" rx="4" fill="${col}" opacity=".08"/>
${px(ab, x + (56 - pxw(ab, 4)) / 2, y + 14, 4, col)}<rect class="tw" style="--t:3s;--d:-${n2(i * 0.4)}s" x="${x + 6}" y="${y + 6}" width="8" height="2" fill="#fff" opacity=".3"/>
<text x="${x + 28}" y="${y + 72}" font-size="10" text-anchor="middle" fill="#8f9cb3">${esc(cut(name, 10))}</text>`;
  }).join("");
  const cursor = `<rect x="${pos[0][0]}" y="${pos[0][1]}" width="62" height="62" rx="9" fill="none" stroke="#4ade80" stroke-width="2"><animate attributeName="x" values="${pos.map((q) => q[0]).join(";")}" dur="${items.length * 1.4}s" calcMode="discrete" repeatCount="indefinite"/><animate attributeName="y" values="${pos.map((q) => q[1]).join(";")}" dur="${items.length * 1.4}s" calcMode="discrete" repeatCount="indefinite"/></rect>`;
  return wrapSvg(w, h, frame(id, w, h) + header(id, "INVENTORY", w) + px("EXPERIENCE", 36, 60, 1, "#5b687f") + px("EQUIPPED", 452, 60, 1, "#5b687f") + `<rect x="420" y="56" width="1" height="224" fill="#1c2535"/>` + bars + slots + cursor, frameDefs(id, w), w, "Languages and tools");
}

function button(label, color) {
  const w = 220, h = 52;
  return wrapSvg(w, h, `<rect x="1.5" y="1.5" width="217" height="49" rx="10" fill="#0f1622" stroke="${color}" stroke-width="2" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="0" to="-48" dur="3s" repeatCount="indefinite"/></rect>
${px(label, 28, 15, 3, "#fff")}<g>${px(">", 180, 15, 3, color)}<animateTransform attributeName="transform" type="translate" values="0 0;6 0;0 0" dur="1.2s" repeatCount="indefinite"/></g>`, "", w, label);
}

/* ═══════════════ MAIN ═══════════════ */
async function main() {
  await mkdir("dist", { recursive: true });
  const D = await data();
  const files = { hero: hero(D), about: about(D), stats: stats(D), projects: projects(D), activity: activity(D), stack: stack(D) };
  for (const b of CFG.buttons) files[b.file] = button(b.label, b.color);
  await Promise.all(Object.entries(files).map(([k, v]) => writeFile(`dist/${k}.svg`, v)));
  console.log("✔ dist/*.svg refreshed:", Object.keys(files).join(", "));
}
main().catch((e) => { console.error(e); process.exit(1); });

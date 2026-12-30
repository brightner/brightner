import fs from 'node:fs';
import path from 'node:path';

const USERNAME = process.env.GITHUB_USERNAME || 'brightner';
const TOKEN = process.env.GITHUB_TOKEN || '';

async function ghJson(url) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'brightner-profile-generator',
  };
  if (TOKEN) headers.Authorization = `Bearer ${TOKEN}`;
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`GitHub API ${res.status} for ${url}`);
  return res.json();
}

function esc(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function truncate(str, max) {
  const chars = Array.from(String(str));
  return chars.length <= max ? str : `${chars.slice(0, max - 1).join('').trimEnd()}…`;
}

async function fetchLiveData() {
  const [supaRes, langRes] = await Promise.all([
    ghJson(`https://api.github.com/search/issues?q=type:pr+author:${USERNAME}+repo:supabase/supabase&sort=created&order=desc&per_page=5`),
    ghJson(`https://api.github.com/search/issues?q=type:pr+author:${USERNAME}+repo:langfuse/langfuse&sort=created&order=desc&per_page=5`),
  ]);

  const supaTotal = supaRes.total_count ?? 0;
  const langTotal = langRes.total_count ?? 0;

  const combined = [
    ...(supaRes.items || []).map((i) => ({
      repo: 'supabase/supabase',
      shortRepo: 'supabase',
      number: i.number,
      title: i.title,
      url: i.html_url,
      state: i.pull_request?.merged_at ? 'MERGED' : i.state.toUpperCase(),
      createdAt: i.created_at,
    })),
    ...(langRes.items || []).map((i) => ({
      repo: 'langfuse/langfuse',
      shortRepo: 'langfuse',
      number: i.number,
      title: i.title,
      url: i.html_url,
      state: i.pull_request?.merged_at ? 'MERGED' : i.state.toUpperCase(),
      createdAt: i.created_at,
    })),
  ]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 6);

  const now = new Date();
  const stamp = now.toISOString().slice(0, 16).replace('T', ' ') + ' UTC';

  return {
    supaTotal,
    langTotal,
    totalPrs: supaTotal + langTotal,
    latest: combined,
    stamp,
  };
}

function buildHeroSvg(data, mode) {
  const dark = mode === 'dark';
  const bg = dark ? '#09090b' : '#fafaf9';
  const surface = dark ? '#111114' : '#ffffff';
  const surface2 = dark ? '#18181c' : '#f4f4f5';
  const border = dark ? '#27272a' : '#e4e4e7';
  const text = dark ? '#fafafa' : '#09090b';
  const muted = dark ? '#a1a1aa' : '#52525b';
  const subtle = dark ? '#71717a' : '#71717a';
  const accent = '#10b981';
  const accentSoft = dark ? 'rgba(16,185,129,0.12)' : 'rgba(16,185,129,0.10)';
  const blue = dark ? '#38bdf8' : '#0284c7';
  const gridColor = dark ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.04)';

  const latestItem = data.latest[0] || {
    shortRepo: 'supabase',
    number: 56131,
    title: 'fix(studio): use decimal byte units in usage chart labels',
  };
  const latestLine = `${latestItem.shortRepo} #${latestItem.number}  ${truncate(latestItem.title, 68)}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="316" viewBox="0 0 840 316" fill="none" role="img" aria-label="Brightner Ferreira — Kommander engineering profile telemetry">
  <defs>
    <pattern id="grid-${mode}" width="28" height="28" patternUnits="userSpaceOnUse">
      <path d="M 28 0 L 0 0 0 28" fill="none" stroke="${gridColor}" stroke-width="1"/>
    </pattern>
    <linearGradient id="glow-${mode}" x1="0" y1="0" x2="840" y2="316" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${accent}" stop-opacity="${dark ? '0.12' : '0.07'}"/>
      <stop offset="50%" stop-color="${blue}" stop-opacity="${dark ? '0.05' : '0.03'}"/>
      <stop offset="100%" stop-color="${bg}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="pipe-${mode}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.2"/>
      <stop offset="50%" stop-color="${accent}" stop-opacity="1"/>
      <stop offset="100%" stop-color="${blue}" stop-opacity="0.2"/>
    </linearGradient>
    <clipPath id="clip-${mode}">
      <rect x="0.5" y="0.5" width="839" height="315" rx="16"/>
    </clipPath>
    <clipPath id="bar-clip-${mode}">
      <rect x="48" y="230" width="412" height="5" rx="2.5"/>
    </clipPath>
  </defs>

  <style>
    .sans { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Helvetica, Arial, sans-serif; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
    @keyframes pulse {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.35; transform: scale(0.88); }
    }
    @keyframes blink {
      0%, 49% { opacity: 1; }
      50%, 100% { opacity: 0; }
    }
    @keyframes sweep {
      0% { transform: translateX(-180px); opacity: 0; }
      15% { opacity: 1; }
      85% { opacity: 1; }
      100% { transform: translateX(300px); opacity: 0; }
    }
    .dot-pulse { animation: pulse 2.4s ease-in-out infinite; transform-origin: 642px 25px; }
    .cursor { animation: blink 1.1s step-end infinite; }
    .signal { animation: sweep 3.6s cubic-bezier(0.22, 1, 0.36, 1) infinite; }
  </style>

  <g clip-path="url(#clip-${mode})">
    <rect width="840" height="316" fill="${bg}"/>
    <rect width="840" height="316" fill="url(#grid-${mode})"/>
    <rect width="840" height="316" fill="url(#glow-${mode})"/>

    <!-- Top Chrome Bar -->
    <rect x="0" y="0" width="840" height="48" fill="${surface}"/>
    <line x1="0" y1="48" x2="840" y2="48" stroke="${border}" stroke-width="1"/>

    <circle cx="24" cy="24" r="5" fill="${dark ? '#27272a' : '#d4d4d8'}"/>
    <circle cx="42" cy="24" r="5" fill="${dark ? '#27272a' : '#d4d4d8'}"/>
    <circle cx="60" cy="24" r="5" fill="${dark ? '#27272a' : '#d4d4d8'}"/>

    <text x="84" y="29" class="mono" font-size="12" fill="${muted}">brightner@kommander  ~/studio</text>

    <!-- Live Status Pill -->
    <rect x="628" y="13" width="190" height="24" rx="12" fill="${accentSoft}" stroke="${accent}" stroke-opacity="0.35" stroke-width="1"/>
    <circle cx="642" cy="25" r="3.5" fill="${accent}" class="dot-pulse"/>
    <text x="654" y="29" class="mono" font-size="11" font-weight="600" fill="${accent}">BRAZIL · REMOTE GLOBAL</text>

    <!-- Left Identity Block -->
    <text x="34" y="96" class="sans" font-size="34" font-weight="700" letter-spacing="-0.8" fill="${text}">Brightner Ferreira</text>
    <text x="34" y="122" class="mono" font-size="13" fill="${accent}">a.k.a. Kommander</text>
    <rect x="166" y="110" width="7" height="14" rx="1" fill="${accent}" class="cursor"/>

    <text x="34" y="156" class="sans" font-size="14.5" fill="${muted}">Systems builder, founder and product engineer.</text>
    <text x="34" y="178" class="sans" font-size="14.5" fill="${muted}">Deterministic video engines, agent pipelines and sharp UI.</text>

    <!-- Animated Render Signal Bar -->
    <rect x="34" y="202" width="440" height="44" rx="10" fill="${surface}" stroke="${border}" stroke-width="1"/>
    <text x="48" y="220" class="mono" font-size="10.5" fill="${subtle}">RENDER ENGINE SIGNAL</text>
    <text x="460" y="220" text-anchor="end" class="mono" font-size="10.5" fill="${accent}">FRAME-ACCURATE · HEVC</text>
    <rect x="48" y="230" width="412" height="5" rx="2.5" fill="${surface2}"/>
    <g clip-path="url(#bar-clip-${mode})">
      <rect x="48" y="230" width="248" height="5" rx="2.5" fill="${accent}" fill-opacity="0.35"/>
      <rect x="48" y="230" width="150" height="5" rx="2.5" fill="url(#pipe-${mode})" class="signal"/>
    </g>

    <!-- Right Live Telemetry Panel -->
    <rect x="502" y="68" width="306" height="178" rx="12" fill="${surface}" stroke="${border}" stroke-width="1"/>
    <text x="520" y="92" class="mono" font-size="10.5" font-weight="600" letter-spacing="0.8" fill="${subtle}">LIVE OSS TELEMETRY · AUTO-SYNC</text>

    <!-- Metric 1 -->
    <rect x="520" y="106" width="84" height="62" rx="8" fill="${surface2}" stroke="${border}" stroke-width="1"/>
    <text x="532" y="136" class="mono" font-size="24" font-weight="700" fill="${text}">${esc(data.totalPrs)}</text>
    <text x="532" y="155" class="mono" font-size="10" fill="${muted}">OPEN PRS</text>

    <!-- Metric 2 -->
    <rect x="613" y="106" width="84" height="62" rx="8" fill="${surface2}" stroke="${border}" stroke-width="1"/>
    <text x="625" y="136" class="mono" font-size="24" font-weight="700" fill="${accent}">${esc(data.supaTotal)}</text>
    <text x="625" y="155" class="mono" font-size="10" fill="${muted}">SUPABASE</text>

    <!-- Metric 3 -->
    <rect x="706" y="106" width="84" height="62" rx="8" fill="${surface2}" stroke="${border}" stroke-width="1"/>
    <text x="718" y="136" class="mono" font-size="24" font-weight="700" fill="${blue}">${esc(data.langTotal)}</text>
    <text x="718" y="155" class="mono" font-size="10" fill="${muted}">LANGFUSE</text>

    <!-- Stack Tags inside telemetry -->
    <text x="520" y="194" class="mono" font-size="11" fill="${muted}">TS · Next.js · Python · SQLite</text>
    <text x="520" y="213" class="mono" font-size="11" fill="${muted}">Chromium · WebGL · FFmpeg · Agents</text>
    <text x="520" y="234" class="mono" font-size="10" fill="${subtle}">synced ${esc(data.stamp)}</text>

    <!-- Bottom Live Activity Ticker -->
    <rect x="34" y="264" width="774" height="32" rx="8" fill="${surface}" stroke="${border}" stroke-width="1"/>
    <text x="48" y="284" class="mono" font-size="11" font-weight="600" fill="${accent}">LATEST PR</text>
    <text x="128" y="284" class="mono" font-size="11.5" fill="${text}">${esc(latestLine)}</text>
  </g>

  <rect x="0.5" y="0.5" width="839" height="315" rx="16" stroke="${border}" stroke-width="1"/>
</svg>
`;
}

function buildBentoSvg(data, mode) {
  const dark = mode === 'dark';
  const bg = dark ? '#09090b' : '#fafaf9';
  const card = dark ? '#111114' : '#ffffff';
  const chip = dark ? '#18181c' : '#f4f4f5';
  const border = dark ? '#27272a' : '#e4e4e7';
  const text = dark ? '#fafafa' : '#09090b';
  const muted = dark ? '#a1a1aa' : '#52525b';
  const subtle = dark ? '#71717a' : '#71717a';
  const accent = '#10b981';
  const blue = dark ? '#38bdf8' : '#0284c7';
  const amber = dark ? '#fbbf24' : '#d97706';
  const violet = dark ? '#a78bfa' : '#7c3aed';

  const cards = [
    {
      x: 0, y: 0, w: 410, h: 146,
      tag: 'FOUNDER · PRIVATE', color: accent,
      title: 'Cutbeacon Studio',
      line1: 'Agent-native video production platform.',
      line2: 'Turns style briefs and scripts into finished films.',
      foot: 'Orchestration · QA gates · YouTube telemetry',
    },
    {
      x: 430, y: 0, w: 410, h: 146,
      tag: 'RENDER PIPELINE', color: blue,
      title: 'Deterministic HTML/WebGL Engine',
      line1: 'Headless Chromium + hardware HEVC via FFmpeg.',
      line2: 'Frame-accurate motion graphics at local GPU speed.',
      foot: 'Playwright · WebGL · Zero-drift timeline',
    },
    {
      x: 0, y: 164, w: 410, h: 146,
      tag: 'LOCAL-FIRST DATA', color: amber,
      title: 'Media Search & Analytics',
      line1: 'SQLite FTS5 indexing across clips and scenes.',
      line2: 'Resilient checkpointed queues + outlier tracking.',
      foot: 'SQLite FTS5 · Python · Automated sync',
    },
    {
      x: 430, y: 164, w: 410, h: 146,
      tag: `OPEN SOURCE · ${data.totalPrs} LIVE PRS`, color: violet,
      title: 'Supabase & Langfuse Craft',
      line1: 'Surgical, test-backed fixes for real user friction.',
      line2: 'Charts, tables, keyboard/IME, mobile and a11y.',
      foot: `${data.supaTotal} supabase/supabase  ·  ${data.langTotal} langfuse/langfuse`,
    },
  ];

  const cardMarkup = cards
    .map(
      (c) => `
    <g transform="translate(${c.x}, ${c.y})">
      <rect x="0.5" y="0.5" width="${c.w - 1}" height="${c.h - 1}" rx="14" fill="${card}" stroke="${border}" stroke-width="1"/>
      <rect x="20" y="18" width="8" height="8" rx="4" fill="${c.color}"/>
      <text x="36" y="26" class="mono" font-size="10.5" font-weight="600" letter-spacing="0.6" fill="${c.color}">${esc(c.tag)}</text>
      <text x="20" y="56" class="sans" font-size="19" font-weight="700" letter-spacing="-0.3" fill="${text}">${esc(c.title)}</text>
      <text x="20" y="81" class="sans" font-size="13.5" fill="${muted}">${esc(c.line1)}</text>
      <text x="20" y="101" class="sans" font-size="13.5" fill="${muted}">${esc(c.line2)}</text>
      <rect x="20" y="114" width="${c.w - 40}" height="20" rx="5" fill="${chip}"/>
      <text x="28" y="128" class="mono" font-size="10.5" fill="${subtle}">${esc(c.foot)}</text>
    </g>`
    )
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="310" viewBox="0 0 840 310" fill="none" role="img" aria-label="Systems and projects built by Brightner Ferreira">
  <style>
    .sans { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Helvetica, Arial, sans-serif; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
  </style>
  <rect width="840" height="310" fill="${bg}" fill-opacity="0"/>
  ${cardMarkup}
</svg>
`;
}

function buildReadme(data) {
  const prRows = data.latest
    .map(
      (pr) =>
        `| \`${pr.shortRepo}\` | [#${pr.number}](${pr.url}) ${pr.title.replace(/\|/g, '\\|')} | \`${pr.state}\` |`
    )
    .join('\n');

  return `<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/hero-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/hero-light.svg" />
    <img alt="Brightner Ferreira — Kommander" src="./assets/hero-dark.svg" width="840" />
  </picture>
</div>

<br />

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/bento-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/bento-light.svg" />
    <img alt="Systems built by Brightner Ferreira" src="./assets/bento-dark.svg" width="840" />
  </picture>
</div>

<br />

### Recent Open-Source Activity

<!-- LIVE_PRS:START -->
| Repo | Pull Request | Status |
| :--- | :--- | :---: |
${prRows}
<!-- LIVE_PRS:END -->

<p align="center">
  <a href="https://github.com/supabase/supabase/pulls?q=is%3Apr+author%3Abrightner">All Supabase PRs (${data.supaTotal})</a>
  &nbsp;·&nbsp;
  <a href="https://github.com/langfuse/langfuse/pulls?q=is%3Apr+author%3Abrightner">All Langfuse PRs (${data.langTotal})</a>
  &nbsp;·&nbsp;
  <sub>Auto-updated every 6h via GitHub Actions</sub>
</p>
`;
}

async function main() {
  const data = await fetchLiveData();
  const root = process.cwd();
  const assetsDir = path.join(root, 'assets');
  fs.mkdirSync(assetsDir, { recursive: true });

  fs.writeFileSync(path.join(assetsDir, 'hero-dark.svg'), buildHeroSvg(data, 'dark'));
  fs.writeFileSync(path.join(assetsDir, 'hero-light.svg'), buildHeroSvg(data, 'light'));
  fs.writeFileSync(path.join(assetsDir, 'bento-dark.svg'), buildBentoSvg(data, 'dark'));
  fs.writeFileSync(path.join(assetsDir, 'bento-light.svg'), buildBentoSvg(data, 'light'));
  fs.writeFileSync(path.join(root, 'README.md'), buildReadme(data));

  console.log(JSON.stringify({ ok: true, supaTotal: data.supaTotal, langTotal: data.langTotal, stamp: data.stamp }));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

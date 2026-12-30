import { readFile, writeFile } from 'node:fs/promises';

const readme = new URL('../README.md', import.meta.url);
const start = '<!-- LIVE_PRS:START -->';
const end = '<!-- LIVE_PRS:END -->';
const projects = new Map([
  ['supabase/supabase', 'Supabase'],
  ['langfuse/langfuse', 'Langfuse'],
]);
const limit = 5;

function formatPullRequest(item) {
  const repo = item.repository_url?.replace('https://api.github.com/repos/', '');
  const project = projects.get(repo);
  const url = `https://github.com/${repo}/pull/${item.number}`;
  if (!project || item.user?.login !== 'brightner' || !item.pull_request ||
      !Number.isSafeInteger(item.number) || item.number < 1 || item.html_url !== url ||
      typeof item.title !== 'string' || !item.title.trim()) {
    throw new Error('Unexpected pull request data from GitHub.');
  }

  // Inside the link, URLs and @mentions in the title cannot become extra links.
  const title = item.title.trim().replace(/\s+/g, ' ')
    .replace(/^(?:fix|feat|docs|test|refactor|chore)(?:\([^)]+\))?!?: (?=\S)/, '')
    .replace(/^[a-z]/, letter => letter.toUpperCase())
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replace(/[\\`*_\[\]~|!$]/g, '\\$&');
  return `- ${project} · [${title} (#${item.number})](${url})`;
}

async function recentPullRequests() {
  const query = ['is:pr', 'is:public', 'author:brightner'];
  for (const repo of projects.keys()) query.push(`repo:${repo}`);
  const params = new URLSearchParams({
    q: query.join(' '), sort: 'created', order: 'desc', per_page: String(limit),
  });
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'brightner-profile' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

  const response = await fetch(`https://api.github.com/search/issues?${params}`, {
    headers, signal: AbortSignal.timeout(15000), redirect: 'error',
  });
  if (!response.ok) throw new Error(`GitHub search failed (HTTP ${response.status}).`);
  const { items, incomplete_results } = await response.json();
  if (incomplete_results !== false || !Array.isArray(items) || items.length !== limit ||
      new Set(items.map(item => item.html_url)).size !== limit) {
    throw new Error('Incomplete GitHub search. Keeping the previous list.');
  }
  return items.map(formatPullRequest);
}

const entries = await recentPullRequests();
const original = await readFile(readme, 'utf8');
const from = original.indexOf(start);
const to = original.indexOf(end);
if (from < 0 || to < from + start.length ||
    from !== original.lastIndexOf(start) || to !== original.lastIndexOf(end)) {
  throw new Error('Expected one ordered pair of LIVE_PRS markers in README.md.');
}

const newline = original.includes('\r\n') ? '\r\n' : '\n';
const updated = [original.slice(0, from + start.length), ...entries, original.slice(to)].join(newline);
if (updated !== original) await writeFile(readme, updated);

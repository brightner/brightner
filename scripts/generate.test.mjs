import assert from 'node:assert/strict';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';

test('refresh only the five public pull requests in a copy of the profile', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'profile-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, 'README.md');
  const generator = join(dir, 'scripts', 'generate.mjs');
  await mkdir(join(dir, 'scripts'));
  await copyFile(new URL('./generate.mjs', import.meta.url), generator);
  const profile = await readFile(new URL('../README.md', import.meta.url), 'utf8');
  const [before, rest] = profile.split('<!-- LIVE_PRS:START -->');
  const [list, after] = rest.split('<!-- LIVE_PRS:END -->');
  assert.equal(list.trim().split('\n').length, 5);
  await writeFile(file, profile);

  const items = Array.from({ length: 5 }, (_, i) => ({
    user: { login: 'brightner' }, pull_request: {}, number: i + 1,
    repository_url: 'https://api.github.com/repos/langfuse/langfuse',
    html_url: `https://github.com/langfuse/langfuse/pull/${i + 1}`,
    title: 'fix(web): handle [text] and <tags>',
  }));
  const response = { items, incomplete_results: false };
  t.mock.method(globalThis, 'fetch', async url => {
    const params = new URL(url).searchParams;
    assert.match(params.get('q'), /is:pr is:public author:brightner/);
    assert.equal(params.get('sort'), 'created');
    assert.equal(params.get('order'), 'desc');
    return Response.json(response);
  });

  let run = 0;
  const refresh = () => import(`${pathToFileURL(generator)}?run=${++run}`);
  await refresh();
  const entries = items.map(item =>
    `- Langfuse · [Handle \\[text\\] and &lt;tags&gt; (#${item.number})](${item.html_url})`);
  const expected = [before + '<!-- LIVE_PRS:START -->', ...entries, '<!-- LIVE_PRS:END -->' + after].join('\n');
  assert.equal(await readFile(file, 'utf8'), expected);
  await refresh();
  assert.equal(await readFile(file, 'utf8'), expected);

  response.incomplete_results = true;
  await assert.rejects(refresh, /Incomplete GitHub search/);
  response.incomplete_results = false;
  items[0].repository_url = 'https://api.github.com/repos/brightner/brightner';
  items[0].html_url = 'https://github.com/brightner/brightner/pull/1';
  await assert.rejects(refresh, /Unexpected pull request/);
  assert.equal(await readFile(file, 'utf8'), expected);
});

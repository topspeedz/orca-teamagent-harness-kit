// Self-test for node-git.mjs — real temp git repos. `node .claude/scripts/node-git.check.mjs`
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import {
  abandonIntegration, changedPaths, dirtyTracked, commitRecords, currentBranch, existsIn, mergeNode, nodeBranch, outsideScope,
  prepareWorktree, showFile, startIntegration, tip,
} from './node-git.mjs';

const PHASE = 'phase-a';
const INT = `phase/${PHASE}`;
const NODE = nodeBranch(PHASE, 'T01');
let passed = 0;
const repos = [];

function mk() {
  const repo = mkdtempSync(join(tmpdir(), 'node-git-'));
  repos.push(repo);
  const git = (args, cwd) => {
    const r = spawnSync('git', args, { cwd: cwd ?? repo, encoding: 'utf8' });
    return { status: r.status, stdout: r.stdout, stderr: r.stderr };
  };
  const put = (p, body) => { mkdirSync(dirname(join(repo, p)), { recursive: true }); writeFileSync(join(repo, p), body); };
  const commit = (p, body, msg = 'c') => { put(p, body); git(['add', '--', p]); git(['commit', '-q', '-m', msg]); };
  git(['init', '-q', '-b', 'main']);
  for (const [k, v] of [['user.email', 't@example.com'], ['user.name', 't'], ['core.autocrlf', 'false'], ['commit.gpgsign', 'false']]) git(['config', k, v]);
  commit('README.md', 'a\nb\nc\n', 'init');
  return { git, put, commit };
}
const head = (git) => git(['rev-parse', 'HEAD']).stdout.trim();

try {
  { // 2-1
    const { git } = mk();
    const base = head(git);
    assert.deepEqual(startIntegration(git, PHASE), { branch: INT, base: 'main', baseCommit: base });
    assert.equal(currentBranch(git), INT);
    passed++;
  }
  { // 2-2
    const { git, put } = mk();
    put('README.md', 'changed\n');
    assert.throws(() => startIntegration(git, PHASE), /커밋되지 않은 변경/);
    assert.equal(currentBranch(git), 'main');
    passed++;
  }
  { // 2-3
    const { git } = mk();
    git(['checkout', '-q', '--detach']);
    assert.throws(() => startIntegration(git, PHASE), /브랜치가 없는 체크아웃/);
    passed++;
  }
  { // 2-4, 2-5, 2-6
    const { git, put, commit } = mk();
    startIntegration(git, PHASE);
    git(['checkout', '-q', '-b', NODE]);
    commit('src/a.mjs', 'x\n');
    commit('문서/새 파일.md', 'y\n');
    assert.deepEqual(changedPaths(git, INT, NODE), ['src/a.mjs', '문서/새 파일.md']);
    passed++;
    commit('r.md', 'committed\n');
    assert.deepEqual(
      outsideScope(['src/a.mjs', `docs/history/${PHASE}/reports/r.md`, 'lib/x.mjs'], ['src/'], PHASE),
      ['lib/x.mjs'],
    );
    passed++;
    put('r.md', 'working copy\n');
    assert.equal(showFile(git, NODE, 'r.md'), 'committed\n');
    assert.equal(existsIn(git, NODE, 'r.md'), true);
    assert.equal(existsIn(git, NODE, 'none.md'), false);
    assert.throws(() => showFile(git, NODE, 'none.md'));
    passed++;
  }
  { // 2-7
    const { git, commit } = mk();
    startIntegration(git, PHASE);
    git(['checkout', '-q', '-b', NODE]);
    commit('n.txt', 'n\n');
    git(['checkout', '-q', INT]);
    commit('i.txt', 'i\n');
    const r = mergeNode(git, NODE, 'merge T01');
    assert.equal(r.ok, true);
    assert.equal(r.commit, head(git));
    assert.equal(git(['log', '-1', '--format=%s']).stdout.trim(), 'merge T01');
    assert.equal(git(['log', '-1', '--format=%P']).stdout.trim().split(' ').length, 2);
    passed++;
  }
  { // 2-8
    const { git, commit } = mk();
    startIntegration(git, PHASE);
    git(['checkout', '-q', '-b', NODE]);
    commit('README.md', 'a\nnode\nc\n');
    git(['checkout', '-q', INT]);
    commit('README.md', 'a\nint\nc\n');
    const before = head(git);
    assert.deepEqual(mergeNode(git, NODE, 'm'), { ok: false, conflicts: ['README.md'] });
    assert.equal(git(['status', '--porcelain']).stdout, '');
    assert.equal(head(git), before);
    passed++;
  }
  { // 2-9
    const { git, put } = mk();
    const p = 'docs/history/x/brief.md';
    assert.deepEqual(commitRecords(git, [p], 'm'), { committed: false });
    put(p, 'b\n');
    put('other.txt', 'o\n');
    const r = commitRecords(git, [p], 'm');
    assert.equal(r.committed, true);
    assert.equal(r.commit, head(git));
    assert.equal(git(['status', '--porcelain']).stdout.trim(), '?? other.txt');
    assert.equal(tip(git, 'nope'), null);
    passed++;
  }
  { // 2-10
    const present = new Set([join('root', '.env')]);
    const mkIo = (status) => {
      const copies = [];
      return { copies, exists: (p) => present.has(p), copy: (a, b) => copies.push([a, b]), shell: () => ({ status }) };
    };
    const io = mkIo(0);
    assert.deepEqual(
      prepareWorktree('root', 'wt', { install: '', copy: ['.env', 'none'] }, io),
      { copied: ['.env'], missing: ['none'], install: 'skipped' },
    );
    assert.deepEqual(io.copies, [[join('root', '.env'), join('wt', '.env')]]);
    assert.equal(prepareWorktree('root', 'wt', { install: 'i', copy: [] }, mkIo(0)).install, 'ok');
    assert.equal(prepareWorktree('root', 'wt', { install: 'i', copy: [] }, mkIo(1)).install, 'failed');
    passed++;
  }
  { // git failures must throw, not look like a pass
    const { git, put, commit } = mk();
    const notRepo = mkdtempSync(join(tmpdir(), 'node-git-'));
    repos.push(notRepo);
    const bare = (args) => { const r = spawnSync('git', args, { cwd: notRepo, encoding: 'utf8' }); return { status: r.status, stdout: r.stdout, stderr: r.stderr }; };
    assert.throws(() => dirtyTracked(bare));
    passed++;
    commit('old.txt', 'o');
    git(['mv', 'old.txt', 'new.txt']);
    assert.deepEqual(dirtyTracked(git), ['new.txt']);
    passed++;
    git(['reset', '-q', '--hard']);
    assert.throws(() => changedPaths(git, 'nope', 'main'));
    passed++;
    put('rec.md', 'r');
    writeFileSync(join(git(['rev-parse', '--absolute-git-dir']).stdout.trim(), 'index.lock'), '');
    assert.throws(() => commitRecords(git, ['rec.md'], 'm'));
    rmSync(join(git(['rev-parse', '--absolute-git-dir']).stdout.trim(), 'index.lock'));
    passed++;
    rmSync(join(git(['rev-parse', '--absolute-git-dir']).stdout.trim(), 'index.lock'), { force: true });
    put('real.md', 'x');
    const mixed = commitRecords(git, ['absent.md', 'real.md'], 'm');
    assert.equal(mixed.committed, true);
    assert.equal(existsIn(git, 'HEAD', 'real.md'), true);
    passed++;
    assert.throws(() => mergeNode(git, 'nope', 'm'));
    assert.equal(git(['status', '--porcelain']).stdout.trim(), '?? rec.md');
    passed++;
  }
  { // abandonIntegration undoes only a branch this call created
    const { git } = mk();
    const started = startIntegration(git, PHASE);
    assert.equal(currentBranch(git), INT);
    abandonIntegration(git, started);
    assert.equal(currentBranch(git), 'main');
    assert.equal(tip(git, INT), null);
    passed++;
    abandonIntegration(git, { branch: 'main' });
    assert.equal(currentBranch(git), 'main');
    passed++;
  }
} finally {
  for (const r of repos) rmSync(r, { recursive: true, force: true });
}
console.log(`node-git: ${passed} passed`);

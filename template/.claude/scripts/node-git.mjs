// Git helpers for worktree nodes. `git(args, cwd?)` returns { status, stdout, stderr }; injected so this file stays pure.
import { join } from 'node:path';

export const integrationBranch = (phase) => `phase/${phase}`;
export const nodeBranch = (phase, id, attempt = 1) => `node/${phase}/${id}${attempt > 1 ? `-r${attempt}` : ''}`;
export const recordsDir = (phase) => `docs/history/${phase}`;

const lines = (out) => out.split('\0').filter(Boolean);

export function currentBranch(git) {
  const r = git(['symbolic-ref', '--short', '-q', 'HEAD']);
  return r.status === 0 ? r.stdout.trim() : null;
}

function statusPaths(git, extra) {
  const r = git(['status', '--porcelain', '-z', ...extra]);
  if (r.status !== 0) throw new Error(`git status 실패: ${r.stderr.trim()}`);
  const entries = lines(r.stdout);
  const out = [];
  for (let i = 0; i < entries.length; i++) {
    out.push(entries[i].slice(3));
    if (/[RC]/.test(entries[i].slice(0, 2))) i++; // rename/copy is followed by a bare origin path
  }
  return out;
}

export const dirtyTracked = (git) => statusPaths(git, ['--untracked-files=no']);

export function tip(git, ref) {
  const r = git(['rev-parse', '--verify', '-q', ref]);
  return r.status === 0 ? r.stdout.trim() : null;
}

export function startIntegration(git, phase) {
  const branch = integrationBranch(phase);
  const base = currentBranch(git);
  if (base === null) throw new Error('브랜치가 없는 체크아웃에서는 통합 브랜치를 만들 수 없다');
  const dirty = dirtyTracked(git);
  if (dirty.length) throw new Error(`커밋되지 않은 변경이 있다: ${dirty.join(', ')}`);
  if (base === branch) return { branch };
  const baseCommit = tip(git, 'HEAD');
  const r = git(['switch', '-c', branch]);
  if (r.status !== 0) throw new Error(`통합 브랜치를 만들지 못했다: ${r.stderr.trim()}`);
  return { branch, base, baseCommit };
}

// Undo what startIntegration did in this call; a branch that already existed (no base) is left alone.
export function abandonIntegration(git, started) {
  if (!started.base) return;
  const r = git(['switch', started.base]);
  if (r.status !== 0) throw new Error(`${started.base}로 돌아가지 못했다: ${r.stderr.trim()}`);
  const d = git(['branch', '-D', started.branch]);
  if (d.status !== 0) throw new Error(`${started.branch}를 지우지 못했다: ${d.stderr.trim()}`);
}

export function commitRecords(git, paths, message) {
  const changed = statusPaths(git, ['--untracked-files=all', '--', ...paths]);
  if (!changed.length) return { committed: false };
  const add = git(['add', '--', ...changed]);
  if (add.status !== 0) throw new Error(`git add 실패: ${add.stderr.trim()}`);
  const r = git(['commit', '-m', message, '--', ...changed]);
  if (r.status !== 0) throw new Error(`기록을 커밋하지 못했다: ${r.stderr.trim()}`);
  return { committed: true, commit: tip(git, 'HEAD') };
}

export function changedPaths(git, base, branch) {
  const r = git(['diff', '-z', '--name-only', `${base}...${branch}`]);
  if (r.status !== 0) throw new Error(`git diff 실패: ${r.stderr.trim()}`);
  return lines(r.stdout).sort();
}

export function outsideScope(paths, edits, phase) {
  const allowed = [...edits, `${recordsDir(phase)}/`];
  return paths.filter((p) => !allowed.some((a) => p.startsWith(a)));
}

export function showFile(git, ref, path) {
  const r = git(['show', `${ref}:${path}`]);
  if (r.status !== 0) throw new Error(`${ref}에 ${path}가 없다`);
  return r.stdout;
}

export const existsIn = (git, ref, path) => git(['cat-file', '-e', `${ref}:${path}`]).status === 0;

export function mergeNode(git, branch, message) {
  const r = git(['merge', '--no-ff', '-m', message, branch]);
  if (r.status === 0) return { ok: true, commit: tip(git, 'HEAD') };
  const conflicts = lines(git(['diff', '-z', '--name-only', '--diff-filter=U']).stdout);
  git(['merge', '--abort']);
  if (!conflicts.length) throw new Error(`병합 실패: ${r.stderr.trim() || r.stdout.trim()}`);
  return { ok: false, conflicts };
}

export function prepareWorktree(root, worktree, config, io) {
  const copied = [];
  const missing = [];
  for (const p of config.copy) {
    if (io.exists(join(root, p))) { io.copy(join(root, p), join(worktree, p)); copied.push(p); } else missing.push(p);
  }
  let install = 'skipped';
  if (config.install) install = io.shell(config.install, worktree).status === 0 ? 'ok' : 'failed';
  return { copied, missing, install };
}

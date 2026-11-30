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

export function dirtyTracked(git) {
  const r = git(['status', '--porcelain', '-z', '--untracked-files=no']);
  // Entries are "XY path"; a rename is followed by a bare origin path entry.
  return lines(r.stdout).map((e) => e.slice(3));
}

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

export function commitRecords(git, paths, message) {
  git(['add', '--', ...paths]); // a missing path fails here; the staged check below then finds nothing
  if (git(['diff', '--cached', '--quiet', '--', ...paths]).status === 0) return { committed: false };
  const r = git(['commit', '-m', message, '--', ...paths]);
  if (r.status !== 0) throw new Error(`기록을 커밋하지 못했다: ${r.stderr.trim()}`);
  return { committed: true, commit: tip(git, 'HEAD') };
}

export function changedPaths(git, base, branch) {
  return lines(git(['diff', '-z', '--name-only', `${base}...${branch}`]).stdout).sort();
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

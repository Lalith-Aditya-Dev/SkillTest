import { lstat, readdir, realpath } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";
import { SecurityViolationError } from "../errors/index.js";

export function resolveInside(root: string, candidate: string): string {
  if (candidate.includes("\0")) throw new SecurityViolationError("Path contains a NUL byte");
  const absoluteRoot = resolve(root);
  const target = resolve(absoluteRoot, candidate);
  const rel = relative(absoluteRoot, target);
  if (rel === ".." || rel.startsWith(`..${sep}`) || isAbsolute(rel)) throw new SecurityViolationError(`Path escapes repository root: ${candidate}`);
  return target;
}
export async function assertNoSymlinkEscape(root: string, target: string): Promise<void> {
  const absoluteRoot = await realpath(root);
  const parts = relative(root, target).split(sep).filter(Boolean);
  let current = root;
  for (const part of parts) {
    current = resolve(current, part);
    try {
      const stat = await lstat(current);
      if (stat.isSymbolicLink()) {
        const linked = await realpath(current);
        if (relative(absoluteRoot, linked).startsWith("..")) throw new SecurityViolationError(`Symlink escapes workspace: ${current}`);
      }
      if (!(stat.isDirectory() || stat.isFile() || stat.isSymbolicLink())) throw new SecurityViolationError(`Special file rejected: ${current}`);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }
}
export async function walkSafe(root: string): Promise<readonly string[]> {
  const output: string[] = [];
  async function visit(directory: string): Promise<void> {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const path = resolve(directory, entry.name);
      await assertNoSymlinkEscape(root, path);
      if (entry.isDirectory()) await visit(path); else if (entry.isFile()) output.push(path);
    }
  }
  await visit(root); return output;
}

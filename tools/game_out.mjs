// SPDX-License-Identifier: AGPL-3.0-only
// The last step of the tools that make a file of the game (tools/game_*_build.mjs). It formats the text with the
// house formatter (.prettierrc.json; a file that .prettierignore names stays as the tool wrote it), and then writes it.
// With --check it writes nothing: it says whether the file is what the tool makes, and exits 1 when it is not.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { format, resolveConfig, getFileInfo } from 'prettier';

const root = new URL('../', import.meta.url);
/* The text as it is kept in the repository. to: the path from the root, such as game/core/jobs.js. */
export async function outText(to, text) {
  const at = fileURLToPath(new URL(to, root));
  if ((await getFileInfo(at, { ignorePath: fileURLToPath(new URL('.prettierignore', root)) })).ignored) return text;
  return format(text, { ...(await resolveConfig(at)), filepath: at });
}
/* to: the file. tool: the name of the tool, for the words. said: what the tool prints when it wrote the file. */
export async function outWrite(to, text, tool, said, check = process.argv.includes('--check')) {
  const at = new URL(to, root), want = await outText(to, text);
  if (!check) {
    writeFileSync(at, want);
    console.log(said);
    return true;
  }
  let now = '';
  try { now = readFileSync(at, 'utf8'); } catch { now = ''; /* no file yet: it differs */ }
  if (now === want) {
    console.log(`${to} is what tools/${tool} makes.`);
    return true;
  }
  console.log(`${to} is not what tools/${tool} makes. Run: node tools/${tool}`);
  process.exitCode = 1;
  return false;
}

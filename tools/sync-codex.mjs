// Derives the Codex files of every shared contract from the Claude ones, so a
// contract is written once. `--check` reports differences and writes nothing.
import {
  chmodSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// The runtimes really differ here, so both sides are written by hand. Each pair
// must keep the same `##` headings.
export const handWritten = new Map([
  [".claude/CLAUDE.md", ".codex/AGENTS.md"],
  [
    ".claude/rules/agent-delegation.md",
    ".codex/guidelines/agent-delegation.md",
  ],
  [
    ".claude/references/transcript-recovery.md",
    ".codex/references/transcript-recovery.md",
  ],
]);
// Reads a Claude Code transcript; Codex has no counterpart.
const claudeOnly = new Set([".claude/scripts/transcript-digest.py"]);
const trees = [
  [".claude/rules/", ".codex/guidelines/"],
  [".claude/references/", ".codex/references/"],
  [".claude/scripts/", ".codex/scripts/"],
  [".claude/skills/", ".agents/skills/"],
];

export function toCodex(text) {
  let result = text;
  for (const [claude, codex] of trees)
    result = result.replaceAll(claude, codex);
  return result
    .replaceAll("`CLAUDE.md`", "`AGENTS.md`")
    .replaceAll("--layer claude", "--layer codex")
    .replaceAll("agent: claude #", "agent: codex #")
    .replace(/(^|[^\w./-])\/cda-/gm, "$1$cda-");
}

export function headings(text) {
  return text.split("\n").filter((line) => line.startsWith("## "));
}

function files(path) {
  return readdirSync(path, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name === ".DS_Store") return [];
    const child = join(path, entry.name);
    return entry.isDirectory() ? files(child) : [child];
  });
}

export function sync(root, { write = false } = {}) {
  const differences = [];
  const expected = new Set(handWritten.values());
  for (const [claude, codex] of trees) {
    for (const file of files(join(root, claude))) {
      const source = file.slice(root.length + 1);
      if (handWritten.has(source) || claudeOnly.has(source)) continue;
      const target = codex + source.slice(claude.length);
      expected.add(target);
      // Scripts work for both adapters and stay byte-identical.
      const body = source.endsWith(".md")
        ? Buffer.from(toCodex(readFileSync(file, "utf8")))
        : readFileSync(file);
      const destination = join(root, target);
      const mode = statSync(file).mode & 0o777;
      let current;
      try {
        current = readFileSync(destination);
      } catch {}
      if (
        current?.equals(body) &&
        (statSync(destination).mode & 0o111) === (mode & 0o111)
      )
        continue;
      differences.push(`${write ? "wrote" : "differs"} ${target}`);
      if (!write) continue;
      mkdirSync(dirname(destination), { recursive: true });
      writeFileSync(destination, body);
      chmodSync(destination, mode);
    }
    for (const file of files(join(root, codex))) {
      const target = file.slice(root.length + 1);
      if (expected.has(target)) continue;
      differences.push(`${write ? "removed" : "has no source for"} ${target}`);
      if (write) rmSync(file);
    }
  }
  return differences;
}

if (
  process.argv[1] &&
  realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const check = process.argv.includes("--check");
  const differences = sync(root, { write: !check });
  for (const difference of differences) console.log(difference);
  const drift = [...handWritten].filter(
    ([claude, codex]) =>
      headings(readFileSync(join(root, claude), "utf8")).join() !==
      headings(readFileSync(join(root, codex), "utf8")).join(),
  );
  for (const [claude, codex] of drift)
    console.log(`headings differ ${claude} ${codex}`);
  if (drift.length || (check && differences.length)) {
    console.error("Run npm run sync:codex after editing the Claude side.");
    process.exit(1);
  }
}

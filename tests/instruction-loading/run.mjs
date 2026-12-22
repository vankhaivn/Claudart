import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Offline install smoke test. No agent/model calls and no downloads.
const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const scratch = mkdtempSync(join(tmpdir(), "claudart-loading-"));
let checks = 0;
function check(label, fn) {
  fn();
  console.log(`ok ${++checks} - ${label}`);
}
function read(path) {
  return readFileSync(path, "utf8");
}
function files(path) {
  return readdirSync(path, { withFileTypes: true }).flatMap((entry) => {
    const child = join(path, entry.name);
    return entry.isDirectory() ? files(child) : [child];
  });
}
// The shipped loader uses simple prose imports. Exclude code examples; this is
// a fixture resolver for that syntax, not a reimplementation of Claude's parser.
function imports(file) {
  const prose = read(file)
    .replace(/```[^]*?```/g, "")
    .replace(/`[^`]*`/g, "");
  return [...prose.matchAll(/(?:^|\s)@([\w./-]+\.md)\b/g)].map((match) =>
    resolve(dirname(file), match[1]),
  );
}
function importGraph(file, seen = new Set()) {
  assert(existsSync(file), `Missing import: ${file}`);
  if (seen.has(file)) return seen;
  seen.add(file);
  for (const target of imports(file)) importGraph(target, seen);
  return seen;
}
try {
  const source = join(scratch, "archive/claudart");
  mkdirSync(source, { recursive: true });
  const payload = [".claudart", ".claude", ".codex", ".agents"];
  for (const layer of payload)
    cpSync(join(root, layer), join(source, layer), { recursive: true });
  const archive = join(scratch, "source.tar.gz");
  execFileSync("tar", ["-czf", archive, "-C", dirname(source), "claudart"]);
  const bin = join(scratch, "bin");
  mkdirSync(bin);
  writeFileSync(
    join(bin, "curl"),
    '#!/bin/sh\ncat "$CLAUDART_TEST_ARCHIVE"\n',
    { mode: 0o755 },
  );

  function install(dest, args = [], sourceArchive = archive) {
    mkdirSync(dest, { recursive: true });
    return execFileSync("/bin/bash", [join(root, "install.sh"), ...args], {
      cwd: dest,
      env: {
        ...process.env,
        PATH: `${bin}:${process.env.PATH}`,
        CLAUDART_TEST_ARCHIVE: sourceArchive,
      },
      stdio: "pipe",
    });
  }

  function verifyDoctor(dest, mode, label) {
    for (const layer of ["claude", "codex"]) {
      if (mode !== "both" && mode !== layer) continue;
      check(
        `${label}: ${layer} doctor helpers install and execute offline`,
        () => {
          for (const name of [
            "doctor-check.sh",
            "doctor-check.awk",
            "knowledge-check.sh",
          ]) {
            const relative = `.${layer}/scripts/${name}`;
            assert.equal(
              read(join(dest, relative)),
              read(join(root, relative)),
            );
          }
          const output = execFileSync(
            "/bin/bash",
            [
              join(dest, `.${layer}/scripts/doctor-check.sh`),
              "--root",
              dest,
              "--layer",
              layer,
            ],
            { cwd: dest, encoding: "utf8", stdio: "pipe" },
          );
          assert.match(output, /INFO\|D000\|/);
          assert.doesNotMatch(output, /^ERROR\|/m);
        },
      );
    }
  }

  check("every workflow is a cda- skill that runs only on request", () => {
    for (const skills of [".claude/skills", ".agents/skills"])
      for (const name of readdirSync(join(root, skills))) {
        const text = read(join(root, skills, name, "SKILL.md"));
        assert.match(name, /^cda-/);
        assert.match(text, new RegExp(`^name: ${name}$`, "m"));
        assert.match(
          text,
          /^description: .* Use only when the user asks for it, by command or in words\.$/m,
          name,
        );
      }
  });
  check("every file a rule, skill or loader names is shipped", () => {
    const layers = [
      [".claude/CLAUDE.md", ".claude/rules", ".claude/skills"],
      [".codex/AGENTS.md", ".codex/guidelines", ".agents/skills"],
    ];
    for (const [loader, ...folders] of layers)
      for (const file of [
        join(root, loader),
        ...folders.flatMap((folder) => files(join(root, folder))),
      ])
        for (const [, path] of read(file).matchAll(
          /(?<![\w/])(\.(?:claude|codex|agents)\/(?:rules|guidelines|references|scripts|skills)\/[\w./-]+\.(?:md|sh|py|awk))\b/g,
        ))
          assert(existsSync(join(root, path)), `${file} names ${path}`);
  });

  for (const mode of ["claude", "codex", "both"]) {
    const dest = join(scratch, `install ${mode}`);
    install(dest, [`--${mode}`]);
    verifyDoctor(dest, mode, `${mode} core`);
    check(`${mode}: only selected runtime layers installed`, () => {
      assert.equal(existsSync(join(dest, ".claude")), mode !== "codex");
      assert.equal(existsSync(join(dest, ".codex")), mode !== "claude");
      assert.equal(existsSync(join(dest, ".agents")), mode !== "claude");
      assert.equal(existsSync(join(dest, "CLAUDE.md")), mode !== "codex");
      assert.equal(existsSync(join(dest, "AGENTS.md")), mode !== "claude");
      assert(!existsSync(join(dest, ".claude/CLAUDE.md")));
      assert(!existsSync(join(dest, ".codex/AGENTS.md")));
    });
    if (mode !== "codex") {
      check(
        `${mode}: Claude loader is installed at root without a duplicate`,
        () => {
          assert.equal(
            read(join(dest, "CLAUDE.md")),
            read(join(root, ".claude/CLAUDE.md")),
          );
          assert(!existsSync(join(dest, ".claude/CLAUDE.md")));
          const graph = importGraph(join(dest, "CLAUDE.md"));
          assert(graph.has(join(dest, ".claude/rules/ai-behavior.md")));
          assert(graph.has(join(dest, ".claudart/OWNER.md")));
          assert.equal(
            graph.size,
            3,
            "Only universal behavior and the owner profile are auto-imported",
          );
        },
      );
    }
    if (mode !== "claude") {
      check(
        `${mode}: Codex loader is installed at root without a duplicate`,
        () => {
          assert.equal(
            read(join(dest, "AGENTS.md")),
            read(join(root, ".codex/AGENTS.md")),
          );
          assert(!existsSync(join(dest, ".codex/AGENTS.md")));
        },
      );
    }
    check(
      `${mode}: conditional support files survive actual installer copying`,
      () => {
        const support = [
          ...(mode !== "codex" ? [".claude/references"] : []),
          ...(mode !== "claude" ? [".codex/references", ".agents/skills"] : []),
        ];
        for (const folder of support) {
          assert(
            existsSync(join(root, folder)),
            `Missing source reference directory: ${folder}`,
          );
          for (const file of files(join(root, folder))) {
            const relative = file.slice(root.length + 1);
            assert.equal(
              read(join(dest, relative)),
              read(file),
              `Installed reference differs: ${relative}`,
            );
          }
        }
      },
    );
    check(
      `${mode}: declared conditional Markdown links resolve after installation`,
      () => {
        const entrypoints = [
          ...(mode !== "codex"
            ? [".claude/rules/knowledge-management.md"]
            : []),
          ...(mode !== "claude"
            ? [".codex/guidelines/knowledge-management.md"]
            : []),
        ];
        for (const folder of [
          ...(mode !== "codex" ? [".claude/skills"] : []),
          ...(mode !== "claude" ? [".agents/skills"] : []),
        ]) {
          entrypoints.push(
            ...files(join(dest, folder))
              .filter((file) => file.endsWith(".md"))
              .map((file) => file.slice(dest.length + 1)),
          );
        }
        for (const entry of entrypoints) {
          const file = join(dest, entry);
          for (const [, target] of read(file).matchAll(
            /\]\(([^)#]+)(?:#[^)]*)?\)/g,
          )) {
            if (/^https?:/.test(target)) continue;
            assert(
              existsSync(resolve(dirname(file), target)),
              `Broken link in ${entry}: ${target}`,
            );
          }
        }
      },
    );
  }
  check("project files and customized rules survive a second install", () => {
    const dest = join(scratch, "existing project");
    install(dest, ["--both"]);
    const custom = {
      "docs/product.md": "# Approved intent\n",
      "CLAUDE.md": "# Custom Claude root loader\n",
      ".claude/skills/team-interview/SKILL.md": "Custom team interview.\n",
      ".claudart/knowledge/team-route.md": "Team-owned knowledge.\n",
    };
    for (const [relative, body] of Object.entries(custom)) {
      mkdirSync(dirname(join(dest, relative)), { recursive: true });
      writeFileSync(join(dest, relative), body);
    }
    const rule = ".claude/rules/code-health.md";
    writeFileSync(join(dest, rule), "Customized rule.\n");
    install(dest, ["--both"]);
    assert.equal(read(join(dest, rule)), "Customized rule.\n");
    install(dest, ["--both", "--force"]);
    assert.equal(read(join(dest, rule)), read(join(root, rule)));
    for (const [relative, body] of Object.entries(custom))
      assert.equal(read(join(dest, relative)), body, relative);
  });
  check("root Claude loader resolves adapter-prefixed imports", () => {
    const fixture = join(scratch, "root-loader");
    mkdirSync(join(fixture, ".claude/rules"), { recursive: true });
    writeFileSync(
      join(fixture, ".claude/rules/ai-behavior.md"),
      "Universal baseline\n",
    );
    writeFileSync(join(fixture, "CLAUDE.md"), "See @rules/ai-behavior.md\n");
    assert.throws(
      () => importGraph(join(fixture, "CLAUDE.md")),
      /Missing import/,
    );
    writeFileSync(
      join(fixture, "CLAUDE.md"),
      "See @.claude/rules/ai-behavior.md\n",
    );
    assert.equal(importGraph(join(fixture, "CLAUDE.md")).size, 2);
  });
  check("conditional Claude workflows do not use universal path globs", () => {
    for (const rule of [
      "task-management",
      "spec-workflow",
      "agent-delegation",
      "knowledge-management",
      "code-health",
    ]) {
      const text = read(join(root, `.claude/rules/${rule}.md`));
      const paths = /^paths: (.+)$/m.exec(text);
      assert(paths, `Missing paths: ${rule}`);
      assert(
        !JSON.parse(paths[1]).includes("**/*"),
        `Globally activated workflow: ${rule}`,
      );
      assert(
        read(join(root, ".claude/CLAUDE.md")).includes(
          `.claude/rules/${rule}.md`,
        ),
        `Missing conditional route: ${rule}`,
      );
    }
  });
  // Shared-state behavior uses the real installer and checker binaries, not a
  // test-only implementation of state selection. Fixtures are anonymous data.
  const seeds = [
    "CONTEXT.md",
    "JOURNAL.md",
    "OWNER.md",
    "knowledge/INDEX.md",
    "tasks/index.md",
    "tasks/done/.gitkeep",
    "specs/INDEX.md",
    "specs/done/.gitkeep",
  ].sort();
  // VERSION is install metadata with its own checks below.
  function stateSnapshot(dest) {
    const state = join(dest, ".claudart");
    return files(state)
      .filter((file) => file !== join(state, "VERSION"))
      .sort()
      .map((file) => [
        file.slice(state.length + 1),
        readFileSync(file).toString("hex"),
      ]);
  }
  function variantArchive(name, mutate) {
    const dir = join(scratch, name, "claudart");
    cpSync(source, dir, { recursive: true });
    mutate(dir);
    const tar = join(scratch, `${name}.tar.gz`);
    execFileSync("tar", ["-czf", tar, "-C", dirname(dir), "claudart"]);
    return tar;
  }
  check("source distributes only the eight empty shared-state seeds", () => {
    assert.deepEqual(
      files(join(root, ".claudart"))
        .map((f) => f.slice(join(root, ".claudart").length + 1))
        .sort(),
      seeds,
    );
    const ownerSeed = read(join(root, ".claudart/OWNER.md"));
    assert.deepEqual(
      [...ownerSeed.matchAll(/^## (.+)$/gm)].map((match) => match[1]),
      ["Owner and People", "Communication", "Approvals and Pacing", "Avoid"],
    );
    assert.deepEqual(
      ownerSeed.split("\n").filter((line) => line.startsWith("- ")),
      Array(4).fill("- _(none)_"),
      "The owner profile seed ships without entries",
    );
    for (const adapter of [".claude", ".codex"])
      for (const name of [
        "CONTEXT.md",
        "JOURNAL.md",
        "knowledge",
        "tasks",
        "specs",
      ])
        assert(!existsSync(join(root, adapter, name)), `${adapter}/${name}`);
  });
  for (const mode of ["claude", "codex", "both"]) {
    check(`${mode}: one shared seed set and no provider-specific state`, () => {
      const dest = join(scratch, `shared-seeds-${mode}`);
      install(dest, [`--${mode}`]);
      assert.deepEqual(
        stateSnapshot(dest).map(([path]) => path),
        seeds,
      );
      for (const adapter of [".claude", ".codex"])
        for (const name of [
          "CONTEXT.md",
          "JOURNAL.md",
          "knowledge",
          "tasks",
          "specs",
        ])
          assert(!existsSync(join(dest, adapter, name)), `${adapter}/${name}`);
    });
  }
  for (const first of ["claude", "codex"]) {
    check(
      `${first}: adapter addition, reinstall and force preserve every state byte`,
      () => {
        const dest = join(scratch, `preserve-${first}`);
        install(dest, [`--${first}`]);
        const records = {
          "CONTEXT.md":
            "# Current work\n\nUnresolved work from another session.\n",
          "JOURNAL.md":
            "# History\n2026-09-20 | decision | Preserve the approved scope.\n",
          "OWNER.md":
            "## Communication\n\n- Explain trade-offs before changing scope. (2026-09-20)\n",
          "tasks/index.md":
            "## Active\n\n- [Review contract](2026-09-20-001-review-contract/TASK.md)\n",
          "tasks/2026-09-20-001-review-contract/TASK.md": `---\nslug: review-contract\nstatus: awaiting-review\ncreated: 2026-09-20\nupdated: 2026-09-20\nagent: ${first}\ndelegation: none\ntags: [contract]\n---\n# Review contract\n\nUser confirmation is required before closure.\n`,
          "tasks/2026-09-20-001-review-contract/artifacts/input.bin":
            Buffer.from([0, 255, 128, 1, 10, 0, 13]),
          "tasks/done/2026-09-19-001-reviewed-work/TASK.md":
            "---\nstatus: done\n---\n# Retained archive\n",
          "knowledge/INDEX.md":
            "# Project Knowledge\n\n## Knowledge\n\n- _(none)_\n",
          "knowledge/_maps/review-candidates.md":
            "# Unindexed candidate preserved for review\n",
          "specs/INDEX.md":
            "## Active\n\n- [Approved mission](2026-09-20-approved-mission/SPEC.md)\n",
          "specs/2026-09-20-approved-mission/SPEC.md": `---\nslug: approved-mission\nstatus: running\ncreated: 2026-09-20\nupdated: 2026-09-20\nagent: ${first}\ncommits: user\n---\n# Approved mission\n\n## Mission\nPreserve the approved scope and evidence.\n`,
          "specs/2026-09-20-approved-mission/ROADMAP.md":
            "# Roadmap\n\n- [x] P1.1 Verified fixture step\n- [ ] P1.2 Pending fixture step\n",
          "specs/2026-09-20-approved-mission/LEDGER.md":
            "# Evidence\n\n### 2026-09-20 09:00Z — task-completed P1.1\n\n- Evidence: retained fixture result.\n",
          "specs/2026-09-20-approved-mission/NOTES.md":
            "# Notes\n\nThe current task is still pending.\n",
          "specs/2026-09-20-approved-mission/artifacts/reference.bin":
            Buffer.from([7, 0, 255, 128]),
        };
        for (const [relative, body] of Object.entries(records)) {
          const file = join(dest, ".claudart", relative);
          mkdirSync(dirname(file), { recursive: true });
          writeFileSync(file, body);
        }
        const before = stateSnapshot(dest);
        const loaders = {
          "AGENTS.md": "# Project-owned Codex root instructions\n",
          "CLAUDE.md": "# Project-owned Claude root instructions\n",
        };
        for (const [name, body] of Object.entries(loaders))
          writeFileSync(join(dest, name), body);
        for (const args of [
          [first === "claude" ? "--codex" : "--claude"],
          ["--both"],
          ["--both", "--force"],
        ]) {
          install(dest, args);
          assert.deepEqual(stateSnapshot(dest), before);
          for (const [name, body] of Object.entries(loaders))
            assert.equal(read(join(dest, name)), body);
          assert(!existsSync(join(dest, ".codex/AGENTS.md")));
          assert(!existsSync(join(dest, ".claude/CLAUDE.md")));
        }
        const payload = ".codex/guidelines/ai-behavior.md";
        writeFileSync(join(dest, payload), "# Locally modified payload\n");
        install(dest, ["--both", "--force"]);
        assert.equal(read(join(dest, payload)), read(join(root, payload)));
        assert.deepEqual(stateSnapshot(dest), before);
      },
    );
  }
  check(
    "installer does not distribute upstream live tasks or artifacts",
    () => {
      const tar = variantArchive("unselected-state", (dir) => {
        const work = join(dir, ".claudart/tasks/2026-09-20-001-private-work");
        mkdirSync(work, { recursive: true });
        writeFileSync(join(work, "TASK.md"), "# Must not be installed\n");
        writeFileSync(join(dir, ".claudart/unused.bin"), Buffer.from([0, 255]));
      });
      const dest = join(scratch, "ignore-upstream-work");
      install(dest, ["--both", "--force"], tar);
      assert.deepEqual(
        stateSnapshot(dest).map(([path]) => path),
        seeds,
      );
    },
  );
  check("installer records the commit of each fully written layer", () => {
    const repo = join(scratch, "versioned-source");
    for (const layer of payload)
      cpSync(join(root, layer), join(repo, layer), { recursive: true });
    const git = (...args) =>
      execFileSync(
        "git",
        [
          "-C",
          repo,
          "-c",
          "user.name=CLAUDART test",
          "-c",
          "user.email=test@example.invalid",
          "-c",
          "commit.gpgsign=false",
          "-c",
          "core.hooksPath=/dev/null",
          ...args,
        ],
        { encoding: "utf8" },
      );
    git("init", "-q");
    git("add", "-A");
    git("commit", "-qm", "fixture");
    const commit = git("rev-parse", "HEAD").trim();
    const versioned = join(scratch, "versioned.tar.gz");
    git(
      "archive",
      "--format=tar.gz",
      "--prefix=claudart/",
      "-o",
      versioned,
      "HEAD",
    );
    const dest = join(scratch, "recorded version");
    const version = () => read(join(dest, ".claudart/VERSION"));
    install(dest, ["--claude"], versioned);
    assert.equal(version(), `claude: ${commit}\n`);
    install(dest, ["--codex"], versioned);
    assert.equal(version(), `claude: ${commit}\ncodex: ${commit}\n`);
    writeFileSync(join(dest, ".claudart/VERSION"), "claude: old\nnote: kept\n");
    install(dest, ["--claude"], versioned);
    assert.equal(version(), "claude: old\nnote: kept\n");
    install(dest, ["--both", "--force"], versioned);
    assert.equal(
      version(),
      [`claude: ${commit}`, `codex: ${commit}`, "note: kept", ""].join("\n"),
    );
  });
  check(
    "a workflow the source does not ship keeps the layer unrecorded",
    () => {
      const dest = join(scratch, "leftover workflow");
      mkdirSync(join(dest, ".claude/skills/cda-old"), { recursive: true });
      mkdirSync(join(dest, ".claude/skills/team-skill"));
      const output = install(dest, ["--both"]).toString();
      assert.match(output, /\.claude\/skills\/cda-old is installed but not/);
      assert.doesNotMatch(output, /team-skill/);
      assert.equal(read(join(dest, ".claudart/VERSION")), "codex: unknown\n");
      assert(existsSync(join(dest, ".claude/skills/cda-old")));
    },
  );
  check("an archive without a commit records the layer as unknown", () => {
    const dest = join(scratch, "unknown version");
    install(dest, ["--codex"]);
    assert.equal(read(join(dest, ".claudart/VERSION")), "codex: unknown\n");
  });
  check("a non-regular version path fails before any write", () => {
    const dest = join(scratch, "linked version");
    mkdirSync(join(dest, ".claudart"), { recursive: true });
    symlinkSync(join(scratch, "elsewhere"), join(dest, ".claudart/VERSION"));
    assert.throws(() => install(dest, ["--claude"]), /must be a regular file/);
    assert.deepEqual(readdirSync(dest), [".claudart"]);
  });
  check("missing shared seed fails before a partial installation", () => {
    const tar = variantArchive("missing-state", (dir) =>
      rmSync(join(dir, ".claudart/specs/INDEX.md")),
    );
    const dest = join(scratch, "missing-state-dest");
    assert.throws(
      () => install(dest, ["--both"], tar),
      /Shared state seed is missing/,
    );
    assert.deepEqual(readdirSync(dest), []);
  });
  for (const [relative, kind] of [
    [".claudart", "link"],
    [".claudart/knowledge", "link"],
    [".claudart/CONTEXT.md", "link"],
    [".claudart/tasks", "file"],
    [".claudart/CONTEXT.md", "directory"],
    [".claudart/JOURNAL.md", "dangling"],
  ]) {
    check(
      `installer refuses ${kind} at ${relative} before any payload writes`,
      () => {
        const dest = join(scratch, `collision-${checks}`);
        const target = join(dest, relative);
        const outside = join(scratch, `outside-${checks}`);
        mkdirSync(outside);
        writeFileSync(
          join(outside, "sentinel"),
          "Keep outside state intact.\n",
        );
        mkdirSync(dirname(target), { recursive: true });
        if (kind === "link") symlinkSync(outside, target);
        else if (kind === "dangling")
          symlinkSync(join(outside, "absent"), target);
        else if (kind === "file")
          writeFileSync(target, "Keep collision intact.\n");
        else mkdirSync(target);
        assert.throws(
          () => install(dest, ["--both", "--force"]),
          /Shared state/,
        );
        assert(!existsSync(join(dest, ".claude")));
        assert(!existsSync(join(dest, ".codex")));
        assert.equal(
          read(join(outside, "sentinel")),
          "Keep outside state intact.\n",
        );
        assert.deepEqual(readdirSync(outside), ["sentinel"]);
      },
    );
  }
  check(
    "both adapters validate the same knowledge from nested working directories",
    () => {
      const dest = join(scratch, "nested shared project");
      install(dest, ["--both"]);
      const fixture = join(
        root,
        "tests/knowledge-check/fixtures/healthy-direct",
      );
      cpSync(
        join(fixture, "layer/knowledge"),
        join(dest, ".claudart/knowledge"),
        { recursive: true },
      );
      cpSync(join(fixture, "docs"), join(dest, "docs"), { recursive: true });
      const topic = join(dest, ".claudart/knowledge/core-model.md");
      writeFileSync(
        topic,
        read(topic).replace(
          "related:\n",
          'related:\n  - "rule:ai-behavior"\n  - "guideline:ai-behavior"\n',
        ),
      );
      const cwd = join(dest, "src/nested");
      mkdirSync(cwd, { recursive: true });
      const before = stateSnapshot(dest);
      for (const adapter of [".claude", ".codex"]) {
        const args = [
          join(dest, adapter, "scripts/knowledge-check.sh"),
          "--today",
          "2026-07-29",
          "--fail-on",
          "warning",
        ];
        const findings = execFileSync("/bin/bash", args, {
          cwd,
          encoding: "utf8",
        });
        assert.equal(findings, "");
        const doctor = execFileSync(
          "/bin/bash",
          [
            join(dest, adapter, "scripts/doctor-check.sh"),
            "--today",
            "2026-07-29",
          ],
          { cwd, encoding: "utf8" },
        );
        assert.match(doctor, /INFO\|D000\|/);
        assert.doesNotMatch(doctor, /^ERROR\|/m);
      }
      assert.deepEqual(stateSnapshot(dest), before);
      rmSync(join(dest, ".claude/rules/ai-behavior.md"));
      for (const adapter of [".claude", ".codex"])
        assert.throws(
          () =>
            execFileSync(
              "/bin/bash",
              [
                join(dest, adapter, "scripts/knowledge-check.sh"),
                "--today",
                "2026-07-29",
              ],
              { cwd, stdio: "pipe" },
            ),
          (err) =>
            err.status === 1 &&
            /K141/.test(err.stdout.toString()) &&
            !/K140/.test(err.stdout.toString()),
        );
    },
  );
  check(
    "knowledge checker rejects a symlinked shared root without reading it",
    () => {
      const dest = join(scratch, "knowledge-linked-state");
      install(dest, ["--both"]);
      const outside = join(scratch, "linked-knowledge-target");
      mkdirSync(join(outside, "knowledge"), { recursive: true });
      writeFileSync(
        join(outside, "knowledge/INDEX.md"),
        "- [private marker](missing-file.md) — marker · reference · active\n",
      );
      rmSync(join(dest, ".claudart"), { recursive: true });
      symlinkSync(outside, join(dest, ".claudart"));
      for (const adapter of [".claude", ".codex"])
        assert.throws(
          () =>
            execFileSync(
              "/bin/bash",
              [join(dest, adapter, "scripts/knowledge-check.sh")],
              { stdio: "pipe" },
            ),
          (err) =>
            err.status === 1 &&
            /K001/.test(err.stdout.toString()) &&
            !/private marker|K20/.test(err.stdout.toString()),
        );
    },
  );
  check(
    "a missing shared store is not replaced by a provider-local fallback",
    () => {
      const dest = join(scratch, "no-shared-store");
      install(dest, ["--both"]);
      rmSync(join(dest, ".claudart"), { recursive: true });
      for (const adapter of [".claude", ".codex"]) {
        mkdirSync(join(dest, adapter, "knowledge"));
        writeFileSync(
          join(dest, adapter, "knowledge/INDEX.md"),
          "# Project Knowledge\n\n## Knowledge\n\n- _(none)_\n",
        );
        assert.throws(
          () =>
            execFileSync(
              "/bin/bash",
              [join(dest, adapter, "scripts/knowledge-check.sh")],
              { stdio: "pipe" },
            ),
          (err) => err.status === 1 && /K001/.test(err.stdout.toString()),
        );
      }
    },
  );

  console.log(`1..${checks}`);
} finally {
  rmSync(scratch, { recursive: true, force: true });
}

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  chmodSync,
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

// Runs the real script on temporary, anonymous projects.
const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const script = join(root, ".claude/scripts/state.sh");
const scratch = mkdtempSync(join(tmpdir(), "claudart state-"));
let checks = 0;
function check(label, fn) {
  fn();
  console.log(`ok ${++checks} - ${label}`);
}

function project(name, records = {}) {
  const dir = join(scratch, name);
  for (const folder of ["knowledge", "tasks/done", "specs/done"])
    mkdirSync(join(dir, ".claudart", folder), { recursive: true });
  const state = {
    write(relative, body) {
      const file = join(dir, ".claudart", relative);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, body);
    },
    read: (relative) => readFileSync(join(dir, ".claudart", relative), "utf8"),
    has: (relative) => existsSync(join(dir, ".claudart", relative)),
    snapshot() {
      return readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => join(entry.parentPath, entry.name))
        .sort()
        .map((file) => [file, readFileSync(file).toString("hex")]);
    },
    run(...args) {
      const result = spawnSync(
        "/bin/bash",
        [script, ...args, "--root", dir, "--today", "2026-10-20"],
        { encoding: "utf8" },
      );
      return {
        status: result.status,
        out: result.stdout,
        err: result.stderr,
      };
    },
    dir,
  };
  for (const [relative, body] of Object.entries(records))
    state.write(relative, body);
  return state;
}

function task(slug, status, updated, extra = {}) {
  const {
    reviewer = "agent",
    steps = "- [x] Built it",
    outcomes = "Delivered.",
    notes = "",
  } = extra;
  return `---
slug: ${slug}
status: ${status} # planning | in-progress
created: 2026-10-01
updated: ${updated}
agent: claude # claude | codex | both
reviewer: ${reviewer}
---

# Task

${notes}

## Concrete Steps

${steps}

## Validation & Acceptance

- [x] It works

## Outcomes & Retrospective

${outcomes}
`;
}
function spec(slug, status, updated) {
  return `---\nslug: ${slug}\nstatus: ${status}\nupdated: ${updated}\n---\n\n# Mission\n`;
}

try {
  check("an empty state produces the shipped index seeds", () => {
    const p = project("empty");
    assert.equal(p.run("index").status, 0);
    for (const index of ["tasks/index.md", "specs/INDEX.md"])
      assert.equal(
        p.read(index),
        readFileSync(join(root, ".claudart", index), "utf8"),
      );
  });

  check("show reports open, stale and due work and writes nothing", () => {
    const p = project("show", {
      "tasks/2026-10-01-001-old-work/TASK.md": task(
        "old-work",
        "in-progress",
        "2026-10-12",
      ),
      "tasks/2026-10-01-002-new-work/TASK.md": task(
        "new-work",
        "in-progress",
        "2026-10-13",
      ),
      "tasks/2026-10-01-003-look-here/TASK.md": task(
        "look-here",
        "awaiting-review",
        "2026-10-19",
        { reviewer: "user" },
      ),
      "tasks/2026-10-01-004-parked/TASK.md": task(
        "parked",
        "blocked",
        "2026-01-01",
      ),
      "tasks/2026-10-01-005-long-wait/TASK.md": task(
        "long-wait",
        "awaiting-review",
        "2026-10-16",
        { reviewer: "user" },
      ),
      "tasks/2026-10-01-006-old-plan/TASK.md": task(
        '"old-plan"',
        "planning",
        "2026-10-05",
      ).replaceAll("\n", "\r\n"),
      "specs/2026-10-01-quiet/SPEC.md": spec("quiet", "running", "2026-10-12"),
      "specs/2026-10-01-edited/SPEC.md": spec(
        "edited",
        "running",
        "2026-10-19",
      ),
      "specs/2026-10-01-edited/LEDGER.md": "### 2026-10-02 — run-started\n",
      "specs/2026-10-01-big-mission/SPEC.md": spec(
        "big-mission",
        "running",
        "2026-10-01",
      ),
      "specs/2026-10-01-big-mission/LEDGER.md":
        "### 2026-10-18 — task-completed P1.1\n",
      "LATER.md":
        "- 2026-10-20 | Check the trial | link\n- 2026-10-21 | Not yet | link\n",
    });
    const before = p.snapshot();
    const { status, out } = p.run("show");
    assert.equal(status, 0);
    assert.deepEqual(p.snapshot(), before);
    assert.match(out, /old-work .*STALE 8 days/);
    assert.doesNotMatch(out, /new-work .*STALE/);
    assert.match(out, /look-here .*waiting for the user/);
    assert.doesNotMatch(out, /(?:parked|look-here) .*STALE/);
    assert.match(out, /long-wait .*STALE 4 days/);
    assert.match(out, /old-plan \(planning.*STALE 15 days/);
    assert.match(out, /quiet .*STALE 8 days/);
    assert.match(out, /edited \(running, updated 2026-10-19\)/);
    assert.match(out, /big-mission \(running, updated 2026-10-18\)/);
    assert.doesNotMatch(out, /big-mission.*STALE/);
    assert.match(out, /Check the trial/);
    assert.doesNotMatch(out, /Not yet|Problems/);
  });

  check("indexes list active work and recent archives", () => {
    const p = project("index", {
      "tasks/2026-10-01-001-live/TASK.md": task(
        "live",
        "planning",
        "2026-10-19",
      ),
      "tasks/done/2026-10-01-002-recent/TASK.md": task(
        "recent",
        "done",
        "2026-10-06",
      ),
      "tasks/done/2026-10-01-003-older/TASK.md": task(
        "older",
        "done",
        "2026-10-05",
      ),
      "tasks/done/2026-10-01-004-latest/TASK.md": task(
        "latest",
        "done",
        "2026-10-18",
      ),
      "specs/done/2026-02-01-second/SPEC.md": spec(
        "second",
        "done",
        "2026-02-09",
      ),
      "specs/done/legacy/SPEC.md": "# Mission\n",
      "specs/done/2026-01-01-finished/SPEC.md": spec(
        "finished",
        "done",
        "2026-01-09",
      ),
    });
    assert.equal(p.run("index").status, 0);
    const tasks = p.read("tasks/index.md");
    assert.match(
      tasks,
      /## Active\n\n- \[live\]\(2026-10-01-001-live\/TASK\.md\) — planning — updated 2026-10-19\n/,
    );
    assert.match(
      tasks,
      /- \[recent\]\(done\/2026-10-01-002-recent\/TASK\.md\) — done 2026-10-06/,
    );
    assert.doesNotMatch(tasks, /older/);
    assert.match(tasks, /\[latest\][^]*\[recent\]/);
    const specs = p.read("specs/INDEX.md");
    assert.match(specs, /\[second\]\(done\/[^]*\[finished\]\(done\//);
    assert.match(
      specs,
      /- \[legacy\]\(done\/legacy\/SPEC\.md\) — status unknown\n/,
    );
    const before = p.snapshot();
    p.run("index");
    assert.deepEqual(p.snapshot(), before);
  });

  check("inconsistent workspaces are named as problems", () => {
    const p = project("problems", {
      "tasks/notes/TASK.md": "# Not a workspace\n",
      "tasks/2026-10-01-001-wrong/TASK.md": task(
        "other",
        "planning",
        "2026-10-19",
      ),
      "tasks/2026-10-01-002-left/TASK.md": task("left", "done", "2026-10-19"),
      "tasks/2026-10-01-003-nobody/TASK.md": task(
        "nobody",
        "planning",
        "2026-10-19",
        { reviewer: "" },
      ),
      "tasks/2026-10-01-004-self/TASK.md": task(
        "self",
        "awaiting-review",
        "2026-10-19",
      ),
    });
    for (let n = 1; n <= 9; n++)
      p.write(`tasks/done/2025-01-01-00${n}-legacy/TASK.md`, "# Old\n");
    p.write(
      "tasks/2026-10-01-006-undated/TASK.md",
      task("undated", "planning", "2026/10/19"),
    );
    const { out } = p.run("show");
    for (const line of [
      "tasks/2026-10-01-006-undated: updated is missing or invalid",
      "- and 6 more in the archive",
      "tasks/notes: folder name does not follow the format",
      "tasks/2026-10-01-001-wrong: slug does not match the folder",
      "tasks/2026-10-01-002-left: done but not archived",
      "tasks/2026-10-01-003-nobody: reviewer is missing or invalid",
      "tasks/2026-10-01-004-self: awaiting-review needs reviewer: user",
    ])
      assert(out.includes(line), `${line}\n${out}`);
  });

  check("an archived workspace that is still open is named", () => {
    const p = project("archived-open", {
      "tasks/done/2026-10-01-005-open/TASK.md": task(
        "open",
        "in-progress",
        "2026-10-19",
      ),
    });
    assert.match(p.run("show").out, /archived with status in-progress/);
  });

  check("an index keeps its content while a workspace is unreadable", () => {
    for (const [name, body, folder = "2026-10-01-mission"] of [
      ["no-file", undefined],
      ["other-format", "# Mission\n\nStatus: running\n"],
      ["other-name", spec("Big", "running", "2026-10-19"), "2026-10-01-Big"],
    ]) {
      const p = project(`unreadable-${name}`, {
        "specs/INDEX.md": "# Written by hand\n",
        "tasks/2026-10-01-001-live/TASK.md": task(
          "live",
          "planning",
          "2026-10-19",
        ),
      });
      mkdirSync(join(p.dir, ".claudart/specs", folder));
      if (body) p.write(`specs/${folder}/SPEC.md`, body);
      const { status, out } = p.run("index");
      assert.equal(status, 0);
      assert(out.includes(`Kept specs/INDEX.md as it is: specs/${folder}`));
      assert.equal(p.read("specs/INDEX.md"), "# Written by hand\n");
      assert.match(p.read("tasks/index.md"), /\[live\]/);
    }
  });

  check("an old unreadable archive does not hold the task index back", () => {
    const p = project("old-archive", {
      "tasks/index.md": "# Stale\n",
      "tasks/done/2025-01-01-001-legacy/TASK.md": "# Old\n",
    });
    const { out } = p.run("index");
    assert.doesNotMatch(p.read("tasks/index.md"), /Stale/);
    assert.match(out, /2025-01-01-001-legacy: status is missing or invalid/);
  });

  check("a date with a time still counts and a malformed item is named", () => {
    const p = project("dates", {
      "tasks/2026-10-01-001-timed/TASK.md": task(
        "timed",
        "in-progress",
        "2026-10-01 14:30Z",
      ),
      "LATER.md": "- 2026-10-01 — dash instead of a bar\n",
    });
    const { out } = p.run("show");
    assert.match(out, /timed .*STALE 19 days/);
    assert.match(out, /LATER\.md:1: not in the form/);
  });

  check("archive moves every byte and repairs references", () => {
    const id = "2026-10-01-001-finished";
    const p = project("archive", {
      [`tasks/${id}/TASK.md`]: task("finished", "done", "2026-10-20", {
        notes: `Its own path was .claudart/tasks/${id}/TASK.md.`,
      }),
      "CONTEXT.md": `- Task (.claudart/tasks/${id}/TASK.md)\n- Other (.claudart/tasks/${id}-more/TASK.md)\n`,
      "LATER.md": `- 2026-11-01 | Look again | tasks/${id}\n`,
      "JOURNAL.md": `2026-10-02 | decision | tasks/${id}\n`,
      "knowledge/topic.md": `[evidence](../tasks/${id}/TASK.md)\n`,
      "tasks/2026-10-02-001-next/TASK.md": task(
        "next",
        "in-progress",
        "2026-10-20",
        {
          notes: `Follows [the first](../${id}/TASK.md) and \`.claudart/tasks/${id}/TASK.md\`.`,
        },
      ),
      "specs/2026-10-02-mission/SPEC.md": spec(
        "mission",
        "running",
        "2026-10-20",
      ),
      "specs/2026-10-02-mission/LEDGER.md": `### 2026-10-20 — run-started\n- tasks/${id}\n`,
      "specs/2026-10-02-mission/NOTES.md": `See [it](../../tasks/${id}/TASK.md).\n`,
    });
    const binary = Buffer.from([0, 255, 128, 10, 13]);
    p.write(`tasks/${id}/artifacts/proof.bin`, binary);
    const body = p.read(`tasks/${id}/TASK.md`);
    const { status, out, err } = p.run("archive", id);
    assert.equal(status, 0, err);
    assert(!p.has(`tasks/${id}`));
    assert.equal(p.read(`tasks/done/${id}/TASK.md`), body);
    assert.deepEqual(
      readFileSync(
        join(p.dir, `.claudart/tasks/done/${id}/artifacts/proof.bin`),
      ),
      binary,
    );
    assert.equal(
      p.read("CONTEXT.md"),
      `- Task (.claudart/tasks/done/${id}/TASK.md)\n- Other (.claudart/tasks/${id}-more/TASK.md)\n`,
    );
    assert.match(p.read("LATER.md"), new RegExp(`tasks/done/${id}`));
    assert.equal(
      p.read("knowledge/topic.md"),
      `[evidence](../tasks/done/${id}/TASK.md)\n`,
    );
    assert.match(
      p.read("tasks/2026-10-02-001-next/TASK.md"),
      new RegExp(
        `Follows the first \\(${id}\\) and \`\\.claudart/tasks/done/${id}/TASK\\.md\``,
      ),
    );
    assert.equal(
      p.read("specs/2026-10-02-mission/NOTES.md"),
      `See it (${id}).\n`,
    );
    for (const history of ["JOURNAL.md", "specs/2026-10-02-mission/LEDGER.md"])
      assert.match(p.read(history), new RegExp(`tasks/${id}`));
    assert.match(p.read("tasks/index.md"), /\[finished\]\(done\//);
    assert.match(out, /Repaired \.claudart\/knowledge\/topic\.md/);
  });

  check("an archive that stopped halfway finishes on the next run", () => {
    const id = "2026-10-01-001-finished";
    const later = `- 2026-11-01 | Look again | tasks/${id}\n`;
    const p = project("resume", {
      [`tasks/${id}/TASK.md`]: task("finished", "done", "2026-10-20"),
      "CONTEXT.md": `- .claudart/tasks/${id}/TASK.md\n`,
      "LATER.md": later,
      "knowledge/topic.md": `[evidence](../tasks/${id}/TASK.md)\n`,
    });
    const blocked = join(p.dir, ".claudart/LATER.md");
    const done = join(p.dir, ".claudart/tasks/done");
    chmodSync(done, 0o555);
    if (process.getuid() !== 0) {
      const result = p.run("archive", id);
      assert.equal(result.status, 2);
      assert.doesNotMatch(result.out, /Archived/);
      p.write("LATER.md", later);
    }
    chmodSync(done, 0o755);
    chmodSync(blocked, 0o444);
    // Root ignores file modes, so the interruption cannot be produced there.
    if (process.getuid() !== 0) {
      assert.equal(p.run("archive", id).status, 2);
      assert(p.has(`tasks/${id}/TASK.md`));
    }
    chmodSync(blocked, 0o644);
    assert.equal(p.run("archive", id).status, 0);
    for (const file of ["CONTEXT.md", "LATER.md", "knowledge/topic.md"])
      assert(p.read(file).includes(`tasks/done/${id}`), file);
    assert(p.has(`tasks/done/${id}/TASK.md`));
  });

  check("repair touches only real references", () => {
    const id = "2026-10-01-001-finished";
    const link = `https://example.com/blob/0123abc/.claudart/tasks/${id}/TASK.md`;
    const next = "tasks/2026-10-02-001-next/TASK.md";
    const p = project("references", {
      [`tasks/${id}/TASK.md`]: task("finished", "done", "2026-10-20"),
      "CONTEXT.md": "no reference and no final newline",
      "knowledge/raw.md": `before\0after tasks/${id}\nlast\n`,
      [next]: task("next", "in-progress", "2026-10-20", {
        notes: `[folder](../${id}) ![shot](../${id}/artifacts/a.png) [pr](${link}) ${link}`,
      }),
    });
    const before = ["CONTEXT.md", "knowledge/raw.md"].map(p.read);
    assert.equal(p.run("archive", id).status, 0);
    assert.deepEqual(["CONTEXT.md", "knowledge/raw.md"].map(p.read), before);
    assert(
      p
        .read(next)
        .includes(`folder (${id}) shot (${id}) [pr](${link}) ${link}\n`),
    );
  });

  check("a finished spec and a cancelled task archive too", () => {
    const p = project("archive-others", {
      "specs/2026-10-01-mission/SPEC.md": spec("mission", "done", "2026-10-20"),
      "tasks/2026-10-01-001-dropped/TASK.md": task(
        "dropped",
        "cancelled",
        "2026-10-20",
        { steps: "- [ ] Never done", outcomes: "Cancelled by the user." },
      ),
    });
    assert.equal(p.run("archive", "2026-10-01-mission").status, 0);
    assert.equal(p.run("archive", "2026-10-01-001-dropped").status, 0);
    assert(p.has("specs/done/2026-10-01-mission/SPEC.md"));
    assert(p.has("tasks/done/2026-10-01-001-dropped/TASK.md"));
  });

  check("archive accepts a waived box and one shown in a code block", () => {
    const p = project("waived", {
      "tasks/2026-10-01-001-waived/TASK.md": task(
        "waived",
        "done",
        "2026-10-20",
        {
          steps:
            "- [ ] ~~Measure it~~ — moved by the user to 2026-10-02-001-next\n\n```md\n- [ ] example\n```",
        },
      ),
    });
    assert.equal(p.run("archive", "2026-10-01-001-waived").status, 0);
  });

  check("archive refuses unfinished work and changes nothing", () => {
    const id = "2026-10-01-001-work";
    for (const [reason, body] of [
      ["not done or cancelled", task("work", "in-progress", "2026-10-20")],
      ["who reviews it", task("work", "done", "2026-10-20", { reviewer: "" })],
      [
        "empty Outcomes",
        task("work", "done", "2026-10-20", {
          outcomes: "<Empty until review>",
        }),
      ],
      [
        "1 open boxes",
        task("work", "done", "2026-10-20", { steps: "- [ ] Not yet" }),
      ],
    ]) {
      const p = project(`refused ${reason}`, { [`tasks/${id}/TASK.md`]: body });
      const before = p.snapshot();
      const result = p.run("archive", id);
      assert.equal(result.status, 1, reason);
      assert(result.err.includes(reason), result.err);
      assert.deepEqual(p.snapshot(), before);
    }
    const p = project("collision", {
      [`tasks/${id}/TASK.md`]: task("work", "done", "2026-10-20"),
      [`tasks/done/${id}/TASK.md`]: "# Earlier archive\n",
    });
    const before = p.snapshot();
    assert.equal(p.run("archive", id).status, 1);
    assert.equal(p.run("archive", "2026-10-01-009-missing").status, 1);
    assert.equal(p.run("archive", "../outside").status, 1);
    assert.deepEqual(p.snapshot(), before);
  });

  check("symlinked state is refused and symlinked workspaces skipped", () => {
    const p = project("links", {
      "tasks/2026-10-01-001-real/TASK.md": task(
        "real",
        "planning",
        "2026-10-19",
      ),
    });
    symlinkSync(
      join(p.dir, ".claudart/tasks/2026-10-01-001-real"),
      join(p.dir, ".claudart/tasks/2026-10-01-002-real"),
    );
    assert.doesNotMatch(p.run("show").out, /002-real/);
    const linked = join(scratch, "linked");
    mkdirSync(linked);
    symlinkSync(join(p.dir, ".claudart"), join(linked, ".claudart"));
    const result = spawnSync("/bin/bash", [script, "index", "--root", linked], {
      encoding: "utf8",
    });
    assert.equal(result.status, 2);
  });

  check("wrong usage exits 2", () => {
    const p = project("usage");
    for (const args of [
      [],
      ["unknown"],
      ["archive"],
      ["show", "extra"],
      ["show", "--bad"],
    ])
      assert.equal(p.run(...args).status, 2, args.join(" "));
  });

  console.log(`1..${checks}`);
} finally {
  rmSync(scratch, { recursive: true, force: true });
}

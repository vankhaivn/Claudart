#!/bin/bash

set -u
LC_ALL=C
export LC_ALL

TEST_DIR=$(CDPATH='' cd -- "$(dirname -- "$0")" 2>/dev/null && pwd -P) || exit 2
REPO_ROOT=$(CDPATH='' cd -- "$TEST_DIR/../.." 2>/dev/null && pwd -P) || exit 2
SCRIPT="$REPO_ROOT/.claude/scripts/transcript-digest.py"
TMP_ROOT=$(mktemp -d "${TMPDIR:-/tmp}/claudart-digest-tests.XXXXXX") || exit 2
trap 'rm -rf -- "$TMP_ROOT"' EXIT
PASS_COUNT=0
FAIL_COUNT=0

pass() {
  PASS_COUNT=$((PASS_COUNT + 1))
  printf 'ok %s - %s\n' "$((PASS_COUNT + FAIL_COUNT))" "$1"
}

fail() {
  FAIL_COUNT=$((FAIL_COUNT + 1))
  printf 'not ok %s - %s\n' "$((PASS_COUNT + FAIL_COUNT))" "$1" >&2
}

# expect <output file> <extended regex> <name>; refute is the inverse.
expect() { if grep -Eq -- "$2" "$1"; then pass "$3"; else fail "$3"; fi; }
refute() { if grep -Eq -- "$2" "$1"; then fail "$3"; else pass "$3"; fi; }

LONG=$(printf 'word %.0s' $(seq 1 400))
T="$TMP_ROOT/session.jsonl"
cat >"$T" <<EOF
{"type":"user","timestamp":"2026-01-01T00:00:00Z","message":{"role":"user","content":"<system-reminder>a notice</system-reminder>Fix the importer. $LONG"}}
{"type":"assistant","timestamp":"2026-01-01T00:00:01Z","message":{"role":"assistant","content":[{"type":"tool_use","id":"t1","name":"Bash","input":{}},{"type":"tool_use","id":"t2","name":"Read","input":{}}]}}
{"type":"user","timestamp":"2026-01-01T00:00:02Z","message":{"role":"user","content":[{"type":"tool_result","tool_use_id":"t1","content":"tool output"}]}}
{"type":"user","isMeta":true,"timestamp":"2026-01-01T00:00:02Z","message":{"role":"user","content":"skill body"}}
{"type":"user","timestamp":"2026-01-01T00:00:03Z","message":{"role":"user","content":"<command-name>/compact</command-name><command-args>keep the plan</command-args>"}}
{"type":"user","timestamp":"2026-01-01T00:00:04Z","message":{"role":"user","content":[{"type":"image","source":{"type":"base64","media_type":"image/png","data":"AA=="}},{"type":"text","text":"see this screenshot"}]}}
{"type":"attachment","timestamp":"2026-01-01T00:00:05Z","attachment":{"type":"queued_command","prompt":"also check the log","origin":{"kind":"human"}}}
{"type":"attachment","timestamp":"2026-01-01T00:00:05Z","attachment":{"type":"queued_command","prompt":"<agent-message>a subagent report</agent-message>","origin":{"kind":"peer"}}}
{"type":"user","timestamp":"2026-01-01T00:00:06Z","message":{"role":"user","content":[{"type":"tool_result","tool_use_id":"q","content":"answered"}]},"toolUseResult":{"answers":{"Which build?":"the second","Which region?":"eu"}}}
{"type":"user","timestamp":"2026-01-01T00:00:07Z","message":{"role":"user","content":"<task-notification>done</task-notification>"}}
{"type":"user","timestamp":"2026-01-01T00:00:07Z","origin":{"kind":"peer"},"message":{"role":"user","content":"started by another session"}}
{"type":"user","isSidechain":true,"timestamp":"2026-01-01T00:00:07Z","message":{"role":"user","content":"a subagent prompt"}}
not json
{"type":"system","subtype":"compact_boundary","timestamp":"2026-01-01T00:00:08Z"}
{"type":"user","isCompactSummary":true,"timestamp":"2026-01-01T00:00:08Z","message":{"role":"user","content":"Summary:\n1. Primary Request and Intent:\n   Fix the importer.\n2. Files and Code Sections:\n   - importer.py\n     1. Numbered item inside the listing:\n3. Errors and fixes:\n   - The importer read the wrong column; fixed.\n4. All user messages:\n   - Fix the importer.\n5. Pending Tasks:\n   - Ship it."}}
{"type":"user","timestamp":"2026-01-01T00:00:09Z","message":{"role":"user","content":"ship it"}}
EOF

OUT="$TMP_ROOT/out.txt"
python3 "$SCRIPT" "$T" >"$OUT" 2>&1
if [[ $? -eq 0 ]]; then pass "digest exits 0"; else fail "digest exits 0"; fi
expect "$OUT" '^compactions: 1$' "counts compactions"
expect "$OUT" '^user inputs: 7 \(3 typed, 1 with an attachment, 1 sent while the agent worked, 2 answered in a question prompt\)$' "counts inputs per channel"
expect "$OUT" '^unreadable lines skipped: 1$' "reports unreadable lines"
LINE=$(grep '^Fix the importer\. ' "$OUT")
if [[ ${#LINE} -eq 2017 ]]; then pass "keeps a long message whole"; else fail "keeps a long message whole"; fi
expect "$OUT" '^--- line 1, .*, typed, 2 tool calls after$' "counts the tool calls after an input"
expect "$OUT" '^/compact keep the plan$' "keeps a slash command with its arguments"
expect "$OUT" '^see this screenshot$' "reads a message with an attachment"
expect "$OUT" '^also check the log$' "reads a message sent while the agent worked"
expect "$OUT" '^Which build\? → the second$' "reads a question prompt answer"
expect "$OUT" '^Which region\? → eu$' "reads every answer in a question prompt"
expect "$OUT" 'The importer read the wrong column' "keeps the summary's errors"
expect "$OUT" '^5\. Pending Tasks:$' "keeps the sections after a left-out one"
expect "$OUT" '^2\. Files and Code Sections: \[left out: [0-9]+ characters\]$' "leaves out the file and code listing"
expect "$OUT" '^4\. All user messages: \[left out: [0-9]+ characters\]$' "leaves out the summary's copy of the messages"
for absent in 'a notice' 'importer\.py' 'tool output' 'skill body' 'subagent report' 'task-notification' 'started by another session' 'a subagent prompt'; do
  refute "$OUT" "$absent" "leaves out: $absent"
done

printf '{"type":"assistant","message":{"content":[]}}\n' >"$TMP_ROOT/empty.jsonl"
python3 "$SCRIPT" "$TMP_ROOT/empty.jsonl" >/dev/null 2>&1
if [[ $? -eq 2 ]]; then pass "exits 2 with no user record"; else fail "exits 2 with no user record"; fi
python3 "$SCRIPT" "$TMP_ROOT/missing.jsonl" >/dev/null 2>&1
if [[ $? -eq 2 ]]; then pass "exits 2 for a missing file"; else fail "exits 2 for a missing file"; fi

printf '1..%s\n' "$((PASS_COUNT + FAIL_COUNT))"
[[ $FAIL_COUNT -eq 0 ]]

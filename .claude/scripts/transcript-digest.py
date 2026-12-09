#!/usr/bin/env python3
"""Print what a Claude Code session transcript holds for a checkpoint or handoff after a compaction.

Usage: python3 .claude/scripts/transcript-digest.py <transcript.jsonl>

Prints every compaction summary without its file and code listing and its copy of the user's messages, then every
input the user sent, whole and in order, with its transcript line, time, channel and the number of tool calls that
followed it. Channels: typed, with an attachment, sent while the agent was working, and answered in a question
prompt, counted per answer. Tool results, reminders, notifications, subagent hand-backs, skill bodies and turns
another session started are left out. Read-only. Exit 0 on success, 2 when the file cannot be read or holds no user
record.
"""

import json
import re
import sys

CHANNELS = ("typed", "attachment", "queued", "prompt")
LABELS = {
    "typed": "typed",
    "attachment": "with an attachment",
    "queued": "sent while the agent worked",
    "prompt": "answered in a question prompt",
}
NOT_USER = (
    "<task-notification>",
    "<local-command",
    "<bash-",
    "<agent-message",
    "<side-sessions-event",
    "<ci-monitor-event",
    "Caveat:",
    "This session is being continued",
    "[Request interrupted",
)
REMINDER = re.compile(r"<system-reminder>.*?</system-reminder>", re.S)
SECTION = re.compile(r"^(?:#+ *)?\d+\. +[A-Z][^\n]*:[ \t]*$", re.M)
# Git holds the files and code; the user inputs below hold the user's messages whole.
LEFT_OUT = re.compile(r"\d+\. +(Files and Code|All user messages)")


def human(origin):
    kind = origin.get("kind") if isinstance(origin, dict) else origin
    return kind in (None, "human")


def clean(blocks):
    kept = []
    for raw in blocks:
        text = REMINDER.sub("", raw or "").strip()
        if not text:
            continue
        command = re.search(r"<command-name>([^<]*)</command-name>", text)
        if command:
            args = re.search(r"<command-args>(.*?)</command-args>", text, re.S)
            args = args.group(1).strip() if args else ""
            kept.append(f"{command.group(1)} {args}".strip())
        elif not text.startswith("<command-message>") and not text.startswith(NOT_USER):
            kept.append(text)
    return "\n\n".join(kept)


def texts(content):
    if isinstance(content, str):
        return [content]
    if isinstance(content, list):
        return [b.get("text", "") for b in content if isinstance(b, dict) and b.get("type") == "text"]
    return []


def has_file(content):
    return isinstance(content, list) and any(isinstance(b, dict) and b.get("type") in ("image", "document") for b in content)


def summary_text(content):
    text = REMINDER.sub("", content if isinstance(content, str) else "\n".join(texts(content)))
    heads = list(SECTION.finditer(text))
    kept, at = [], 0
    for n, head in enumerate(heads):
        if not LEFT_OUT.search(head.group(0)):
            continue
        end = heads[n + 1].start() if n + 1 < len(heads) else len(text)
        kept.append(text[at : head.start()])
        kept.append(f"{head.group(0).strip()} [left out: {end - head.end()} characters]\n\n")
        at = end
    kept.append(text[at:])
    return "".join(kept).strip()


def user_input(rec):
    """(channel, text, count) for a record the user sent, or None; count is the number of answers in a prompt."""
    if rec.get("isSidechain"):
        return None
    if rec.get("type") == "attachment":
        att = rec.get("attachment") or {}
        if att.get("type") != "queued_command" or not human(att.get("origin")):
            return None
        prompt = att.get("prompt")
        text = clean(texts(prompt))
        return ("queued", text, 1) if text else None
    if rec.get("type") != "user" or rec.get("isMeta") or rec.get("isCompactSummary"):
        return None
    result = rec.get("toolUseResult")
    if isinstance(result, dict) and isinstance(result.get("answers"), dict):
        answers = [f"{q} → {a}" for q, a in result["answers"].items() if isinstance(a, str) and a.strip()]
        return ("prompt", "\n".join(answers), len(answers)) if answers else None
    if result is not None or not human(rec.get("origin")) or rec.get("turnOrigin") not in (None, "human"):
        return None
    content = (rec.get("message") or {}).get("content")
    if isinstance(content, list) and any(isinstance(b, dict) and b.get("type") == "tool_result" for b in content):
        return None
    text = clean(texts(content))
    if has_file(content):
        return ("attachment", text or "[an image or document with no text]", 1)
    return ("typed", text, 1) if text else None


def tool_calls(rec):
    if rec.get("type") != "assistant" or rec.get("isSidechain"):
        return 0
    content = (rec.get("message") or {}).get("content")
    return sum(1 for b in content if isinstance(b, dict) and b.get("type") == "tool_use") if isinstance(content, list) else 0


def main(argv):
    if len(argv) != 2:
        print(__doc__.strip(), file=sys.stderr)
        return 2
    try:
        lines = open(argv[1], encoding="utf-8").read().splitlines()
    except OSError as err:
        print(f"cannot read {argv[1]}: {err}", file=sys.stderr)
        return 2
    summaries, inputs, users, unreadable = [], [], 0, 0
    for number, line in enumerate(lines, 1):
        try:
            rec = json.loads(line)
        except ValueError:
            unreadable += 1
            continue
        if not isinstance(rec, dict):
            continue
        users += rec.get("type") == "user"
        if rec.get("isCompactSummary"):
            summaries.append((number, rec.get("timestamp", ""), summary_text((rec.get("message") or {}).get("content"))))
            continue
        found = user_input(rec)
        if found:
            inputs.append([number, rec.get("timestamp", ""), found[0], found[1], 0, found[2]])
        elif inputs:
            inputs[-1][4] += tool_calls(rec)
    if not users:
        print(f"no user record found in {argv[1]}; read the transcript by hand", file=sys.stderr)
        return 2
    counts = {c: sum(i[5] for i in inputs if i[2] == c) for c in CHANNELS}
    print(f"transcript: {argv[1]}")
    print(f"compactions: {len(summaries)}")
    print(f"user inputs: {sum(counts.values())} ({', '.join(f'{counts[c]} {LABELS[c]}' for c in CHANNELS)})")
    if unreadable:
        print(f"unreadable lines skipped: {unreadable}")
    for n, (number, ts, text) in enumerate(summaries, 1):
        print(f"\n=== compaction summary {n} of {len(summaries)}, line {number}, {ts}\n{text}")
    print("\n=== user inputs")
    for number, ts, channel, text, calls, _ in inputs:
        print(f"\n--- line {number}, {ts}, {LABELS[channel]}, {calls} tool calls after\n{text}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))

# Transcript Recovery

After a compaction, the conversation in view is a summary that loses what the user said and what the session found out before it. Checkpoint reads the transcript instead.

1. Run `python3 .claude/scripts/transcript-digest.py <transcript>` on the transcript the compaction summary names, even when the session continued in a newer file, and read its whole output. It prints every compaction summary without the file listing, then every input the user sent, whole, with its channel and time, and a count for each channel.
2. Use every summary, not only the latest. Go through their errors and problem-solving parts: an item that a task, spec or document already holds needs nothing more, and each other item is a fact to judge.
3. A summary points to a fact. Confirm it in the task records, the repository or the transcript before relying on it.

When `python3` is missing or the script fails, extract the same with a bounded command and keep each message whole. The user's inputs are in four places: user records whose content is text; user records whose content also holds an image or document block; `attachment` records of type `queued_command` whose `origin.kind` is `human` or absent, sent while the agent was working; and answers to question prompts in a tool result's `toolUseResult.answers`. Compaction summaries are user records with `isCompactSummary`. When no transcript can be read, say so in the report.

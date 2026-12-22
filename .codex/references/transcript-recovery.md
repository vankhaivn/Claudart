# Transcript Recovery

After a compaction, the conversation in view is a summary that loses what the user said and what the session found out before it. Checkpoint reads the transcript instead, when the runtime keeps a readable one.

1. Extract every message the user sent with a bounded command, each whole and with its time; never read the whole file. Leave out only pasted blocks. Include what a transcript stores apart from ordinary messages: answers given through question prompts, messages with an attachment, and messages sent while the agent was working. Count the messages of each kind and the summaries for the report.
2. Read every compaction summary the transcript keeps, not only the latest. Go through their errors and problem-solving parts: an item that a task, spec or document already holds needs nothing more, and each other item is a fact to judge.
3. A summary points to a fact. Confirm it in the task records, the repository or the transcript before relying on it.

When no transcript can be read, say so in the report.

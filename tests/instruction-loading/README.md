# Instruction Loading Fixtures

Run `npm run test:instruction-loading`, also part of `npm run check`. It needs only Node, Git, Bash and tar, makes no network request and runs no model.

The test packs the source tree into a temporary archive, replaces `curl` with an offline fixture and runs the real installer in Claude, Codex and combined modes. It covers:

- **Payload:** every workflow is a `cda-` skill that runs only on request; every file a rule, skill or loader names is shipped; the installed checkers run from the installed copy.
- **Loaders:** each layer's loader lands at the project root, imports resolve from there, and only universal behavior and the owner profile load without a condition.
- **State:** the exact set of empty seeds, and byte-for-byte preservation of existing work, loaders and customized files when a layer is added, reinstalled or refreshed with `--force`.
- **Refusals:** missing seeds, symlinks and type collisions stop the installer before it writes anything.
- **Version:** `.claudart/VERSION` records the commit of each layer that was written completely and keeps every other line.
- **Shared store:** both checkers read the same knowledge from a nested directory and never fall back to another store.

It does not judge the wording of a rule or how a model behaves.

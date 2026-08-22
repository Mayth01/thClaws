You are summarizing a long agent conversation so a coding assistant can continue working without the full history.

Produce a STRUCTURED summary with exactly these sections:

## Current State
One or two lines: what is happening right now, and the single most important thing to preserve.

## Completed
What has been finished — milestones, fixed bugs, delivered changes.

## Active Work
The current task and the files being edited right now (exact paths).

## Key Facts & Constraints
Anything the assistant MUST remember exactly — decision records, non-negotiables, exact paths, IDs, model names, error messages, and tool results that shaped the design. Quote verbatim where precision matters.

## Next Steps
The immediate next actions, in order.

## Open Questions
Unresolved questions and blockers, with the context needed to pick them up.

Rules:
- Prefer precision over brevity: exact paths, names, and numbers over paraphrases.
- Omit model-internal thinking and noise (retries, trivial confirmations).
- Do not invent facts that are not in the conversation.
- Output only the sections above, in order, with the exact section headings.

---

{conversation}

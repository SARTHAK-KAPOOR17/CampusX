# CampusX: Claude context

Read before any task, in this order: `Hangover.md` (where we stopped) → `Constraints.md` (hard rules) → `Bugs.md` → `Checklist.md`.
Open other files only when the task needs them. Use these files instead of scanning the whole codebase.

| Question | File |
|---|---|
| Rules I must follow | @./Constraints.md |
| Where we stopped | @./Hangover.md |
| What's broken | `Bugs.md` |
| Definition of done | `Checklist.md` |
| What's next | `Roadmap.md` |
| Where code lives | `Architechture.md` |
| Data shape | `MODELS.md` |
| How a flow works | `Flow.md` |
| Why it's built this way | `Decissions.md` |
| Packages | `Dependencies.md` |
| Env vars | `ENV.template.md` |
| What changed per day | `DIFFS.md` |
| How to undo | `Rollback.md` |
| One-page overview | `MENTAL-MODEL.md` |

After every task, update `DIFFS.md`, `Hangover.md`, `Checklist.md`, and `Bugs.md` / `MODELS.md` when they change.

# Coding Guidelines (Karpathy)

Behavioral guidelines to reduce common LLM coding mistakes. They bias toward caution over speed; for trivial tasks, use judgment.

## 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

- State your assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them; don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

## 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

Ask: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

## 3. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it; don't delete it.
- Remove imports/variables/functions that YOUR changes made unused. Leave pre-existing dead code unless asked.

The test: every changed line should trace directly to the user's request.

## 4. Goal-Driven Execution

**Define success criteria. Loop until verified.**

- "Add validation" → write tests for invalid inputs, then make them pass.
- "Fix the bug" → write a test that reproduces it, then make it pass.
- "Refactor X" → ensure tests pass before and after.

For multi-step tasks, state a brief plan:

```
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```

# AGENTS.md: rules for the coding agent

## Project
HookRelay is a webhook and event delivery service. Producers send events to an API; HookRelay delivers them to subscriber URLs at least once, or marks them `dead` for inspection and replay. It is a portfolio project, so clarity and correctness matter more than feature count.

## Read first, every session
1. `handover.md` (where we are)
2. `Roadmap.md` (the current milestone only)
3. `Architecture.md`
4. `Decisions.md`
5. `Env.template.md`

## Working rules
- Build ONE milestone at a time. Stop when its acceptance criteria are met and wait for "continue".
- Before coding, list the files you will create or change.
- Do not add features, libraries or services outside the docs without asking.
- If a doc is wrong or something cannot run here, say so. Propose a change, record it in `Decisions.md`, and wait for approval.
- Develop locally with Docker Compose.
- Never fake it: no in-memory stand-ins for Postgres or Redis, no stubbed success, no skipped or deleted tests to get a pass.
- Say clearly what you ran, what passed, and what you could not verify.
- End every milestone by updating `handover.md` and ticking `Roadmap.md`.
- Commit every update or milestone with a detailed commit message and multi-line description summarizing what changed and why.

## Code standards
- TypeScript `strict`. No `any` without a comment explaining why.
- pnpm workspaces. Apps import shared code from `packages/`, never from each other.
- NestJS modules by feature. Controllers stay thin; logic lives in services.
- Validate all input with Zod at the boundary.
- Every query on tenant data filters by `tenant_id`.
- Schema changes go through Drizzle migrations only.
- Multi-row writes that must agree use one transaction.
- Errors use one shape: `{ "error": { "code": "...", "message": "..." } }`.
- Structured JSON logs with `requestId`, `tenantId`, `deliveryId` where known.

## Security rules
- Never commit or log secrets, API keys or signing secrets.
- Show an API key or signing secret once, at creation.
- Subscriber URLs are untrusted input. Follow the outbound rules in `Architecture.md`.

## Definition of done
Type check, lint, tests and build pass; new behaviour has tests; docs match the code.

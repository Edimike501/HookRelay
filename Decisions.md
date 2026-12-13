# Decisions

Add new records at the bottom. Do not rewrite an accepted one; supersede it.

| # | Decision | Why | Cost |
| --- | --- | --- | --- |
| 001 | PostgreSQL holds delivery state | Survives Redis loss; queryable history | Polling load on the database |
| 002 | At-least-once delivery | Exactly-once cannot be guaranteed over HTTP | Subscribers must deduplicate |
| 003 | Modular monolith with separate api and worker roles | Independent scaling without microservice overhead | Shared release cycle |
| 004 | Retry schedule in `next_attempt_at` | Long delays stay durable and visible | Relay latency up to one interval |
| 005 | Monorepo with pnpm workspaces | Shared types, signing and schema across apps | More tooling setup |
| 006 | Next.js dashboard, proxying to the API | Shows full-stack range; same-origin session cookie | A third process to run |
| 007 | Docker Compose for development, Testcontainers for integration tests | Reproducible setup and real dependencies | Docker required |

## Template
**NNN. Title** / Status / Context / Options / Decision / Consequences

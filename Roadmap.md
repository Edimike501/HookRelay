# Roadmap

One milestone at a time. A milestone is done only when every check passes.

## Phase 1: Foundation
- [ ] **M0 Workspace.** Monorepo, app shells, Docker Compose, config validation. *Check: one command starts everything; `/health` reports Postgres and Redis up.*
- [ ] **M1 Base.** Error format, logging, schema, migrations, Testcontainers, CI. *Check: clean database migrates; CI is green.*

## Phase 2: Ingest
- [ ] **M2 Accounts.** Register, login, API keys, endpoints. *Check: tenant A cannot see tenant B's data.*
- [ ] **M3 Events.** Ingest with idempotency and fan-out. *Check: 20 parallel requests with one key create one event; changed body gets 409.*

## Phase 3: Delivery
- [ ] **M4 Deliver.** Relay, worker, signing, outbound rules, test sink. *Check: sink verifies the signature; private addresses are blocked; two relays claim different rows.*
- [ ] **M5 Recover.** Retries, dead state, replay, sweeper. *Check: killing the worker mid-delivery or flushing Redis loses nothing.*

## Phase 4: Protection
- [ ] **M6 Limits.** Tenant rate limit, endpoint concurrency, payload cap. *Check: a slow endpoint does not delay healthy ones.*

## Phase 5: Visibility
- [ ] **M7 Dashboard.** Login, endpoints, deliveries, attempt history, replay. *Check: full flow works from the browser.*
- [ ] **M8 Observability.** Prometheus metrics and a Grafana dashboard: ingest rate, latency, outcomes, queue depth. *Check: values change under traffic.*

## Phase 6: Proof and ship
- [ ] **M9 Ship.** k6 scripts, production Dockerfiles, README with diagram and real load results, seeded demo, deployment. *Check: a stranger can try it in 5 minutes.*

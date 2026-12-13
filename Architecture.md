# Architecture

## Overview
A TypeScript monorepo. A NestJS API, a NestJS worker and a Next.js dashboard run as separate processes, sharing code through packages.

```
Producer -> Ingest API -> PostgreSQL (event + deliveries, one transaction)
                               |
                             Relay (claims due rows)
                               |
                          Redis / BullMQ
                               |
                            Workers -> Subscriber URL
                               |
                    succeeded | pending (retry) | dead
Dashboard -> API -> PostgreSQL
```

`apps/api` handles ingest and management. `apps/worker` runs the relay, sweeper and delivery. Each scales on its own.

**PostgreSQL is the source of truth. Redis only carries work and rate-limit counters.**

## Stack
pnpm workspaces, NestJS, Next.js, TypeScript, Drizzle, PostgreSQL, Redis, BullMQ, Zod, Jest, Testcontainers, Prometheus, Grafana, k6, Docker Compose, GitHub Actions.

NestJS needs decorator metadata. Compile with `tsc` or SWC, not plain esbuild or tsx.

## Layout
```
hookrelay/
  apps/
    api/         auth, api-keys, endpoints, events, deliveries
    worker/      relay, delivery, sweeper
    dashboard/   Next.js, proxies /v1 to the API
    sink/        fake subscriber that can fail or slow down
  packages/
    db/          schema and migrations
    contracts/   shared types and Zod schemas
    signing/     sign and verify
  load/          k6 scripts
  infra/         Prometheus and Grafana config
  docs/adr/
  docker-compose.yml
```

## Data model
All tables have `id` (UUID) and `created_at`.

| Table | Columns |
| --- | --- |
| tenants | name, rate_limit |
| users | tenant_id, email (unique), password_hash |
| api_keys | tenant_id, prefix, key_hash, revoked_at |
| endpoints | tenant_id, url, secret_encrypted, event_types[], status (active, paused, disabled) |
| events | tenant_id, type, payload, idempotency_key, request_hash |
| deliveries | tenant_id, event_id, endpoint_id, status, attempt_count, next_attempt_at, lease_token, locked_until |
| delivery_attempts | delivery_id, attempt_no, response_code, latency_ms, error |

Constraints: unique `events(tenant_id, idempotency_key)`, unique `deliveries(event_id, endpoint_id)`, index `deliveries(status, next_attempt_at)`.

## API
| Route | Auth | Purpose |
| --- | --- | --- |
| POST /v1/auth/register, /login, /logout | none / session | Dashboard account |
| POST, GET, DELETE /v1/api-keys | session | Manage keys |
| POST, GET, PATCH /v1/endpoints | session | Manage subscribers |
| POST /v1/events | API key | Accept event, 202 |
| GET /v1/deliveries, /v1/deliveries/:id | session | Inspect |
| POST /v1/deliveries/:id/replay | session | Replay `succeeded` or `dead` |
| GET /health, /metrics | none / protected | Operations |

`POST /v1/events` takes header `Idempotency-Key` and body `{ "type": "order.paid", "data": {} }`.

## Flows
**Ingest.** One transaction inserts the event and a `pending` delivery for each matching active endpoint. Same key and body returns the original event; same key with a different body returns 409.

**Relay.** Select due `pending` rows with `FOR UPDATE SKIP LOCKED`, skipping paused or disabled endpoints. Set `queued`, a new `lease_token` and `locked_until`; commit; publish job `{deliveryId}-{leaseToken}` with BullMQ `attempts: 1`.

**Worker.** Move `queued` to `in_flight` only if the lease token matches, and renew the lease. Send, then save the attempt and new status in one transaction, again guarded by the token. A stale job does nothing.

**Sweeper.** Return `queued` or `in_flight` rows with expired leases to `pending`.

**Retries.** Non-2xx or timeout: wait about 1m, 5m, 30m, 2h, 8h, with jitter. After 6 attempts, `dead`. A 410 marks the delivery `dead` and disables the endpoint. Replay resets the retry count but keeps the history.

**Signing.** Headers `webhook-id` (delivery id), `webhook-timestamp` (seconds) and `webhook-signature` (`v1,` + base64 HMAC-SHA256 of `id.timestamp.body`). Sign the exact bytes sent.

**Rate limits.** Redis token bucket per tenant on ingest (429 with `Retry-After`) and a concurrency cap per endpoint. A throttled delivery is rescheduled without using an attempt.

## Outbound rules (SSRF protection)
HTTPS only (the development flag also allows HTTP to the local sink). Resolve DNS, reject loopback, private, link-local and metadata addresses (IPv4 and IPv6), and connect to the checked address. No redirects. Enforce timeout and response size cap. `ALLOW_PRIVATE_TARGETS` relaxes this in development only.

## Running it
`docker compose up` starts PostgreSQL, Redis, Prometheus and Grafana. Apps run with `pnpm dev`; production images are built per app. A hosted worker must run continuously, not only while handling requests.

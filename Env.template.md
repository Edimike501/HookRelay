# Environment template

Put real values in a local `.env` (git-ignored). Never paste them into chat or commit them. The agent must also generate `.env.example` with these names.

```bash
# App
NODE_ENV=development
API_PORT=3000
DASHBOARD_PORT=3001
SINK_PORT=3002
WORKER_METRICS_PORT=9100
API_INTERNAL_URL=http://localhost:3000   # dashboard proxies to this

# PostgreSQL and Redis (from docker-compose)
DATABASE_URL=postgresql://hookrelay:hookrelay@localhost:5432/hookrelay
REDIS_URL=redis://localhost:6379      # server runs with maxmemory-policy noeviction

# Secrets: generate each with  openssl rand -base64 32
ENCRYPTION_KEY=             # 32 bytes, encrypts endpoint signing secrets
API_KEY_PEPPER=
SESSION_SECRET=

# Delivery
DELIVERY_TIMEOUT_MS=10000
MAX_ATTEMPTS=6
LEASE_SECONDS=60
RELAY_INTERVAL_MS=1000
RELAY_BATCH_SIZE=50
WORKER_CONCURRENCY=10
ENDPOINT_CONCURRENCY=3
MAX_RESPONSE_BYTES=65536

# Limits
MAX_PAYLOAD_BYTES=262144
INGEST_RATE_PER_MINUTE=600

# Development only (must be false in production)
ALLOW_PRIVATE_TARGETS=false
```

The app must validate these at startup and exit with a clear message if one is missing or invalid. It must refuse to start in production if `ALLOW_PRIVATE_TARGETS` is true.

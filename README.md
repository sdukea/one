# ONE

**Your next idea can wait.** ONE is a commitment system for people who build software: one active project, a definition of done, a safe place for every other idea, and an honest question before you quit.

## Run it

You need Node 22 or later and Docker.

```bash
npm install
```

```bash
npm run db:start
```

```bash
npm run env:local
```

```bash
npm run dev
```

Open http://localhost:3000. Emails sent locally arrive at http://127.0.0.1:54324.

## Check it

| Command | What it does |
|---|---|
| `npm run typecheck`, `npm run lint` | Static checks |
| `npm test` | Unit tests |
| `npm run test:integration` | Rules, races and isolation against real local Postgres |
| `npm run build && npm run test:e2e` | Browser tests against the production build |

Run integration and browser tests one after the other: they share a database.

## Read about it

- [Deploying](docs/DEPLOYMENT.md)
- [System design](docs/architecture/SYSTEM_DESIGN.md), [database](docs/architecture/DATABASE_DESIGN.md), [API](docs/architecture/API_DESIGN.md), [security](docs/architecture/SECURITY.md), [scalability](docs/architecture/SCALABILITY.md), [trade-offs](docs/architecture/TRADEOFFS.md)
- [Decisions](docs/decisions/ADR.md) and [metrics](docs/product/METRICS.md)
- [Codebase walkthrough](docs/learning/CODEBASE_WALKTHROUGH.md) and [engineering guide](docs/learning/ENGINEERING_GUIDE.md)

Mona Sans is used under the SIL Open Font License (`src/assets/MONA-SANS-LICENSE.txt`).

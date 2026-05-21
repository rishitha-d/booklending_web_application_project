# Copy into PowerPoint (via Mermaid live editor) or use Excalidraw file

## Option A — Excalidraw (recommended)

1. Open https://excalidraw.com
2. Menu → **Open** → choose `booklending-architecture.excalidraw`
3. **Export image** → PNG → insert into PowerPoint

## Option B — Mermaid (paste at https://mermaid.live → Export PNG)

```mermaid
flowchart TB
    subgraph Client["Browser — React :5173"]
        UI[Login / Admin / User UI]
        SOC[Socket.io client]
    end

    subgraph Server["Node.js — Express :5000"]
        API[REST API + JWT]
        SIO[Socket.io server]
        LISTEN[PostgreSQL LISTEN]
    end

    subgraph DB["PostgreSQL — booklending"]
        T[(users · books · borrowings · activity_log)]
        TRG[Triggers → pg_notify]
    end

    PG[pgAdmin — Direct SQL Demo]

    UI -->|① HTTP REST| API
    API -->|read/write| T
    PG -->|② UPDATE / INSERT| T
    T --> TRG
    TRG -->|③ NOTIFY books_changed| LISTEN
    LISTEN --> SIO
    SIO -->|④ push event| SOC
    SOC --> UI

    style Client fill:#f5e8f2,stroke:#9b1b6e
    style Server fill:#d0ebff,stroke:#1971c2
    style DB fill:#fff3bf,stroke:#e67700
```

## Live demo script (one slide bullet)

1. Open app in browser (Live updates badge on)
2. Run in pgAdmin: `UPDATE books SET available_quantity = 99 WHERE title = '1984';`
3. Table updates without F5

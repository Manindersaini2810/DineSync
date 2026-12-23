# DineSync

A restaurant management and QR ordering system built around two core problems: **fake order detection** and **reliable cloud sync**.

## Status overview

| Area | Status | Notes |
| --- | --- | --- |
| Owner Overview Dashboard (`frontend/`) | **Built** | React 18, Vite, Tailwind CSS 3, shadcn/ui, Recharts, GSAP, Locomotive Scroll v5, Three.js |
| Fraud review queue (UI + simulated decisions) | **Built** | Holds `DS-1042` (`82/100`), updates counts and alerts |
| Simulated cloud sync queue (idempotency keys) | **Built** | `online`/`offline` listeners, `Pending sync` / `Syncing`, single-apply replay |
| 2D & 3D dining floor filtering | **Built** | Click any table to filter Recent Orders, with WebGL fallback |
| Other sidebar modules (Orders, Kitchen, POS, etc.) | **Planned** | Routed to `ComingSoon` placeholder screen |
| Customer QR web app | **Planned** | Guest ordering UI |
| Express + MongoDB + Socket.IO backend | **Planned** | `dashboardService.js` is the single async seam ready for API calls |
| Razorpay webhook + SMS OTP provider | **Planned** | Server-side verification |

## System architecture

```mermaid
flowchart TB
  C["Customer QR web app (Planned)"] --> API
  O["Owner Overview Dashboard (Built)"] --> SVC["dashboardService.js (Built)"]
  SVC -. "swap mock data for REST" .-> API
  K["Kitchen display (Planned)"] <--> WS["Socket.IO (Planned)"]

  subgraph Server["Express modular monolith (Planned)"]
    API["REST API"] --> ORD["Order service"]
    ORD --> FR["Fraud service"]
    ORD --> PAY["Payment service"]
    API --> SY["Sync service"]
    SY --> ORD
    ORD --> WS
  end

  ORD --> DB[("MongoDB Atlas (Planned)")]
  FR --> DB
  PAY <--> RZ["Razorpay (Planned)"]
  FR --> OTP["OTP provider (Planned)"]
```

## Fake order detection

No single signal proves fraud—indoor GPS drifts and can be spoofed—so signals are combined into a composite risk score.

```mermaid
flowchart TD
  A["Order submitted"] --> B{"Valid table QR token?"}
  B -- No --> X["Reject"]
  B -- Yes --> S["Score GPS mismatch, repeat attempts, OTP & request rate"]
  S --> R{"Risk level"}
  R -- "Low (<40)" --> OK["Accept"]
  R -- "Medium (40-69)" --> P{"OTP verified?"}
  P -- Yes --> OK
  P -- No --> H
  R -- "High (70+)" --> H["Hold for owner review (Built in Overview)"]
  H -- "Approve (Built)" --> OK
  H -- "Reject (Built)" --> X
  OK --> KD["Send to kitchen (Planned KDS)"]
```

## Cloud sync

When the connection drops, owner decisions are queued locally with an idempotency key and replayed once on reconnect. In the current frontend, `useSyncQueue.js` simulates this using `localStorage` and browser `online`/`offline` events; moving to the backend swaps in IndexedDB and server-side key lookup.

```mermaid
sequenceDiagram
  participant U as Owner UI (Built)
  participant Q as Local queue / IndexedDB (Simulated)
  participant S as Express API (Planned)
  participant DB as MongoDB (Planned)

  U->>Q: Queue decision with idempotencyKey
  Note over U,Q: Shows "Pending sync"
  Q->>S: Replay when back online ("Syncing")
  S->>DB: Check idempotencyKey
  alt New key
    S->>DB: Apply decision once & save
  else Key already applied
    DB-->>S: Return existing result (no duplicate)
  end
  S-->>Q: Acknowledge
  Q-->>U: Show "Synced"
```

## Running the frontend

```bash
cd frontend
npm install
npm run dev
npm run build
```

See [frontend/package.json](frontend/package.json) for pinned dependencies and [frontend/src/services/dashboardService.js](frontend/src/services/dashboardService.js) for the async data boundary.

# DineSync

A restaurant QR ordering system designed around two problems: **fake orders** and **unreliable internet**.


## How it works
A guest scans the table's QR code, browses the menu and orders. The server validates the order and checks its risk. Accepted orders reach the kitchen live, and the owner manages billing, reviews and sales from a dashboard.

## System architecture
```mermaid
flowchart TB
  C[Customer QR web app] --> API
  O[Owner and staff dashboard] --> API
  K[Kitchen display] <--> WS[Socket.IO]
  subgraph Server[Express modular monolith]
    API[REST API] --> ORD[Order service]
    ORD --> FR[Fraud service]
    ORD --> PAY[Payment service]
    API --> SY[Sync service]
    SY --> ORD
    ORD --> WS
  end
  ORD --> DB[(MongoDB Atlas)]
  FR --> DB
  PAY <--> RZ[Razorpay]
  FR --> OTP[OTP provider]
```

## Fake order detection
No single signal proves fraud. Indoor GPS is inaccurate and can be spoofed, so signals are combined into a risk score.

```mermaid
flowchart TD
  A[Order submitted] --> B{Valid table QR token?}
  B -- No --> X[Reject]
  B -- Yes --> S[Score GPS distance and accuracy, repeat attempts, request rate]
  S --> R{Risk level}
  R -- Low --> OK[Accept]
  R -- Medium --> P{OTP verified?}
  P -- Yes --> OK
  P -- No --> H
  R -- High --> H[Hold for owner review]
  H -- Approve --> OK
  H -- Reject --> X
  OK --> KD[Send to kitchen]
```

## Cloud sync
If the connection drops, permitted operations are queued on the device and retried later. An idempotency key stops a retry from creating a duplicate order.

```mermaid
sequenceDiagram
  participant D as Device
  participant Q as IndexedDB queue
  participant S as Server
  participant DB as MongoDB
  D->>Q: Save order with idempotency key
  Note over D: Shows "Pending sync"
  Q->>S: Retry when back online
  S->>DB: Look up key
  alt New key
    S->>DB: Validate and save order
  else Key already used
    DB-->>S: Return existing order
  end
  S-->>Q: Acknowledge
  Q-->>D: Show server status
```
A queued order never reaches the kitchen until the server acknowledges it. Synced orders pass the same fraud checks.

## Order lifecycle
```mermaid
stateDiagram-v2
  [*] --> Submitted
  Submitted --> Held: risky
  Submitted --> Accepted: passes checks
  Submitted --> Rejected: invalid
  Held --> Accepted: approved
  Held --> Rejected: declined
  Accepted --> Preparing
  Preparing --> Ready
  Ready --> Served
  Served --> [*]
```

## Data model
```mermaid
erDiagram
  RESTAURANT ||--o{ TABLE : has
  RESTAURANT ||--o{ MENU_ITEM : offers
  RESTAURANT ||--o{ USER : employs
  TABLE ||--o{ ORDER : receives
  ORDER }o--o{ MENU_ITEM : contains
  ORDER ||--o| FRAUD_LOG : assessed_by
  ORDER ||--o{ PAYMENT : paid_by
```

## Tech stack
React, Vite, Tailwind CSS, shadcn/ui, Node.js, Express, MongoDB, Socket.IO, JWT, IndexedDB, service worker and Razorpay test mode.

## Security
Prices and totals are recalculated on the server, OTPs are hashed and expire, payments are verified by webhook, and location data is collected only as needed.
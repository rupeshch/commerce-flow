# Order workflow — online and COD

Status: Proposed | Work item: CF-001

```mermaid
sequenceDiagram
 actor C as Customer
 participant O as Order service
 participant I as Inventory service
 participant P as Payment service
 participant B as Broker
 C->>O: Checkout with idempotency key
 Note over O: Validate price, address and eligibility, then persist pending order and outbox
 O-->>C: Accepted, order ID
 O->>B: Reserve inventory command
 B->>I: Reserve inventory
 I->>B: Reservation outcome
 B->>O: Inventory reserved or rejected
 alt Reservation rejected
 O->>O: Reject order
 else Reservation accepted
 alt Online payment
 O->>B: Request payment
 B->>P: Process payment
 P->>B: Payment outcome
 B->>O: Payment outcome
 else COD
 O->>O: Verify COD eligibility, record unpaid obligation
 end
 alt Successful payment or eligible COD and valid allocation
 O->>B: Commit allocation command
 B->>I: Commit allocation if still valid
 I->>B: Allocation outcome
 B->>O: Allocation outcome
 O->>O: Confirm only after successful allocation commit
 O->>B: OrderConfirmed if confirmed
 else Definitive failure
 O->>B: Release allocation command
 O->>O: Cancel or reject
 else Uncertain payment outcome
 O->>O: Reconcile before deciding outcome
 end
 end
```

The diagram abstracts broker acknowledgments and outbox relays. Each durable state change and outgoing message is committed atomically to the owning database; delivery is at least once. Consumers deduplicate and enforce state transitions. An allocation committed for fulfillment remains reserved until dispatch consumes it; it no longer follows checkout reservation expiry. If allocation commit fails after payment succeeds, initiate idempotent refund or authorized reconciliation; never confirm without allocation. Late payment success after cancellation requires reconciliation and refund or authorized recovery. COD collection and remittance are separate from delivery. Cancellation, dispatch and returns require their own transition and concurrency rules. Reservation duration and COD policy are open decisions. Initial allocation is one warehouse per order.

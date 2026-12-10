# C4 Level 1 — System context

Status: Proposed | Work item: CF-001

CommerceFlow serves one retailer selling physical goods in India, in INR, with multiple warehouses and online/COD payments.

```mermaid
flowchart TD
 C[Customer] -->|Browse, buy, track, return| CF[CommerceFlow]
 A[Administrator] -->|Manage commerce| CF
 W[Warehouse operator] -->|Stock and fulfillment| CF
 S[Support agent] -->|Authorized support| CF
 F[Finance operator] -->|Reconciliation and refunds| CF
 X[External API client] -->|Versioned APIs| CF
 CF -->|Payments and refunds| P[Payment provider]
 CF -->|Shipping and COD outcomes| H[Shipping provider]
 CF -->|Notifications| E[Email provider]
 CF -->|AI inference, later| L[LLM provider]
```

Payment and shipping providers are simulated initially. Real integrations and external API access are deferred. Identity infrastructure is inside the system boundary in the local target design. Finance access is permission-controlled. See BR-001 through BR-010 in the business requirements.

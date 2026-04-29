# Dorm Marketplace PRD

## 1. Scope Cut
- Payments
  - Payment gateways and transaction flows are scope creep for a Day 1 MVP.
- Live chat
  - Real-time messaging adds infrastructure and is not required for an in-person handoff marketplace demo.
- Delivery/shipping tracking
  - Tracking logistics is beyond the core local claim/handoff experience.

## 2. MVP Features
- List an item
- View available items
- Claim and resolve an item handoff

## 3. Acceptance Criteria
- Given an available item, when a student claims it, then the item becomes claimed and stores the claimant.
- Given an item already claimed or sold, when another student attempts to claim it, then the claim is blocked.
- Given an active claim, when the claim expires, then the item returns to available state and the expiry is logged.

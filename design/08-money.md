
### Room for another job (client call 2026-11-26, 37:22; built 2026-11-28)
The Money page opens with **Room for another job**, per currency (`money/room.ts`, `ui/money/Room.tsx`):
- **The parts:** in hand (balance less payouts on their way and releases not yet confirmed), coming in (held for you or being sent),
  and still to pay in (your unfunded jobs).
- **Room:** in hand + coming in − to pay in. "Today" is in hand − to pay in.
- **What lands next:** up to three payments, each with its job, what it waits on and its due date.
- **`fits(price)`:** says whether a job fits now, once the money lands, or not.

It is a read only: nothing is lent and nothing moves. Funding a job from money still coming in waits on a decision, because every
release pays out at once and diverting part of a payout changes where client money goes.

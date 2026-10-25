-- 0055_hold_payer_sent · The payer says the transfer is on its way (2026-10-25). A bank transfer or USDC hold had a reference and nothing
-- else: Pantara could not tell "not sent yet" from "sent, not arrived", so Money and the job said different things. A claim, never money:
-- the hold stays pending until an operator confirms it arrived.
alter table holds add column payer_sent_at timestamptz null;

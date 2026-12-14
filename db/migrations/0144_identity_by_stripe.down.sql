-- The checks the backfill recorded stay: they are true (Stripe did check those people).
alter table identity_checks drop column needs_review;

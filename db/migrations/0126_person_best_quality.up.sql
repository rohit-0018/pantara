-- 0126 · owner 2026-12-05: Best quality follows the account, not the browser (testers share one login); on by default (client 2026-12-02)
alter table persons add column best_quality boolean not null default true;

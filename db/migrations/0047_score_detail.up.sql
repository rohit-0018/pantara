-- 0047_score_detail · what others read of the Trust Score (client call 2026-10-19, item 10): 'full' shows the score with how it is made
-- (its four parts and every change), 'score' shows the figure alone. The company always reads its own in full. Who reads the figure at
-- all stays score_audience.
alter table companies add column score_detail text not null default 'full' check (score_detail in ('full', 'score'));

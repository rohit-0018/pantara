-- 0111_hidden_badges · a company chooses which of its earned badges others see (client call 2026-11-26, 41:14: "you should be able to edit
-- your badges"): verified, its plan, accredited raiser, its Race face. The investor badge keeps its own switch (show_investor_badge, 0091).
-- Hidden means not drawn on its record or on the Wire for others; the badge is still earned and comes back when shown again.
alter table companies add column hidden_badges text[] not null default '{}' check (hidden_badges <@ array['verified', 'plan', 'raiser', 'race']::text[]);

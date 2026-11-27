-- 0095_investor_doors · societies for investors (Pantara-Capital-Tab.pdf "Societies for investors"; Financial Incentivisations Part 1):
-- a door for Investor and Investor Pro members, and one for Investor Pro only. No society pools money: only membership goes through one.
insert into door_kinds (kind, evaluator, description) values
  ('investors', 'investors', 'Admitted at once when the company is on the Investor or Investor Pro plan.'),
  ('investors_pro', 'investors_pro', 'Admitted at once when the company is on the Investor Pro plan.');

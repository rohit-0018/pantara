-- ─── ROUND 22 · E4 · THE TWO FIELDS A MEMBER SETS AND THE DOOR DOES NOT ASK ─
--
-- ⛔ `E3`'s RULING PUT BOTH OF THESE IN `in-product`, WITH THEIR MOMENT NAMED:
--    *"your own profile"* — and `jurisdiction` carries its own sentence,
--    *"it decides which contracts you can be party to"*, which is why it is a
--    question and not a guess.
-- ⚑ Nullable like every column `0006` added: a null means "ask the record", and
--    for a member the record never had it means the honest empty value.
alter table members add column if not exists location      text;
alter table members add column if not exists jurisdiction  text;

-- ─── ROUND 21 · D7 · A COUNT THIS PRODUCT SHOWS IS A COUNT IT CAN DEFEND ────
--
-- ⛔ `D3` CREATED THIS TABLE AND SEEDED ITS 1,086 PAIRS BECAUSE ITS OWN EXIT
--    CONDITION NEEDED THEM — `post.likes` drives `liked`, the visible tally and
--    every reply row's count. **It deliberately left the uniqueness and the
--    referential action to this row, and neither may claim the other's half.**
--
-- ⛔ ONE MEMBER COUNTS ONCE, AND IT IS THE PRODUCT'S OWN SENTENCE ABOUT ITSELF.
--    `types.ts` says it in a comment on `Post.likes` — "handles — one member
--    counts once" — and until this index existed the only thing enforcing it was
--    that a generator wrote every row. *The day a human presses a button twice,
--    a comment is not a constraint.*
create unique index if not exists post_likes_pair on post_likes (post_id, member_id);

-- ⛔ AND THE REFERENTIAL ACTION IS STATED RATHER THAN DEFAULTED — `D2` RULED IT
--    AND THIS IS WHERE IT IS SPENT. *The product says on screen that a member's
--    rows are never deleted, so a CASCADE would contradict the product: it would
--    make deleting a member silently delete the evidence that they were ever
--    here.* **RESTRICT means the database refuses, loudly, and the refusal is
--    the fail-drive `D2` routed to this row.**
alter table post_likes drop constraint post_likes_post_id_fkey;
alter table post_likes add  constraint post_likes_post_id_fkey
  foreign key (post_id) references posts(id) on delete restrict;
alter table post_likes drop constraint post_likes_member_id_fkey;
alter table post_likes add  constraint post_likes_member_id_fkey
  foreign key (member_id) references members(id) on delete restrict;

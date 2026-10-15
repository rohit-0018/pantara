-- 0012_assistant_screen · a conversation remembers the screen it started from, so follow-ups stay about that page.
alter table assistant_threads add column screen text null;

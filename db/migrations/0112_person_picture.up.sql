-- 0112_person_picture · a person picks their profile picture (client call 2026-11-26, 41:14: "the default profile pictures, the premium
-- profile pictures, just like you have on House, and then the limited edition profile pictures ... the ones you get on Race"): one of the
-- drawn designs, kept by name; null keeps the initials.
alter table persons add column picture text null check (picture is null or picture ~ '^(default:[0-7]|house:[0-5]|race:(Iron|Verdigris|Gold))$');

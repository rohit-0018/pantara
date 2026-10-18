-- 0025_hand_on_consent · a hand-on needs the receiving company's yes as well as the poster's (gap P2-11, SPEC §A job · 7).
-- 'proposed' (holder asks) → 'poster_agreed' (poster says yes; the receiver is asked) → 'agreed' (receiver accepts; the holder changes).
-- 'declined' is the receiver's no. 'agreed' keeps its meaning for rows already written: the job changed hands.
alter table hand_ons drop constraint if exists hand_ons_state_check;
alter table hand_ons add constraint hand_ons_state_check check (state in ('proposed', 'poster_agreed', 'agreed', 'refused', 'declined', 'withdrawn'));
alter table hand_ons add column answered_by uuid null references persons(id);
alter table hand_ons add column answered_at timestamptz null;

-- 0052_session_place · Sessions and devices can say where a device is from its own location, not only the network's country (Rohit,
-- 2026-10-22: "GPS location if possible"). Only when the browser has granted location to Pantara, and only rounded to two decimals
-- (about a kilometre): a person's exact position is never kept. The person can take it off again; ending the session ends it too.
alter table sessions add column place_lat numeric(5, 2) null check (place_lat between -90 and 90);
alter table sessions add column place_lon numeric(6, 2) null check (place_lon between -180 and 180);
alter table sessions add column place_accuracy_m integer null check (place_accuracy_m >= 0);
alter table sessions add column place_at timestamptz null;

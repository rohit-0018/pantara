-- 0063_race_demo_opt_in · Week 3 close (2026-10-26, A5): demo companies run on the Race, so its boards are not empty on staging.
-- Only demo rows; a real company's opt-in stays its own choice (default off, SCOPE §08.1 "optional for users").
update companies set race_opt_in = true where demo and not race_opt_in;

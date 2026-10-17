-- 0022_usdc_destinations · a USDC payout destination saved before 2577a84 was booked on the manual (bank) rail; it is a wallet (review 2026-10-17 C3)
update payout_destinations set rail = 'usdc' where currency = 'USDC' and rail <> 'usdc';
update payouts p set rail = 'usdc' from payout_destinations d where p.destination_id = d.id and d.currency = 'USDC' and p.state = 'requested' and p.rail <> 'usdc';

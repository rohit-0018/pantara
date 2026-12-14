-- The test company is kept (it may hold projects and jobs by now, and a company keeps its owner); without the skip the next
-- premium.openAccess run moves it to House like every other Free company.
delete from settings_kv where scope = 'ops' and key = 'open_access_skip';

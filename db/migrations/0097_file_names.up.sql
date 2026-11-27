-- 0097_file_names · a file the Studio made keeps the name its program gave it (design/31 G1), so a download opens as "forecast.xlsx",
-- not "studio_output-1a2b3c4d". Null for every file taken before, which keeps the kind-and-id name.
alter table files add column name text check (name is null or (length(name) between 1 and 120 and name !~ '[/\\"\r\n]'));

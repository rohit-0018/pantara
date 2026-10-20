# Country database

`dbip-country-lite.mmdb.gz` is DB-IP's free "IP to Country Lite" database, downloaded from
<https://db-ip.com/db/download/ip-to-country-lite> (file `dbip-country-lite-YYYY-MM.mmdb.gz`), kept gzipped as published.
`src/core/geo.ts` reads it to name the country of a sign-in or a record view when the host sends no country of its own.

Licence: Creative Commons Attribution 4.0 International. Every page that shows a result carries the link
`<a href="https://db-ip.com">IP Geolocation by DB-IP</a>` (Settings → Sessions and devices).

Refresh it monthly with `scripts/update-geo.sh` (it checks the file is a valid gzip before replacing the old one).

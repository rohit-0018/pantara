-- 0056_stored_blobs · Files and backups in Postgres, off the Render disk (2026-10-26). A service with a persistent disk gets no
-- zero-downtime deploy: Render stops the old instance before the new one starts, and every deploy served ~45 s of 502s. STORAGE_ADAPTER=db
-- keeps a file's bytes here, by the storage key files.storage_key already names; a backup is its encrypted dump in 4 MB chunks, so neither
-- direction holds a whole dump in memory. pg_dump leaves the data of both tables out of every dump, so a dump never carries the last one.
create table stored_blobs (
  key text primary key,
  body bytea not null,
  mime text not null,
  bytes integer not null,
  created_at timestamptz not null default now()
);

create table backup_chunks (
  db text not null,
  name text not null,
  n integer not null,
  body bytea not null,
  created_at timestamptz not null default now(),
  primary key (db, name, n)
);

create table backup_dumps (
  db text not null,
  name text not null,
  bytes bigint not null,
  manifest jsonb not null,
  created_at timestamptz not null default now(),
  primary key (db, name)
);
create index backup_dumps_newest on backup_dumps (db, created_at desc);

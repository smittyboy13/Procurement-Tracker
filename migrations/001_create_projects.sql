create table if not exists projects (
  id text primary key,
  name text not null,
  budget numeric(14, 2) not null default 0,
  created_at timestamptz not null default now()
);

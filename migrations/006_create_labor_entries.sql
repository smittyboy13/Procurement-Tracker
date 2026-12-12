create table if not exists labor_entries (
  id text primary key,
  project_id text not null references projects (id) on delete cascade,
  worked_on date not null default current_date,
  worker text not null default '',
  description text not null default '',
  hours numeric(10, 2) not null default 0,
  amount numeric(14, 2) not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists labor_entries_project_idx on labor_entries (project_id);

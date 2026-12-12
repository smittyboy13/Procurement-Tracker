create table if not exists card_purchases (
  id text primary key,
  project_id text not null references projects (id) on delete cascade,
  description text not null,
  vendor text not null default '',
  amount numeric(14, 2) not null,
  purchased_at date not null default current_date,
  created_at timestamptz not null default now()
);

create index if not exists card_purchases_project_idx on card_purchases (project_id);

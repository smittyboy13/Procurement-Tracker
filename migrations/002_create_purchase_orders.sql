create table if not exists purchase_orders (
  id text primary key,
  project_id text not null references projects (id) on delete cascade,
  po_number text not null,
  vendor text not null,
  ordered_at date not null default current_date,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists purchase_orders_project_idx on purchase_orders (project_id);

create table if not exists po_lines (
  id text primary key,
  po_id text not null references purchase_orders (id) on delete cascade,
  position integer not null default 0,
  description text not null,
  quantity numeric(14, 3) not null default 1,
  unit_price numeric(14, 4) not null default 0
);

create index if not exists po_lines_po_idx on po_lines (po_id);

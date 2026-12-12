create table if not exists receipts (
  id text primary key,
  po_id text not null references purchase_orders (id) on delete cascade,
  line_id text not null references po_lines (id) on delete cascade,
  quantity numeric(14, 3) not null,
  received_at date not null default current_date,
  note text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists receipts_line_idx on receipts (line_id);
create index if not exists receipts_po_idx on receipts (po_id);

create table if not exists card_purchase_lines (
  id text primary key,
  card_id text not null references card_purchases (id) on delete cascade,
  position integer not null default 0,
  description text not null,
  quantity numeric(14, 3) not null default 1,
  unit_price numeric(14, 4) not null default 0
);

create index if not exists card_purchase_lines_card_idx on card_purchase_lines (card_id);

create table if not exists card_receipts (
  id text primary key,
  card_id text not null references card_purchases (id) on delete cascade,
  line_id text not null references card_purchase_lines (id) on delete cascade,
  quantity numeric(14, 3) not null,
  received_at date not null default current_date,
  note text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists card_receipts_card_idx on card_receipts (card_id);

insert into card_purchase_lines (id, card_id, position, description, quantity, unit_price)
select cp.id || '-legacy-line', cp.id, 0, cp.description, 1, cp.amount
from card_purchases cp
where not exists (select 1 from card_purchase_lines l where l.card_id = cp.id);

insert into card_receipts (id, card_id, line_id, quantity, received_at, note)
select l.id || '-legacy-recv', l.card_id, l.id, l.quantity, cp.purchased_at, ''
from card_purchase_lines l
join card_purchases cp on cp.id = l.card_id
where l.id like '%-legacy-line'
  and not exists (select 1 from card_receipts r where r.card_id = l.card_id);
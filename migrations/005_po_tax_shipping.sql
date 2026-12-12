alter table purchase_orders add column if not exists tax numeric(14, 2) not null default 0;
alter table purchase_orders add column if not exists shipping numeric(14, 2) not null default 0;

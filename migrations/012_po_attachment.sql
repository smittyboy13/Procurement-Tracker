alter table purchase_orders add column if not exists attachment_file_name text not null default '';
alter table purchase_orders add column if not exists attachment_content_type text not null default '';
alter table purchase_orders add column if not exists attachment_data bytea;
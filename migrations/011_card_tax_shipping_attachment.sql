alter table card_purchases add column if not exists tax numeric(14, 2) not null default 0;
alter table card_purchases add column if not exists shipping numeric(14, 2) not null default 0;
alter table card_purchases add column if not exists attachment_file_name text not null default '';
alter table card_purchases add column if not exists attachment_content_type text not null default '';
alter table card_purchases add column if not exists attachment_data bytea;
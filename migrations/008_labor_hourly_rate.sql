alter table labor_entries add column if not exists hourly_rate numeric(14, 2) not null default 0;

update labor_entries
set hourly_rate = round(amount / hours, 2)
where hours > 0 and hourly_rate = 0 and amount > 0;

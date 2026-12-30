-- Run in the Supabase SQL Editor (as the project owner). Safe to run again: it keeps the data and the password.

create table if not exists daily_sales (
  id          bigserial primary key,
  store       text    not null default 'FBW',
  sale_date   date    not null,
  item        text    not null,
  qty         numeric not null check (qty >= 0),
  unit_price  numeric,
  source_photo text,
  unique (store, sale_date, item)
);
-- Columns for the real report layout. An older, empty version of this table is upgraded here.
do $$
begin
  if exists (select from information_schema.columns where table_schema = 'public' and table_name = 'daily_sales' and column_name = 'net_sales') then
    alter table daily_sales rename column net_sales to gross_sales;
  end if;
end $$;
alter table daily_sales add column if not exists gross_sales numeric not null default 0 check (gross_sales >= 0);
alter table daily_sales add column if not exists code text not null default '';
alter table daily_sales add column if not exists category text not null default 'waffle';
alter table daily_sales add column if not exists panda_qty numeric not null default 0 check (panda_qty >= 0);

-- From the Daily Operation Report (pages 2 and 3). Used only for the Monday order suggestion.
create table if not exists daily_inventory (
  id          bigserial primary key,
  store       text    not null default 'FBW',
  inv_date    date    not null,
  item        text    not null,
  unit        text    not null default '',
  used        numeric not null check (used >= 0),
  on_hand     numeric not null check (on_hand >= 0),
  source_photo text,
  unique (store, inv_date, item)
);

create table if not exists app_meta (
  key   text primary key,
  value text not null
);
insert into app_meta (key, value) values ('data_version', '0') on conflict (key) do nothing;

-- Supabase publishes tables in "public" through its web API. Row Level Security blocks that:
-- only the policies below can read, and there is no policy for the public API roles.
alter table daily_sales enable row level security;
alter table daily_inventory enable row level security;
alter table app_meta    enable row level security;

-- Read-only user for the app. Replace the password HERE IN THE SQL EDITOR, never in this file.
-- Use letters and numbers only, because the password goes into a connection URL.
do $$
begin
  if not exists (select from pg_roles where rolname = 'app_readonly') then
    create role app_readonly with login password 'CHANGE_ME_LONG_RANDOM';
  end if;
end $$;
alter role app_readonly set default_transaction_read_only = on;
alter role app_readonly set statement_timeout = '5s';
grant usage on schema public to app_readonly;
grant select on daily_sales, daily_inventory, app_meta to app_readonly;

drop policy if exists app_read_sales on daily_sales;
create policy app_read_sales on daily_sales for select to app_readonly using (true);
drop policy if exists app_read_inventory on daily_inventory;
create policy app_read_inventory on daily_inventory for select to app_readonly using (true);
drop policy if exists app_read_meta on app_meta;
create policy app_read_meta on app_meta for select to app_readonly using (true);

-- Then run: npx tsx scripts/check-db.ts   (proves that the app's user can read but not write)

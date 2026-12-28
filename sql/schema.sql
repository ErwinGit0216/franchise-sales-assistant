-- Run once in the Supabase SQL Editor (as the project owner).

create table if not exists daily_sales (
  id          bigserial primary key,
  store       text    not null default 'FBW',
  sale_date   date    not null,
  item        text    not null,
  qty         numeric not null check (qty >= 0),
  unit_price  numeric,
  net_sales   numeric not null check (net_sales >= 0),
  source_photo text,
  unique (store, sale_date, item)
);

create table if not exists app_meta (
  key   text primary key,
  value text not null
);
insert into app_meta (key, value) values ('data_version', '0') on conflict (key) do nothing;

-- Supabase publishes tables in "public" through its web API. Row Level Security blocks that:
-- only the policies below can read, and there is no policy for the public API roles.
alter table daily_sales enable row level security;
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
grant select on daily_sales, app_meta to app_readonly;

drop policy if exists app_read_sales on daily_sales;
create policy app_read_sales on daily_sales for select to app_readonly using (true);
drop policy if exists app_read_meta on app_meta;
create policy app_read_meta on app_meta for select to app_readonly using (true);

-- Then run: npx tsx scripts/check-db.ts   (proves that the app's user can read but not write)

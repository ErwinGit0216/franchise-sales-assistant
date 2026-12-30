import { describe, expect, it } from 'vitest';
import { checkSelectSql } from '../lib/sqlGuard';

describe('checkSelectSql', () => {
  it('allows a normal SELECT and adds a row limit', () => {
    const r = checkSelectSql('select item, sum(gross_sales) from daily_sales group by item;');
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.sql).toMatch(/limit 200$/);
  });
  it('allows WITH queries', () => {
    expect(checkSelectSql('with m as (select * from daily_sales) select count(*) from m').ok).toBe(true);
  });
  it.each([
    'delete from daily_sales',
    'select 1; drop table daily_sales',
    'update daily_sales set qty = 0',
    'select * from pg_user',
    'select * from daily_sales -- comment',
    'select pg_sleep(10) from daily_sales',
    'select * from app_meta',
    'select s.item, i.on_hand from daily_sales s join daily_inventory i on i.item = s.item',
    '',
  ])('blocks: %s', (sql) => {
    expect(checkSelectSql(sql).ok).toBe(false);
  });
});

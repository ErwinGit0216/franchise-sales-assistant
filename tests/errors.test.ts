import { describe, expect, it } from 'vitest';
import { friendlyError } from '../lib/tools';

describe('friendlyError', () => {
  it('says the database is not reachable, even when the error has a code but no message', () => {
    expect(friendlyError(Object.assign(new AggregateError([], ''), { code: 'ECONNREFUSED' }))).toMatch(/not reachable/);
    expect(friendlyError(new Error('password authentication failed for user "x"'))).toMatch(/not reachable/);
  });
  it('explains a slow query', () => {
    expect(friendlyError(new Error('canceling statement due to statement timeout'))).toMatch(/too long/);
  });
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import type { Wine } from '../types/wine';
import { applyShelfLevels, moveOnShelf, shelfArrangementInput, shelfWines } from '../lib/shelf-order';

const wine = (id: string, bottle: string, location: string, shelfPosition: number | null = null, extra: Partial<Wine> = {}) =>
  ({ id, bottle, location, shelfPosition, status: 'in_cellar', quantity: 1, ...extra } as Wine);
const A = 'Fridge - L1', B = 'Fridge - L2';
const wines = [
  wine('c', 'Cava', A, 1), wine('a', 'Arzuaga', A), wine('b', 'Barolo', A, 0),
  wine('z', 'Zinfandel', B), wine('gone', 'Gone', A, 2, { status: 'consumed' }), wine('empty', 'Empty', A, 3, { quantity: 0 }),
];
const order = (list: Wine[], label: string) => shelfWines(list, label).map(item => item.id);

test('shelf order puts positioned wines first, then the rest alphabetically, in stock only', () => {
  assert.deepEqual(order(wines, A), ['b', 'c', 'a']);
});

test('moving within a level returns that level only, in its new order', () => {
  assert.deepEqual(moveOnShelf(wines, 'a', A, 0), [{ label: A, wineIds: ['a', 'b', 'c'] }]);
  // Dropping after itself: index counts the wine's old slot, so b to index 2 lands between c and a.
  assert.deepEqual(moveOnShelf(wines, 'b', A, 2), [{ label: A, wineIds: ['c', 'b', 'a'] }]);
  assert.deepEqual(moveOnShelf(wines, 'b', A, 3), [{ label: A, wineIds: ['c', 'a', 'b'] }]);
  assert.deepEqual(moveOnShelf(wines, 'b', A, 1), [], 'dropping in place changes nothing');
  assert.deepEqual(moveOnShelf(wines, 'missing', A, 0), []);
});

test('moving to another level returns both levels', () => {
  assert.deepEqual(moveOnShelf(wines, 'c', B, 0), [{ label: A, wineIds: ['b', 'a'] }, { label: B, wineIds: ['c', 'z'] }]);
  assert.deepEqual(moveOnShelf(wines, 'c', B, 99), [{ label: A, wineIds: ['b', 'a'] }, { label: B, wineIds: ['z', 'c'] }]);
});

test('applying levels updates location and position locally', () => {
  const next = applyShelfLevels(wines, moveOnShelf(wines, 'c', B, 0));
  assert.deepEqual(order(next, A), ['b', 'a']);
  assert.deepEqual(order(next, B), ['c', 'z']);
  assert.equal(next.find(item => item.id === 'c')?.location, B);
});

test('arrangement input accepts one or two levels and rejects duplicates', () => {
  assert.deepEqual(shelfArrangementInput({ levels: [{ label: A, wineIds: ['a', 'b'] }] }), [{ label: A, wineIds: ['a', 'b'] }]);
  for (const body of [null, {}, { levels: [] }, { levels: [1, 2, 3] }, { levels: [{ label: '', wineIds: [] }] },
    { levels: [{ label: A, wineIds: ['a'] }, { label: B, wineIds: ['a'] }] }, { levels: [{ label: A, wineIds: [5] }] }]) {
    assert.throws(() => shelfArrangementInput(body));
  }
});

test('shelf-order migration adds a nullable position and can be rerun', async () => {
  const db = new PGlite();
  await db.exec(`create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    create schema auth; create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz, raw_user_meta_data jsonb default '{}');
    create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;`);
  await db.exec(await readFile('supabase/migrations/20260915000000_cellars_and_wines.sql', 'utf8'));
  const migration = await readFile('supabase/migrations/20261209000000_wine_shelf_order.sql', 'utf8');
  await db.exec(migration);
  await db.exec(migration);
  const { rows } = await db.query<{ is_nullable: string }>(`select is_nullable from information_schema.columns where table_name = 'wines' and column_name = 'shelf_position'`);
  assert.deepEqual(rows, [{ is_nullable: 'YES' }]);
  await db.close();
});

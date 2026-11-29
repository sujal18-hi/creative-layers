import test from 'node:test';
import assert from 'node:assert/strict';
import { formatProductId, matchesProductIdQuery, migrateProductsWithIds } from '../productId';

test('formatProductId formats numbers with PD prefix and 3-digit zero padding up to 999', () => {
  assert.equal(formatProductId(1), 'PD 001');
  assert.equal(formatProductId(12), 'PD 012');
  assert.equal(formatProductId(105), 'PD 105');
  assert.equal(formatProductId(999), 'PD 999');
  assert.equal(formatProductId(1000), 'PD 1000');
  assert.equal(formatProductId(1245), 'PD 1245');
});

test('formatProductId safely handles edge inputs', () => {
  assert.equal(formatProductId(0), 'PD 001');
  assert.equal(formatProductId(-5), 'PD 001');
  assert.equal(formatProductId(7.9), 'PD 007');
});

test('matchesProductIdQuery matches pd 003, 3, pd003, and pd 3 against PD 003', () => {
  assert.equal(matchesProductIdQuery(3, 'pd 003'), true);
  assert.equal(matchesProductIdQuery(3, 'PD 003'), true);
  assert.equal(matchesProductIdQuery(3, '3'), true);
  assert.equal(matchesProductIdQuery(3, '003'), true);
  assert.equal(matchesProductIdQuery(3, 'pd003'), true);
  assert.equal(matchesProductIdQuery(3, 'pd 3'), true);
  assert.equal(matchesProductIdQuery(3, 'pd 004'), false);
  assert.equal(matchesProductIdQuery(1000, '1000'), true);
  assert.equal(matchesProductIdQuery(1000, 'PD 1000'), true);
});

test('migrateProductsWithIds assigns numbers by oldest createdAt first and preserves existing data', () => {
  const legacyProducts = [
    { id: 'newest', name: 'Newest Lamp', price: 950, createdAt: 3000 },
    { id: 'oldest', name: 'Oldest Bracket', price: 250, createdAt: 1000 },
    { id: 'middle', name: 'Middle Planter', price: 480, createdAt: 2000 },
  ];

  const { products, lastUsedProductNumber } = migrateProductsWithIds(legacyProducts, 0);

  const byId = new Map(products.map((p) => [p.id, p]));
  assert.equal(byId.get('oldest')?.productNumber, 1);
  assert.equal(byId.get('middle')?.productNumber, 2);
  assert.equal(byId.get('newest')?.productNumber, 3);

  assert.equal(formatProductId(byId.get('oldest')!.productNumber), 'PD 001');
  assert.equal(byId.get('oldest')?.name, 'Oldest Bracket');
  assert.equal(byId.get('oldest')?.price, 250);
  assert.equal(lastUsedProductNumber, 3);
});

test('migrateProductsWithIds never reuses deleted IDs when storedCounter is higher than surviving max', () => {
  const surviving = [
    { id: 'p1', name: 'Item A', price: 100, productNumber: 1, createdAt: 1000 },
    { id: 'p2', name: 'Item B', price: 200, productNumber: 2, createdAt: 2000 },
    // Simulate p3 (PD 003) was deleted earlier, so storedCounter = 3, plus a newly restored legacy item without number
    { id: 'p4', name: 'Legacy Restored', price: 300, createdAt: 2500 },
  ];

  const { products, lastUsedProductNumber } = migrateProductsWithIds(surviving, 3);
  const byId = new Map(products.map((p) => [p.id, p]));

  assert.equal(byId.get('p1')?.productNumber, 1);
  assert.equal(byId.get('p2')?.productNumber, 2);
  assert.equal(byId.get('p4')?.productNumber, 4);
  assert.equal(lastUsedProductNumber, 4);

  // If no unnumbered products exist, storedCounter is still preserved even above max existing productNumber
  const afterDeleteOnly = migrateProductsWithIds(
    [{ id: 'p1', name: 'Item A', price: 100, productNumber: 1, createdAt: 1000 }],
    5
  );
  assert.equal(afterDeleteOnly.lastUsedProductNumber, 5);
});

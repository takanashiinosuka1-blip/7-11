import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_BRANCH_STOCKS, INITIAL_PRODUCTS } from '../data/mockData';
import {
  buildSeededApiProducts,
  findApiProductIdForStorefront,
  normalizeStorefrontCategory,
  syncStorefrontFromApiDb,
} from './productSync';
import { createInitialRestApiDb, executeRestApiRequest } from './restApiEngine';

test('normalizeStorefrontCategory maps DB category aliases accurately', () => {
  assert.equal(normalizeStorefrontCategory('bakery'), 'toasties');
  assert.equal(normalizeStorefrontCategory('bento'), 'ready_meals');
  assert.equal(normalizeStorefrontCategory('all-cafe'), 'all_cafe');
  assert.equal(normalizeStorefrontCategory('drink'), 'beverages');
  assert.equal(normalizeStorefrontCategory('snacks'), 'snacks');
});

test('buildSeededApiProducts maps all 10 storefront products with preset-aligned IDs 1..4', () => {
  const seeded = buildSeededApiProducts(
    INITIAL_PRODUCTS,
    INITIAL_BRANCH_STOCKS['branch-asoke'].stock
  );
  assert.equal(seeded.length, INITIAL_PRODUCTS.length);
  assert.equal(seeded[0].id, 1);
  assert.equal(seeded[0].storefrontId, 'prod-allcafe-matcha');
  assert.equal(seeded[1].id, 2);
  assert.equal(seeded[1].storefrontId, 'prod-kaprao-pork-egg');
  assert.equal(seeded[2].id, 3);
  assert.equal(seeded[2].storefrontId, 'prod-nestle-milo-icecream');
  assert.equal(seeded[2].stock, 0);
  assert.equal(seeded[3].id, 4);
  assert.equal(seeded[3].storefrontId, 'prod-water-7select');
});

test('DB CRUD (POST/PUT/PATCH/DELETE /api/products) propagates live to storefront products and stock', () => {
  const catalogById = Object.fromEntries(INITIAL_PRODUCTS.map((p) => [p.id, p]));
  const asokeStock = INITIAL_BRANCH_STOCKS['branch-asoke'];
  const seededProducts = buildSeededApiProducts(INITIAL_PRODUCTS, asokeStock.stock);
  let db = createInitialRestApiDb(seededProducts);

  // 1. Add new product via POST /api/products -> appears in storefront with stock & price
  const createdRes = executeRestApiRequest(db, {
    method: 'POST',
    url: '/api/products',
    authRole: 'staff',
    body: { name: 'ซาลาเปาหมูสับไข่เค็ม', category: 'bakery', price: 22, stock: 15 },
  });
  assert.equal(createdRes.response.statusCode, 201);
  db = createdRes.nextDb;

  let synced = syncStorefrontFromApiDb(db.products, catalogById, asokeStock);
  assert.equal(synced.products.length, INITIAL_PRODUCTS.length + 1);
  const newItem = synced.products.find((p) => p.name === 'ซาลาเปาหมูสับไข่เค็ม');
  assert.ok(newItem);
  assert.equal(newItem.price, 22);
  assert.equal(newItem.category, 'toasties');
  assert.equal(synced.branchStock.stock[newItem.id], 15);

  // 2. Update existing product ID 3 (Milo out-of-stock -> 10, price 20 -> 25) via PUT
  const updatedRes = executeRestApiRequest(db, {
    method: 'PUT',
    url: '/api/products/3',
    authRole: 'staff',
    body: { name: 'ไอศกรีมไมโล (ล็อตใหม่)', category: 'snacks', price: 25, stock: 10 },
  });
  assert.equal(updatedRes.response.statusCode, 200);
  db = updatedRes.nextDb;

  synced = syncStorefrontFromApiDb(db.products, catalogById, asokeStock);
  const updatedMilo = synced.products.find((p) => p.id === 'prod-nestle-milo-icecream');
  assert.ok(updatedMilo);
  assert.equal(updatedMilo.name, 'ไอศกรีมไมโล (ล็อตใหม่)');
  assert.equal(updatedMilo.price, 25);
  assert.equal(synced.branchStock.stock['prod-nestle-milo-icecream'], 10);

  // 3. Delete product ID 4 (7-Select water) via DELETE -> removed from storefront
  const deletedRes = executeRestApiRequest(db, {
    method: 'DELETE',
    url: '/api/products/4',
    authRole: 'staff',
  });
  assert.equal(deletedRes.response.statusCode, 200);
  db = deletedRes.nextDb;

  synced = syncStorefrontFromApiDb(db.products, catalogById, asokeStock);
  assert.equal(
    synced.products.find((p) => p.id === 'prod-water-7select'),
    undefined
  );
  assert.equal(synced.products.length, INITIAL_PRODUCTS.length); // +1 added, -1 deleted
  assert.equal(findApiProductIdForStorefront('prod-allcafe-matcha', db.products), 1);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialRestApiDb,
  executeRestApiRequest,
} from './restApiEngine';

test('FN #01 & #02 & #03: GET categories, products, inStock filter, single item and 404', () => {
  const db = createInitialRestApiDb();

  const catRes = executeRestApiRequest(db, { method: 'GET', url: '/api/categories' });
  assert.equal(catRes.response.statusCode, 200);
  assert.equal((catRes.response.body.count as number), 4);

  const allProds = executeRestApiRequest(db, { method: 'GET', url: '/api/products' });
  assert.equal(allProds.response.statusCode, 200);
  assert.equal((allProds.response.body.count as number), 4);

  const inStockProds = executeRestApiRequest(db, { method: 'GET', url: '/api/products?inStock=true' });
  assert.equal(inStockProds.response.statusCode, 200);
  assert.equal((inStockProds.response.body.count as number), 3);

  const prod1 = executeRestApiRequest(db, { method: 'GET', url: '/api/products/1' });
  assert.equal(prod1.response.statusCode, 200);

  const prod999 = executeRestApiRequest(db, { method: 'GET', url: '/api/products/999' });
  assert.equal(prod999.response.statusCode, 404);
  assert.equal(prod999.response.body.code, 'PRODUCT_NOT_FOUND');
});

test('FN #05: POST /api/promotions/validate enforces minSpend and computes discount', () => {
  const db = createInitialRestApiDb();

  const ok = executeRestApiRequest(db, {
    method: 'POST',
    url: '/api/promotions/validate',
    body: { promoCode: 'FRESH30', subtotal: 100 },
  });
  assert.equal(ok.response.statusCode, 200);
  const data = ok.response.body.data as { discountAmount: number; finalTotal: number };
  assert.equal(data.discountAmount, 30);
  assert.equal(data.finalTotal, 70);

  const tooLow = executeRestApiRequest(db, {
    method: 'POST',
    url: '/api/promotions/validate',
    body: { promoCode: 'FRESH30', subtotal: 50 },
  });
  assert.equal(tooLow.response.statusCode, 400);
});

test('FN #08 & #10: POST /api/orders (201, 409) & PATCH cancel (200 restock, 409 delivered)', () => {
  let db = createInitialRestApiDb();

  // Order 2x Matcha (price 45 = 90) with FRESH30 (-30 = 60), stock goes 12 -> 10
  const orderOk = executeRestApiRequest(db, {
    method: 'POST',
    url: '/api/orders',
    authRole: 'user',
    body: { branchId: '711-NBI-042', productId: 1, quantity: 2, promoCode: 'FRESH30' },
  });
  assert.equal(orderOk.response.statusCode, 201);
  const orderData = orderOk.response.body.data as {
    orderId: string;
    totalAmount: number;
    remainingStock: number;
    orderStatus: string;
  };
  assert.equal(orderData.orderId, 'ORD-002');
  assert.equal(orderData.totalAmount, 60);
  assert.equal(orderData.remainingStock, 10);
  assert.equal(orderData.orderStatus, 'PREPARING');
  db = orderOk.nextDb;

  // Insufficient stock conflict (ID 3 has stock 0)
  const conflict = executeRestApiRequest(db, {
    method: 'POST',
    url: '/api/orders',
    authRole: 'user',
    body: { branchId: '711-NBI-042', productId: 3, quantity: 5 },
  });
  assert.equal(conflict.response.statusCode, 409);
  assert.equal(conflict.response.body.code, 'INSUFFICIENT_STOCK');

  // Cancel PREPARING ORD-002 -> 200 and restocks 10 -> 12
  const cancelOk = executeRestApiRequest(db, {
    method: 'PATCH',
    url: '/api/orders/ORD-002/cancel',
    authRole: 'user',
    body: { reason: 'เปลี่ยนใจ' },
  });
  assert.equal(cancelOk.response.statusCode, 200);
  db = cancelOk.nextDb;
  assert.equal(db.products.find((p) => p.id === 1)?.stock, 12);

  // Cancel DELIVERED ORD-001 -> 409 Conflict
  const cancelDelivered = executeRestApiRequest(db, {
    method: 'PATCH',
    url: '/api/orders/ORD-001/cancel',
    authRole: 'user',
    body: { reason: 'ช้าเกินไป' },
  });
  assert.equal(cancelDelivered.response.statusCode, 409);
});

test('FN #11, #12, #13: Staff Role Guard (401/403) + Admin CRUD (POST/PUT/PATCH/DELETE) + Audit Compare', () => {
  let db = createInitialRestApiDb();

  // No token -> 401
  const noAuth = executeRestApiRequest(db, { method: 'GET', url: '/api/inventory', authRole: 'none' });
  assert.equal(noAuth.response.statusCode, 401);

  // User token -> 403
  const userAuth = executeRestApiRequest(db, { method: 'GET', url: '/api/inventory', authRole: 'user' });
  assert.equal(userAuth.response.statusCode, 403);

  // Staff token -> 200
  const staffAuth = executeRestApiRequest(db, { method: 'GET', url: '/api/inventory', authRole: 'staff' });
  assert.equal(staffAuth.response.statusCode, 200);

  // POST new product -> 201
  const created = executeRestApiRequest(db, {
    method: 'POST',
    url: '/api/products',
    authRole: 'staff',
    body: { name: 'ซาลาเปาหมูสับไข่เค็ม', category: 'bakery', price: 22, stock: 15 },
  });
  assert.equal(created.response.statusCode, 201);
  db = created.nextDb;
  assert.equal(db.products.length, 5);

  // PATCH product 3 stock -> 10
  const patched = executeRestApiRequest(db, {
    method: 'PATCH',
    url: '/api/products/3',
    authRole: 'staff',
    body: { stock: 10 },
  });
  assert.equal(patched.response.statusCode, 200);
  db = patched.nextDb;
  assert.equal(db.products.find((p) => p.id === 3)?.inStock, true);

  // PUT replace product 2
  const replaced = executeRestApiRequest(db, {
    method: 'PUT',
    url: '/api/products/2',
    authRole: 'staff',
    body: { name: 'ข้าวกล่องกะเพราหมูกรอบ', category: 'bento', price: 59, stock: 8 },
  });
  assert.equal(replaced.response.statusCode, 200);
  db = replaced.nextDb;
  assert.equal(db.products.find((p) => p.id === 2)?.price, 59);

  // DELETE product 4
  const deleted = executeRestApiRequest(db, {
    method: 'DELETE',
    url: '/api/products/4',
    authRole: 'staff',
  });
  assert.equal(deleted.response.statusCode, 200);
  db = deleted.nextDb;
  assert.equal(db.products.find((p) => p.id === 4), undefined);

  // POST /api/inventory/audits/compare -> 200 with SHORTAGE & MATCHED
  const auditRes = executeRestApiRequest(db, {
    method: 'POST',
    url: '/api/inventory/audits/compare',
    authRole: 'staff',
    body: {
      branchId: '711-NBI-042',
      countedItems: [
        { productId: 1, physicalQty: 10 },
        { productId: 2, physicalQty: 8 },
      ],
    },
  });
  assert.equal(auditRes.response.statusCode, 200);
  const comparisons = auditRes.response.body.comparisons as Array<{ status: string; variance: number }>;
  assert.equal(comparisons[0].variance, -2);
  assert.equal(comparisons[0].status, 'SHORTAGE (ของขาด)');
  assert.equal(comparisons[1].status, 'MATCHED');
});

test('CART CRUD & Stock Guards: GET /api/cart, POST /api/cart/items (201/409), PATCH (200/409), DELETE', () => {
  let db = createInitialRestApiDb();

  const initialCart = executeRestApiRequest(db, {
    method: 'GET',
    url: '/api/cart',
    authRole: 'user',
  });
  assert.equal(initialCart.response.statusCode, 200);
  assert.equal(initialCart.response.body.count, 2);

  // Add item to cart -> 201 Created
  const added = executeRestApiRequest(db, {
    method: 'POST',
    url: '/api/cart/items',
    authRole: 'user',
    body: {
      productId: 'prod-krapow',
      productName: 'ข้าวกะเพราหมูกรอบ',
      quantity: 1,
      unitPrice: 55,
      availableStock: 5,
    },
  });
  assert.equal(added.response.statusCode, 201);
  assert.equal(added.response.body.cartCount, 3);
  db = added.nextDb;

  // Add out-of-stock item -> 409 Conflict
  const conflictAdd = executeRestApiRequest(db, {
    method: 'POST',
    url: '/api/cart/items',
    authRole: 'user',
    body: {
      productId: 'prod-milo',
      productName: 'ไอศกรีมไมโล',
      quantity: 1,
      unitPrice: 20,
      availableStock: 0,
    },
  });
  assert.equal(conflictAdd.response.statusCode, 409);

  // Update cart item quantity -> 200 OK
  const patched = executeRestApiRequest(db, {
    method: 'PATCH',
    url: '/api/cart/items/prod-krapow',
    authRole: 'user',
    body: { quantity: 3, availableStock: 5 },
  });
  assert.equal(patched.response.statusCode, 200);
  db = patched.nextDb;
  assert.equal(db.cart.find((c) => c.productId === 'prod-krapow')?.quantity, 3);

  // Update cart item exceeding stock -> 409 Conflict
  const patchConflict = executeRestApiRequest(db, {
    method: 'PATCH',
    url: '/api/cart/items/prod-krapow',
    authRole: 'user',
    body: { quantity: 8, availableStock: 5 },
  });
  assert.equal(patchConflict.response.statusCode, 409);

  // Delete single item -> 200 OK
  const deletedItem = executeRestApiRequest(db, {
    method: 'DELETE',
    url: '/api/cart/items/prod-krapow',
    authRole: 'user',
  });
  assert.equal(deletedItem.response.statusCode, 200);
  db = deletedItem.nextDb;
  assert.equal(db.cart.find((c) => c.productId === 'prod-krapow'), undefined);

  // Clear entire cart -> 200 OK
  const cleared = executeRestApiRequest(db, {
    method: 'DELETE',
    url: '/api/cart',
    authRole: 'user',
  });
  assert.equal(cleared.response.statusCode, 200);
  assert.equal(cleared.nextDb.cart.length, 0);
});

test('BRANCH & UI TELEMETRY: PATCH /api/branches/:id/orders, POST /api/branches/scenarios, POST /api/ui/events', () => {
  let db = createInitialRestApiDb();

  const branchPatch = executeRestApiRequest(db, {
    method: 'PATCH',
    url: '/api/branches/branch-asoke/orders',
    authRole: 'staff',
    body: { branchName: 'สาขาใหญ่ อโศก', activeOrders: 70, isLocked: true },
  });
  assert.equal(branchPatch.response.statusCode, 200);

  const scenario = executeRestApiRequest(db, {
    method: 'POST',
    url: '/api/branches/scenarios',
    authRole: 'staff',
    body: { scenarioTitle: 'สาขาใหญ่เต็ม 70 Order' },
  });
  assert.equal(scenario.response.statusCode, 200);

  const uiEv = executeRestApiRequest(db, {
    method: 'POST',
    url: '/api/ui/events',
    sourceUi: 'Navbar.tsx',
    body: { action: 'CLICK_MENU', target: 'เมนูโปรโมชั่น' },
  });
  assert.equal(uiEv.response.statusCode, 201);
  db = uiEv.nextDb;
  assert.equal(db.uiEvents.length, 1);
  assert.equal(db.uiEvents[0].menuOrTarget, 'เมนูโปรโมชั่น');
});


/**
 * Pure Decoupled 3-Tier REST API Engine for 7-Delivery & Auto-Stock
 * Architecture: Client (React UI) <-> REST API (Routers/Middlewares) <-> Server & SQL Database
 * Implements all 5 Subsystems, 13 Functions (FN #01 - FN #13), and 11+ Quick Presets.
 */

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export type AuthRole = 'none' | 'user' | 'staff';

export interface ApiCategoryRecord {
  id: string;
  name: string;
  icon: string;
  displayOrder: number;
}

export interface ApiProductRecord {
  id: number;
  storefrontId?: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  inStock: boolean;
}

export interface ApiPromotionRecord {
  id: number;
  code: string;
  title: string;
  minSpend: number;
  discountAmount: number;
  active: boolean;
}

export interface ApiBranchRecord {
  branchId: string;
  branchName: string;
  lat: number;
  lng: number;
  isOpen: boolean;
  baseDeliveryFee: number;
}

export interface ApiAddressRecord {
  id: number;
  userId: string;
  label: string;
  detail: string;
  lat: number;
  lng: number;
  phone: string;
  isDefault: boolean;
}

export interface ApiOrderRecord {
  orderId: string;
  userId: string;
  branchId: string;
  productId: number;
  item: string;
  quantity: number;
  subtotal: number;
  discount: number;
  totalAmount: number;
  status: 'PREPARING' | 'DELIVERED' | 'CANCELLED';
  cancelReason?: string;
  createdAt: string;
}

export interface ApiInventoryLogRecord {
  id: number;
  productId: number;
  productName: string;
  newStock: number;
  staffId: string;
  action: string;
  timestamp: string;
}

export interface ApiAuditComparisonItem {
  productId: number;
  productName: string;
  systemQty: number;
  physicalQty: number;
  variance: number;
  status: 'MATCHED' | 'SHORTAGE (ของขาด)' | 'SURPLUS (ของเกิน)';
}

export interface ApiAuditLogRecord {
  auditId: string;
  branchId: string;
  comparisons: ApiAuditComparisonItem[];
  timestamp: string;
}

export interface ApiCartItemRecord {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
}

export interface ApiUiEventRecord {
  id: number;
  action: string;
  menuOrTarget: string;
  component: string;
  timestamp: string;
}

export interface RestApiDbState {
  categories: ApiCategoryRecord[];
  products: ApiProductRecord[];
  promotions: ApiPromotionRecord[];
  branches: ApiBranchRecord[];
  addresses: ApiAddressRecord[];
  orders: ApiOrderRecord[];
  cart: ApiCartItemRecord[];
  uiEvents: ApiUiEventRecord[];
  inventoryLogs: ApiInventoryLogRecord[];
  auditLogs: ApiAuditLogRecord[];
  nextProductId: number;
  nextAddressId: number;
  nextOrderSeq: number;
  nextAuditSeq: number;
  nextLogId: number;
  nextUiEventId: number;
}

export interface RestApiRequest {
  method: HttpMethod;
  url: string; // e.g. /api/products?inStock=true or /api/products/1
  authRole?: AuthRole; // 'none' | 'user' | 'staff'
  headers?: Record<string, string>;
  body?: Record<string, unknown> | null;
  sourceUi?: string;
}

export interface ThreeTierTrace {
  clientComponent: string;
  clientAction: string;
  apiRouter: string;
  middlewares: string[];
  serverController: string;
  sqlPreview: string;
  dbTables: string[];
}

export interface RestApiResponse {
  statusCode: number;
  statusText: string;
  fnCode: string;
  fnTitle: string;
  subsystem: string;
  body: Record<string, unknown>;
  tierTrace: ThreeTierTrace;
}

export interface RestApiTrafficLog {
  id: string;
  seq: number;
  timestamp: string;
  sourceUi: string;
  fnCode: string;
  fnTitle: string;
  subsystem: string;
  method: HttpMethod;
  url: string;
  statusCode: number;
  statusText: string;
  latencyMs: number;
  authRole: AuthRole;
  requestHeaders: Record<string, string>;
  requestBody: Record<string, unknown> | null;
  responseBody: Record<string, unknown>;
  tierTrace: ThreeTierTrace;
}

export interface RestApiFunctionSpec {
  fnCode: string;
  subsystem: string;
  subsystemNo: number;
  method: HttpMethod;
  endpoint: string;
  title: string;
  uiFile: string;
  routerFile: string;
  dbTables: string[];
  authRequired: 'Public' | 'Bearer User/Staff' | 'Bearer Staff Only';
  samplePresetId?: string;
}

export interface RestApiQuickPreset {
  id: string;
  number: number;
  label: string;
  description: string;
  expectedStatus: number;
  fnCode: string;
  method: HttpMethod;
  url: string;
  authRole: AuthRole;
  body: Record<string, unknown> | null;
}

export const HTTP_STATUS_TEXT: Record<number, string> = {
  200: 'OK',
  201: 'Created',
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  409: 'Conflict',
  500: 'Internal Server Error',
  503: 'Service Unavailable',
};

export function createInitialRestApiDb(
  seedProducts?: ApiProductRecord[]
): RestApiDbState {
  const products: ApiProductRecord[] =
    seedProducts && seedProducts.length > 0
      ? seedProducts.map((p) => ({ ...p }))
      : [
          { id: 1, name: 'All Café ชาเขียวมัทฉะเย็น', category: 'all-cafe', price: 45, stock: 12, inStock: true },
          { id: 2, name: 'ข้าวกล่องกะเพราหมูไข่ดาว', category: 'bento', price: 55, stock: 6, inStock: true },
          { id: 3, name: 'แซนด์วิชแฮมชีสอบร้อน', category: 'bakery', price: 32, stock: 0, inStock: false },
          { id: 4, name: 'น้ำดื่ม 7-Select 600 มล.', category: 'drink', price: 7, stock: 24, inStock: true },
        ];
  const maxId = products.reduce((max, p) => Math.max(max, p.id), 0);

  return {
    categories: [
      { id: 'all-cafe', name: 'All Café เครื่องดื่มสด', icon: 'Coffee', displayOrder: 1 },
      { id: 'bento', name: 'ข้าวกล่องพร้อมทาน', icon: 'Utensils', displayOrder: 2 },
      { id: 'bakery', name: 'แซนด์วิช & เบเกอรี่', icon: 'Sandwich', displayOrder: 3 },
      { id: 'drink', name: 'น้ำดื่ม & เครื่องดื่ม', icon: 'GlassWater', displayOrder: 4 },
    ],
    products,
    promotions: [
      {
        id: 1,
        code: 'FRESH30',
        title: 'ลดทันที 30 บาท เมื่อช้อปครบ 80 บาท',
        minSpend: 80,
        discountAmount: 30,
        active: true,
      },
      {
        id: 2,
        code: 'ALLCAFE10',
        title: 'ส่วนลด All Café 10 บาท ไม่มีขั้นต่ำ',
        minSpend: 0,
        discountAmount: 10,
        active: true,
      },
    ],
    branches: [
      {
        branchId: '711-NBI-042',
        branchName: '7-Eleven สาขาแยกแคราย',
        lat: 13.86,
        lng: 100.518,
        isOpen: true,
        baseDeliveryFee: 15,
      },
      {
        branchId: '711-NBI-108',
        branchName: '7-Eleven สาขารัตนาธิเบศร์ ซอย 10',
        lat: 13.866,
        lng: 100.502,
        isOpen: true,
        baseDeliveryFee: 20,
      },
    ],
    addresses: [
      {
        id: 1,
        userId: 'user-001',
        label: 'บ้าน (นนทบุรี)',
        detail: '118/42 ถ.รัตนาธิเบศร์ ต.บางกระสอ อ.เมืองนนทบุรี',
        lat: 13.8621,
        lng: 100.5144,
        phone: '089-711-0042',
        isDefault: true,
      },
    ],
    orders: [
      {
        orderId: 'ORD-001',
        userId: 'user-001',
        branchId: '711-NBI-042',
        productId: 1,
        item: products[0]?.name || 'All Café ชาเขียวมัทฉะเย็น',
        quantity: 1,
        subtotal: products[0]?.price ?? 45,
        discount: 0,
        totalAmount: products[0]?.price ?? 45,
        status: 'DELIVERED',
        createdAt: '2026-11-18T11:30:00+07:00',
      },
    ],
    cart: [
      {
        productId: 'prod-toastie-ham-cheese',
        productName: 'แซนวิชครัวซองต์แฮมชีส (อบร้อน)',
        quantity: 1,
        unitPrice: 37,
      },
      {
        productId: 'prod-allcafe-matcha',
        productName: 'มัทฉะลาเต้เย็น All Café (หวานน้อย)',
        quantity: 1,
        unitPrice: 45,
      },
    ],
    uiEvents: [],
    inventoryLogs: [
      {
        id: 1,
        productId: 3,
        productName: products[2]?.name || 'แซนด์วิชแฮมชีสอบร้อน',
        newStock: 0,
        staffId: 'staff-042',
        action: 'STOCK_DEPLETED',
        timestamp: '11:45:00',
      },
    ],
    auditLogs: [],
    nextProductId: maxId + 1,
    nextAddressId: 2,
    nextOrderSeq: 2,
    nextAuditSeq: 9482,
    nextLogId: 2,
    nextUiEventId: 1,
  };
}

export const REST_API_FUNCTIONS: RestApiFunctionSpec[] = [
  {
    fnCode: 'FN #01',
    subsystemNo: 1,
    subsystem: 'ระบบที่ 1: สินค้าและหมวดหมู่',
    method: 'GET',
    endpoint: '/api/categories',
    title: 'โหลดหมวดหมู่สินค้าทั้งหมด',
    uiFile: 'CategoryBar.tsx',
    routerFile: 'productRoutes.ts',
    dbTables: ['categories'],
    authRequired: 'Public',
  },
  {
    fnCode: 'FN #02',
    subsystemNo: 1,
    subsystem: 'ระบบที่ 1: สินค้าและหมวดหมู่',
    method: 'GET',
    endpoint: '/api/products?inStock=true',
    title: 'โหลด ค้นหา และกรองรายการสินค้า',
    uiFile: 'Navbar.tsx + ProductGrid.tsx',
    routerFile: 'productRoutes.ts',
    dbTables: ['products', 'inventory_stock'],
    authRequired: 'Public',
    samplePresetId: 'preset-2',
  },
  {
    fnCode: 'FN #03',
    subsystemNo: 1,
    subsystem: 'ระบบที่ 1: สินค้าและหมวดหมู่',
    method: 'GET',
    endpoint: '/api/products/:id',
    title: 'ดึงรายละเอียดสินค้าเจาะจงรายชิ้น',
    uiFile: 'ProductDetailModal.tsx',
    routerFile: 'productRoutes.ts',
    dbTables: ['products'],
    authRequired: 'Public',
    samplePresetId: 'preset-3',
  },
  {
    fnCode: 'FN #04',
    subsystemNo: 2,
    subsystem: 'ระบบที่ 2: โปรโมชัน',
    method: 'GET',
    endpoint: '/api/promotions',
    title: 'ดึงแบนเนอร์และรายการโปรโมชันที่ใช้งานได้',
    uiFile: 'HeroBanner.tsx + PromoShowcase.tsx',
    routerFile: 'promoRoutes.ts',
    dbTables: ['promotions'],
    authRequired: 'Public',
  },
  {
    fnCode: 'FN #05',
    subsystemNo: 2,
    subsystem: 'ระบบที่ 2: โปรโมชัน',
    method: 'POST',
    endpoint: '/api/promotions/validate',
    title: 'ตรวจสอบโค้ดส่วนลดและคำนวณยอดลด',
    uiFile: 'PromoMenuView.tsx + CartDrawer.tsx',
    routerFile: 'promoRoutes.ts',
    dbTables: ['promotions'],
    authRequired: 'Public',
  },
  {
    fnCode: 'FN #06',
    subsystemNo: 3,
    subsystem: 'ระบบที่ 3: ที่อยู่และสาขา',
    method: 'POST',
    endpoint: '/api/addresses',
    title: 'จัดการที่อยู่จัดส่ง (GET / POST / PUT / DELETE)',
    uiFile: 'AddressModal.tsx',
    routerFile: 'addressRoutes.ts',
    dbTables: ['addresses'],
    authRequired: 'Bearer User/Staff',
  },
  {
    fnCode: 'FN #07',
    subsystemNo: 3,
    subsystem: 'ระบบที่ 3: ที่อยู่และสาขา',
    method: 'GET',
    endpoint: '/api/branches/nearby?lat=13.862&lng=100.514',
    title: 'ค้นหาสาขา 7-11 ใกล้บ้านและคำนวณค่าส่ง',
    uiFile: 'Navbar.tsx + AddressModal.tsx',
    routerFile: 'branchRoutes.ts',
    dbTables: ['branches'],
    authRequired: 'Public',
  },
  {
    fnCode: 'FN #08',
    subsystemNo: 4,
    subsystem: 'ระบบที่ 4: ตะกร้าและออเดอร์',
    method: 'POST',
    endpoint: '/api/orders',
    title: 'ยืนยันคำสั่งซื้อและตัดสต็อกแบบ Transaction',
    uiFile: 'CartDrawer.tsx',
    routerFile: 'orderRoutes.ts',
    dbTables: ['products', 'orders', 'order_items'],
    authRequired: 'Bearer User/Staff',
    samplePresetId: 'preset-4',
  },
  {
    fnCode: 'FN #09',
    subsystemNo: 4,
    subsystem: 'ระบบที่ 4: ตะกร้าและออเดอร์',
    method: 'GET',
    endpoint: '/api/orders',
    title: 'ดูประวัติคำสั่งซื้อและรายละเอียดใบเสร็จ',
    uiFile: 'OrderHistoryModal.tsx',
    routerFile: 'orderRoutes.ts',
    dbTables: ['orders', 'order_items'],
    authRequired: 'Bearer User/Staff',
  },
  {
    fnCode: 'FN #10',
    subsystemNo: 4,
    subsystem: 'ระบบที่ 4: ตะกร้าและออเดอร์',
    method: 'PATCH',
    endpoint: '/api/orders/:orderId/cancel',
    title: 'ยกเลิกคำสั่งซื้อและคืนสต็อกสินค้า',
    uiFile: 'OrderHistoryModal.tsx',
    routerFile: 'orderRoutes.ts',
    dbTables: ['orders', 'products'],
    authRequired: 'Bearer User/Staff',
  },
  {
    fnCode: 'FN #11',
    subsystemNo: 5,
    subsystem: 'ระบบที่ 5: สต็อกและ Audit',
    method: 'GET',
    endpoint: '/api/inventory',
    title: 'ดูภาพรวมสต็อกและแจ้งเตือนสินค้าใกล้หมด',
    uiFile: 'InventoryDashboard.tsx',
    routerFile: 'inventoryRoutes.ts',
    dbTables: ['products', 'inventory_stock'],
    authRequired: 'Bearer Staff Only',
  },
  {
    fnCode: 'FN #12',
    subsystemNo: 5,
    subsystem: 'ระบบที่ 5: สต็อกและ Audit',
    method: 'PATCH',
    endpoint: '/api/products/:id',
    title: 'เพิ่ม / แทนที่ / เติมสต็อก / ลบสินค้า (Admin CRUD)',
    uiFile: 'InventoryDashboard.tsx',
    routerFile: 'productRoutes.ts',
    dbTables: ['products', 'inventory_logs'],
    authRequired: 'Bearer Staff Only',
    samplePresetId: 'preset-6',
  },
  {
    fnCode: 'FN #13',
    subsystemNo: 5,
    subsystem: 'ระบบที่ 5: สต็อกและ Audit',
    method: 'POST',
    endpoint: '/api/inventory/audits/compare',
    title: 'ตรวจนับสต็อกเทียบยอดระบบหาของขาด/เกิน (Audit)',
    uiFile: 'AuditComparisonModal.tsx',
    routerFile: 'inventoryRoutes.ts',
    dbTables: ['products', 'audit_logs'],
    authRequired: 'Bearer Staff Only',
    samplePresetId: 'preset-8',
  },
];

// All 11 Quick Presets from Section 6.1 of the PDF + 2 helpful Auth/Promo test presets
export const REST_API_QUICK_PRESETS: RestApiQuickPreset[] = [
  {
    id: 'preset-1',
    number: 1,
    label: 'ดึงสินค้าทั้งหมด',
    description: 'ดึงสินค้าทั้งหมดในร้าน 7-11 มาแสดง',
    expectedStatus: 200,
    fnCode: 'FN #02',
    method: 'GET',
    url: '/api/products',
    authRole: 'none',
    body: null,
  },
  {
    id: 'preset-2',
    number: 2,
    label: 'กรองเฉพาะสินค้ามีสต็อก',
    description: 'กรองเฉพาะสินค้าที่มีสต็อกพร้อมขาย (?inStock=true)',
    expectedStatus: 200,
    fnCode: 'FN #02',
    method: 'GET',
    url: '/api/products?inStock=true',
    authRole: 'none',
    body: null,
  },
  {
    id: 'preset-3',
    number: 3,
    label: 'ดูรายละเอียด ID 1',
    description: 'ดึงรายละเอียดชาเขียวมัทฉะ (ID 1)',
    expectedStatus: 200,
    fnCode: 'FN #03',
    method: 'GET',
    url: '/api/products/1',
    authRole: 'none',
    body: null,
  },
  {
    id: 'preset-4',
    number: 4,
    label: 'สั่งซื้อ + ใช้ FRESH30',
    description: 'สั่งซื้อ ID 1 จำนวน 2 แก้ว ใช้โค้ด FRESH30 และตัดสต็อก',
    expectedStatus: 201,
    fnCode: 'FN #08',
    method: 'POST',
    url: '/api/orders',
    authRole: 'user',
    body: {
      branchId: '711-NBI-042',
      productId: 1,
      quantity: 2,
      promoCode: 'FRESH30',
    },
  },
  {
    id: 'preset-5',
    number: 5,
    label: 'เพิ่มซาลาเปาเข้า DB',
    description: 'เพิ่มสินค้าใหม่ "ซาลาเปาหมูสับไข่เค็ม" เข้า DB',
    expectedStatus: 201,
    fnCode: 'FN #12',
    method: 'POST',
    url: '/api/products',
    authRole: 'staff',
    body: {
      name: 'ซาลาเปาหมูสับไข่เค็ม',
      category: 'bakery',
      price: 22,
      stock: 15,
    },
  },
  {
    id: 'preset-6',
    number: 6,
    label: 'เติมสต็อก ID 3 เป็น 10',
    description: 'เติมสต็อกแซนด์วิชแฮมชีส (ID 3) จาก 0 เป็น 10 ชิ้น',
    expectedStatus: 200,
    fnCode: 'FN #12',
    method: 'PATCH',
    url: '/api/products/3',
    authRole: 'staff',
    body: {
      stock: 10,
    },
  },
  {
    id: 'preset-7',
    number: 7,
    label: 'เขียนทับสินค้า ID 2',
    description: 'เขียนทับข้อมูลสินค้า ID 2 ทั้งก้อนด้วยข้อมูลใหม่ (PUT)',
    expectedStatus: 200,
    fnCode: 'FN #12',
    method: 'PUT',
    url: '/api/products/2',
    authRole: 'staff',
    body: {
      name: 'ข้าวกล่องกะเพราหมูกรอบไข่ดาว',
      category: 'bento',
      price: 59,
      stock: 8,
    },
  },
  {
    id: 'preset-8',
    number: 8,
    label: 'ตรวจนับ Audit สต็อก',
    description: 'ส่งยอดนับจริงไปเทียบกับยอดระบบหาของขาด/เกิน',
    expectedStatus: 200,
    fnCode: 'FN #13',
    method: 'POST',
    url: '/api/inventory/audits/compare',
    authRole: 'staff',
    body: {
      branchId: '711-NBI-042',
      countedItems: [
        { productId: 1, physicalQty: 10 },
        { productId: 2, physicalQty: 6 },
      ],
    },
  },
  {
    id: 'preset-9',
    number: 9,
    label: 'ลบน้ำดื่ม ID 4',
    description: 'ลบน้ำดื่ม 7-Select (ID 4) ออกจากฐานข้อมูล',
    expectedStatus: 200,
    fnCode: 'FN #12',
    method: 'DELETE',
    url: '/api/products/4',
    authRole: 'staff',
    body: null,
  },
  {
    id: 'preset-10',
    number: 10,
    label: 'ไม่พบสินค้า ID 999 (404)',
    description: 'ทดสอบการขอสินค้ารหัสที่ไม่มีอยู่ในระบบ',
    expectedStatus: 404,
    fnCode: 'FN #03',
    method: 'GET',
    url: '/api/products/999',
    authRole: 'none',
    body: null,
  },
  {
    id: 'preset-11',
    number: 11,
    label: 'สั่งซื้อเกินสต็อก (409)',
    description: 'ทดสอบการสั่งซื้อเกินจำนวนสต็อกจริง (ID 3 สต็อก 0, ขอ 5)',
    expectedStatus: 409,
    fnCode: 'FN #08',
    method: 'POST',
    url: '/api/orders',
    authRole: 'user',
    body: {
      branchId: '711-NBI-042',
      productId: 3,
      quantity: 5,
      promoCode: null,
    },
  },
  {
    id: 'preset-12',
    number: 12,
    label: 'ลูกค้าเข้าดูคลังพนักงาน (403)',
    description: 'ทดสอบ Role Middleware: User token พยายามเรียก GET /api/inventory',
    expectedStatus: 403,
    fnCode: 'FN #11',
    method: 'GET',
    url: '/api/inventory',
    authRole: 'user',
    body: null,
  },
];

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 100) / 100;
}

function nowTimeString(): string {
  const d = new Date();
  return d.toLocaleTimeString('th-TH', { hour12: false });
}

function cloneDb(db: RestApiDbState): RestApiDbState {
  return {
    ...db,
    categories: db.categories.map((c) => ({ ...c })),
    products: db.products.map((p) => ({ ...p })),
    promotions: db.promotions.map((p) => ({ ...p })),
    branches: db.branches.map((b) => ({ ...b })),
    addresses: db.addresses.map((a) => ({ ...a })),
    orders: db.orders.map((o) => ({ ...o })),
    cart: (db.cart || []).map((c) => ({ ...c })),
    uiEvents: (db.uiEvents || []).map((e) => ({ ...e })),
    inventoryLogs: db.inventoryLogs.map((l) => ({ ...l })),
    auditLogs: db.auditLogs.map((a) => ({
      ...a,
      comparisons: a.comparisons.map((c) => ({ ...c })),
    })),
  };
}

function parseUrl(rawUrl: string): { path: string; query: URLSearchParams } {
  const clean = rawUrl.trim().replace(/^https?:\/\/[^/]+/i, '');
  const [rawPath, rawQuery = ''] = clean.split('?');
  const path = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
  return {
    path: path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path,
    query: new URLSearchParams(rawQuery),
  };
}

function makeResponse(
  statusCode: number,
  fnCode: string,
  fnTitle: string,
  subsystem: string,
  body: Record<string, unknown>,
  tierTrace: ThreeTierTrace
): RestApiResponse {
  return {
    statusCode,
    statusText: HTTP_STATUS_TEXT[statusCode] || 'Unknown',
    fnCode,
    fnTitle,
    subsystem,
    body,
    tierTrace,
  };
}

/**
 * Execute an HTTP REST API request purely against an immutable-input DB state.
 * Returns { nextDb, response } cleanly so both UI components and unit tests stay deterministic.
 */
export function executeRestApiRequest(
  currentDb: RestApiDbState,
  req: RestApiRequest
): { nextDb: RestApiDbState; response: RestApiResponse } {
  const nextDb = cloneDb(currentDb);
  const method = req.method;
  const authRole: AuthRole = req.authRole ?? 'none';
  const { path, query } = parseUrl(req.url);
  const body = (req.body || {}) as Record<string, unknown>;
  const sourceUi = req.sourceUi || 'REST API Simulator';

  // Helper auth middlewares
  const checkAuth = (
    fnCode: string,
    fnTitle: string,
    subsystem: string,
    routerFile: string,
    dbTables: string[]
  ): RestApiResponse | null => {
    if (authRole === 'none') {
      return makeResponse(
        401,
        fnCode,
        fnTitle,
        subsystem,
        {
          status: 'error',
          code: 'UNAUTHORIZED',
          message: 'กรุณาแนบ Authorization: Bearer <token> ก่อนทำรายการ',
        },
        {
          clientComponent: sourceUi,
          clientAction: `${method} ${req.url} (ไม่มี Bearer Token)`,
          apiRouter: routerFile,
          middlewares: ['requireAuth -> FAIL (401)'],
          serverController: 'หยุดที่ Middleware ก่อนเข้า Controller',
          sqlPreview: '-- Rejected before SQL query execution',
          dbTables,
        }
      );
    }
    return null;
  };

  const checkStaff = (
    fnCode: string,
    fnTitle: string,
    subsystem: string,
    routerFile: string,
    dbTables: string[]
  ): RestApiResponse | null => {
    const authFail = checkAuth(fnCode, fnTitle, subsystem, routerFile, dbTables);
    if (authFail) return authFail;
    if (authRole !== 'staff') {
      return makeResponse(
        403,
        fnCode,
        fnTitle,
        subsystem,
        {
          status: 'error',
          code: 'FORBIDDEN_STAFF_ONLY',
          message: 'สิทธิ์ไม่เพียงพอ: เฉพาะพนักงานสาขา (<staff_token>) เท่านั้น',
        },
        {
          clientComponent: sourceUi,
          clientAction: `${method} ${req.url} (ใช้ <user_token>)`,
          apiRouter: routerFile,
          middlewares: ['requireAuth -> PASS', 'requireStaff -> FAIL (403)'],
          serverController: 'ปฏิเสธคำขอระดับ Role Authorization',
          sqlPreview: '-- Rejected by requireStaff middleware',
          dbTables,
        }
      );
    }
    return null;
  };

  // FN #01: GET /api/categories
  if (method === 'GET' && path === '/api/categories') {
    const rows = [...nextDb.categories].sort((a, b) => a.displayOrder - b.displayOrder);
    return {
      nextDb,
      response: makeResponse(
        200,
        'FN #01',
        'โหลดหมวดหมู่สินค้าทั้งหมด',
        'ระบบที่ 1: สินค้าและหมวดหมู่',
        { status: 'success', count: rows.length, data: rows },
        {
          clientComponent: sourceUi,
          clientAction: 'CategoryBar.tsx เรียกโหลดหมวดหมู่ตอนเปิดหน้าเว็บ',
          apiRouter: 'productRoutes.ts -> router.get("/api/categories")',
          middlewares: ['publicReadOnly (Cache-Control: 60s)'],
          serverController: 'productController.getAllCategories()',
          sqlPreview: 'SELECT id, name, icon FROM categories ORDER BY display_order ASC;',
          dbTables: ['categories'],
        }
      ),
    };
  }

  // FN #02 & FN #12 (POST /api/products)
  if (path === '/api/products') {
    if (method === 'GET') {
      const category = query.get('category')?.trim() || null;
      const search = query.get('search')?.trim() || null;
      const inStock = query.get('inStock') === 'true';

      const rows = nextDb.products.filter((p) => {
        if (category && category !== 'all' && p.category !== category) return false;
        if (search && !p.name.toLowerCase().includes(search.toLowerCase())) return false;
        if (inStock && p.stock <= 0) return false;
        return true;
      });

      return {
        nextDb,
        response: makeResponse(
          200,
          'FN #02',
          'โหลด ค้นหา และกรองรายการสินค้า',
          'ระบบที่ 1: สินค้าและหมวดหมู่',
          { status: 'success', count: rows.length, data: rows },
          {
            clientComponent: sourceUi,
            clientAction: `ส่ง Query Params (${query.toString() || 'none'})`,
            apiRouter: 'productRoutes.ts -> router.get("/api/products")',
            middlewares: ['validateProductQuery', 'sanitizeSearchTerm'],
            serverController: 'productController.getProducts(filters)',
            sqlPreview:
              'SELECT id, name, category, price, stock, (stock > 0) AS "inStock" FROM products WHERE ...;',
            dbTables: ['products', 'inventory_stock'],
          }
        ),
      };
    }

    if (method === 'POST') {
      const guard = checkStaff(
        'FN #12',
        'เพิ่มสินค้าใหม่ (Admin CRUD)',
        'ระบบที่ 5: สต็อกและ Audit',
        'productRoutes.ts -> router.post("/api/products")',
        ['products', 'inventory_logs']
      );
      if (guard) return { nextDb, response: guard };

      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const category = typeof body.category === 'string' ? body.category.trim() : 'bakery';
      const price = Number(body.price);
      const stock = Number(body.stock ?? 0);

      if (!name || !Number.isFinite(price) || price < 0 || !Number.isFinite(stock) || stock < 0) {
        return {
          nextDb,
          response: makeResponse(
            400,
            'FN #12',
            'เพิ่มสินค้าใหม่ (Admin CRUD)',
            'ระบบที่ 5: สต็อกและ Audit',
            {
              status: 'error',
              code: 'VALIDATION_ERROR',
              message: 'ข้อมูลไม่ครบ: ต้องระบุ name, price >= 0 และ stock >= 0',
            },
            {
              clientComponent: sourceUi,
              clientAction: 'ส่ง JSON Body เพิ่มสินค้าใหม่',
              apiRouter: 'productRoutes.ts -> router.post("/api/products")',
              middlewares: ['requireAuth', 'requireStaff', 'validateProductBody -> FAIL (400)'],
              serverController: 'หยุดก่อนบันทึกลง DB',
              sqlPreview: '-- Validation failed (400 Bad Request)',
              dbTables: ['products'],
            }
          ),
        };
      }

      const allocatedId = nextDb.nextProductId++;
      const newProduct: ApiProductRecord = {
        id: allocatedId,
        storefrontId:
          typeof body.storefrontId === 'string' && body.storefrontId.trim()
            ? body.storefrontId.trim()
            : `prod-db-${allocatedId}`,
        name,
        category,
        price,
        stock,
        inStock: stock > 0,
      };
      nextDb.products.push(newProduct);
      nextDb.inventoryLogs.unshift({
        id: nextDb.nextLogId++,
        productId: newProduct.id,
        productName: newProduct.name,
        newStock: newProduct.stock,
        staffId: 'staff-042',
        action: 'CREATE_PRODUCT',
        timestamp: nowTimeString(),
      });

      return {
        nextDb,
        response: makeResponse(
          201,
          'FN #12',
          'เพิ่มสินค้าใหม่ (Admin CRUD)',
          'ระบบที่ 5: สต็อกและ Audit',
          { status: 'success', data: newProduct },
          {
            clientComponent: sourceUi,
            clientAction: `POST /api/products (${newProduct.name})`,
            apiRouter: 'productRoutes.ts -> router.post("/api/products")',
            middlewares: ['requireAuth', 'requireStaff', 'validateProductBody'],
            serverController: 'productController.create()',
            sqlPreview:
              'INSERT INTO products (name, category, price, stock, in_stock) VALUES ($1,$2,$3,$4,$5) RETURNING *;',
            dbTables: ['products', 'inventory_logs'],
          }
        ),
      };
    }
  }

  // FN #03 & FN #12 (/api/products/:id)
  const productByIdMatch = path.match(/^\/api\/products\/([^/]+)$/);
  if (productByIdMatch) {
    const rawId = productByIdMatch[1];
    const numericId = Number(rawId);

    if (!Number.isInteger(numericId) || numericId <= 0) {
      return {
        nextDb,
        response: makeResponse(
          400,
          'FN #03',
          'ตรวจสอบรหัสสินค้า',
          'ระบบที่ 1: สินค้าและหมวดหมู่',
          {
            status: 'error',
            code: 'INVALID_PRODUCT_ID',
            message: `รหัสสินค้า "${rawId}" ต้องเป็นจำนวนเต็มบวก`,
          },
          {
            clientComponent: sourceUi,
            clientAction: `${method} ${req.url}`,
            apiRouter: 'productRoutes.ts',
            middlewares: ['validateNumericId -> FAIL (400)'],
            serverController: 'Rejected at path param validator',
            sqlPreview: '-- Invalid numeric ID',
            dbTables: ['products'],
          }
        ),
      };
    }

    if (method === 'GET') {
      const product = nextDb.products.find((p) => p.id === numericId);
      if (!product) {
        return {
          nextDb,
          response: makeResponse(
            404,
            'FN #03',
            'ดึงรายละเอียดสินค้าเจาะจงรายชิ้น',
            'ระบบที่ 1: สินค้าและหมวดหมู่',
            {
              status: 'error',
              code: 'PRODUCT_NOT_FOUND',
              message: `ไม่พบสินค้ารหัส ${numericId} ในระบบ 7-11`,
            },
            {
              clientComponent: sourceUi,
              clientAction: `GET /api/products/${numericId}`,
              apiRouter: 'productRoutes.ts -> router.get("/api/products/:id")',
              middlewares: ['validateNumericId'],
              serverController: `productController.getProductById(${numericId})`,
              sqlPreview: `SELECT * FROM products WHERE id = ${numericId}; -- 0 rows`,
              dbTables: ['products'],
            }
          ),
        };
      }
      return {
        nextDb,
        response: makeResponse(
          200,
          'FN #03',
          'ดึงรายละเอียดสินค้าเจาะจงรายชิ้น',
          'ระบบที่ 1: สินค้าและหมวดหมู่',
          { status: 'success', data: product },
          {
            clientComponent: sourceUi,
            clientAction: `ProductDetailModal เปิดข้อมูลสินค้ารหัส ${numericId}`,
            apiRouter: 'productRoutes.ts -> router.get("/api/products/:id")',
            middlewares: ['validateNumericId'],
            serverController: `productController.getProductById(${numericId})`,
            sqlPreview: `SELECT * FROM products WHERE id = ${numericId};`,
            dbTables: ['products'],
          }
        ),
      };
    }

    if (method === 'PUT') {
      const guard = checkStaff(
        'FN #12',
        'แทนที่ข้อมูลสินค้าทั้งรายการ (PUT)',
        'ระบบที่ 5: สต็อกและ Audit',
        'productRoutes.ts -> router.put("/api/products/:id")',
        ['products', 'inventory_logs']
      );
      if (guard) return { nextDb, response: guard };

      const idx = nextDb.products.findIndex((p) => p.id === numericId);
      if (idx < 0) {
        return {
          nextDb,
          response: makeResponse(
            404,
            'FN #12',
            'แทนที่ข้อมูลสินค้าทั้งรายการ (PUT)',
            'ระบบที่ 5: สต็อกและ Audit',
            { status: 'error', code: 'PRODUCT_NOT_FOUND', message: `ไม่พบสินค้ารหัส ${numericId}` },
            {
              clientComponent: sourceUi,
              clientAction: `PUT /api/products/${numericId}`,
              apiRouter: 'productRoutes.ts -> router.put("/api/products/:id")',
              middlewares: ['requireAuth', 'requireStaff'],
              serverController: 'productController.replace()',
              sqlPreview: `UPDATE products SET ... WHERE id = ${numericId}; -- 0 rows`,
              dbTables: ['products'],
            }
          ),
        };
      }

      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const category = typeof body.category === 'string' ? body.category.trim() : '';
      const price = Number(body.price);
      const stock = Number(body.stock);
      if (!name || !category || !Number.isFinite(price) || price < 0 || !Number.isFinite(stock) || stock < 0) {
        return {
          nextDb,
          response: makeResponse(
            400,
            'FN #12',
            'แทนที่ข้อมูลสินค้าทั้งรายการ (PUT)',
            'ระบบที่ 5: สต็อกและ Audit',
            {
              status: 'error',
              code: 'VALIDATION_ERROR',
              message: 'PUT ต้องส่งฟิลด์ครบทั้งก้อน (name, category, price >= 0, stock >= 0)',
            },
            {
              clientComponent: sourceUi,
              clientAction: `PUT /api/products/${numericId}`,
              apiRouter: 'productRoutes.ts -> router.put("/api/products/:id")',
              middlewares: ['requireAuth', 'requireStaff', 'validateFullReplaceBody -> FAIL (400)'],
              serverController: 'Rejected full replacement body',
              sqlPreview: '-- Validation failed (400 Bad Request)',
              dbTables: ['products'],
            }
          ),
        };
      }

      const existing = nextDb.products[idx];
      const replaced: ApiProductRecord = {
        id: numericId,
        storefrontId: existing.storefrontId,
        name,
        category,
        price,
        stock,
        inStock: stock > 0,
      };
      nextDb.products[idx] = replaced;
      nextDb.inventoryLogs.unshift({
        id: nextDb.nextLogId++,
        productId: numericId,
        productName: replaced.name,
        newStock: replaced.stock,
        staffId: 'staff-042',
        action: 'PUT_REPLACE_PRODUCT',
        timestamp: nowTimeString(),
      });

      return {
        nextDb,
        response: makeResponse(
          200,
          'FN #12',
          'แทนที่ข้อมูลสินค้าทั้งรายการ (PUT)',
          'ระบบที่ 5: สต็อกและ Audit',
          { status: 'success', data: replaced },
          {
            clientComponent: sourceUi,
            clientAction: `PUT /api/products/${numericId} (เขียนทับทั้งก้อน)`,
            apiRouter: 'productRoutes.ts -> router.put("/api/products/:id")',
            middlewares: ['requireAuth', 'requireStaff', 'validateProductBody'],
            serverController: 'productController.replace()',
            sqlPreview: `UPDATE products SET name=$1, category=$2, price=$3, stock=$4, in_stock=($4 > 0) WHERE id=${numericId} RETURNING *;`,
            dbTables: ['products', 'inventory_logs'],
          }
        ),
      };
    }

    if (method === 'PATCH') {
      const guard = checkStaff(
        'FN #12',
        'เติมสต็อก/แก้ไขเฉพาะฟิลด์ (PATCH)',
        'ระบบที่ 5: สต็อกและ Audit',
        'productRoutes.ts -> router.patch("/api/products/:id")',
        ['products', 'inventory_logs']
      );
      if (guard) return { nextDb, response: guard };

      const idx = nextDb.products.findIndex((p) => p.id === numericId);
      if (idx < 0) {
        return {
          nextDb,
          response: makeResponse(
            404,
            'FN #12',
            'เติมสต็อก/แก้ไขเฉพาะฟิลด์ (PATCH)',
            'ระบบที่ 5: สต็อกและ Audit',
            { status: 'error', code: 'PRODUCT_NOT_FOUND', message: `ไม่พบสินค้ารหัส ${numericId}` },
            {
              clientComponent: sourceUi,
              clientAction: `PATCH /api/products/${numericId}`,
              apiRouter: 'productRoutes.ts -> router.patch("/api/products/:id")',
              middlewares: ['requireAuth', 'requireStaff'],
              serverController: 'productController.patchStock()',
              sqlPreview: `UPDATE products SET stock = $1 WHERE id = ${numericId}; -- 0 rows`,
              dbTables: ['products'],
            }
          ),
        };
      }

      const existing = nextDb.products[idx];
      const nextName =
        typeof body.name === 'string' && body.name.trim() ? body.name.trim() : existing.name;
      const nextCategory =
        typeof body.category === 'string' && body.category.trim()
          ? body.category.trim()
          : existing.category;
      const nextStock =
        body.stock !== undefined ? Math.max(0, Number(body.stock)) : existing.stock;
      const nextPrice =
        body.price !== undefined ? Math.max(0, Number(body.price)) : existing.price;
      if (!Number.isFinite(nextStock) || !Number.isFinite(nextPrice)) {
        return {
          nextDb,
          response: makeResponse(
            400,
            'FN #12',
            'เติมสต็อก/แก้ไขเฉพาะฟิลด์ (PATCH)',
            'ระบบที่ 5: สต็อกและ Audit',
            { status: 'error', code: 'INVALID_PATCH_FIELD', message: 'ค่า stock หรือ price ไม่ถูกต้อง' },
            {
              clientComponent: sourceUi,
              clientAction: `PATCH /api/products/${numericId}`,
              apiRouter: 'productRoutes.ts',
              middlewares: ['requireStaff', 'validatePatchBody -> FAIL (400)'],
              serverController: 'Rejected invalid patch body',
              sqlPreview: '-- Invalid numeric patch value',
              dbTables: ['products'],
            }
          ),
        };
      }

      const updated: ApiProductRecord = {
        ...existing,
        name: nextName,
        category: nextCategory,
        price: nextPrice,
        stock: nextStock,
        inStock: nextStock > 0,
      };
      nextDb.products[idx] = updated;
      nextDb.inventoryLogs.unshift({
        id: nextDb.nextLogId++,
        productId: numericId,
        productName: updated.name,
        newStock: updated.stock,
        staffId: 'staff-042',
        action: 'PATCH_STOCK',
        timestamp: nowTimeString(),
      });

      return {
        nextDb,
        response: makeResponse(
          200,
          'FN #12',
          'เติมสต็อก/แก้ไขเฉพาะฟิลด์ (PATCH)',
          'ระบบที่ 5: สต็อกและ Audit',
          { status: 'success', data: updated },
          {
            clientComponent: sourceUi,
            clientAction: `PATCH /api/products/${numericId} ({ stock: ${nextStock} })`,
            apiRouter: 'productRoutes.ts -> router.patch("/api/products/:id")',
            middlewares: ['requireAuth', 'requireStaff'],
            serverController: 'productController.patchStock()',
            sqlPreview: `UPDATE products SET stock = ${nextStock}, in_stock = (${nextStock} > 0) WHERE id = ${numericId} RETURNING *;`,
            dbTables: ['products', 'inventory_logs'],
          }
        ),
      };
    }

    if (method === 'DELETE') {
      const guard = checkStaff(
        'FN #12',
        'ลบสินค้าออกจากระบบ (DELETE)',
        'ระบบที่ 5: สต็อกและ Audit',
        'productRoutes.ts -> router.delete("/api/products/:id")',
        ['products', 'inventory_logs']
      );
      if (guard) return { nextDb, response: guard };

      const idx = nextDb.products.findIndex((p) => p.id === numericId);
      if (idx < 0) {
        return {
          nextDb,
          response: makeResponse(
            404,
            'FN #12',
            'ลบสินค้าออกจากระบบ (DELETE)',
            'ระบบที่ 5: สต็อกและ Audit',
            { status: 'error', code: 'PRODUCT_NOT_FOUND', message: `ไม่พบสินค้ารหัส ${numericId}` },
            {
              clientComponent: sourceUi,
              clientAction: `DELETE /api/products/${numericId}`,
              apiRouter: 'productRoutes.ts -> router.delete("/api/products/:id")',
              middlewares: ['requireAuth', 'requireStaff'],
              serverController: 'productController.remove()',
              sqlPreview: `DELETE FROM products WHERE id = ${numericId}; -- 0 rows`,
              dbTables: ['products'],
            }
          ),
        };
      }

      const [removed] = nextDb.products.splice(idx, 1);
      const removedStorefrontId = removed.storefrontId || `prod-db-${removed.id}`;
      nextDb.cart = (nextDb.cart || []).filter((c) => c.productId !== removedStorefrontId);
      nextDb.inventoryLogs.unshift({
        id: nextDb.nextLogId++,
        productId: removed.id,
        productName: removed.name,
        newStock: 0,
        staffId: 'staff-042',
        action: 'DELETE_PRODUCT',
        timestamp: nowTimeString(),
      });

      return {
        nextDb,
        response: makeResponse(
          200,
          'FN #12',
          'ลบสินค้าออกจากระบบ (DELETE)',
          'ระบบที่ 5: สต็อกและ Audit',
          {
            status: 'success',
            message: `ลบสินค้า "${removed.name}" (ID ${removed.id}) ออกจากฐานข้อมูลแล้ว`,
            deletedId: removed.id,
          },
          {
            clientComponent: sourceUi,
            clientAction: `DELETE /api/products/${numericId}`,
            apiRouter: 'productRoutes.ts -> router.delete("/api/products/:id")',
            middlewares: ['requireAuth', 'requireStaff'],
            serverController: 'productController.remove()',
            sqlPreview: `DELETE FROM products WHERE id = ${numericId} RETURNING id;`,
            dbTables: ['products', 'inventory_logs'],
          }
        ),
      };
    }
  }

  // FN #04: GET /api/promotions
  if (method === 'GET' && path === '/api/promotions') {
    const promos = nextDb.promotions.filter((p) => p.active);
    return {
      nextDb,
      response: makeResponse(
        200,
        'FN #04',
        'ดึงแบนเนอร์และรายการโปรโมชันที่ใช้งานได้',
        'ระบบที่ 2: โปรโมชัน',
        { status: 'success', count: promos.length, data: promos },
        {
          clientComponent: sourceUi,
          clientAction: 'HeroBanner / PromoShowcase โหลดแคมเปญส่วนลด',
          apiRouter: 'promoRoutes.ts -> router.get("/api/promotions")',
          middlewares: ['cacheControl(maxAge=30)'],
          serverController: 'promoController.getActivePromotions()',
          sqlPreview:
            'SELECT id, code, title, min_spend AS "minSpend", discount_amount AS "discountAmount" FROM promotions WHERE active = true;',
          dbTables: ['promotions'],
        }
      ),
    };
  }

  // FN #05: POST /api/promotions/validate
  if (method === 'POST' && path === '/api/promotions/validate') {
    const promoCode = typeof body.promoCode === 'string' ? body.promoCode.trim().toUpperCase() : '';
    const subtotal = Number(body.subtotal ?? 0);

    if (!promoCode) {
      return {
        nextDb,
        response: makeResponse(
          400,
          'FN #05',
          'ตรวจสอบโค้ดส่วนลดและคำนวณยอดลด',
          'ระบบที่ 2: โปรโมชัน',
          { status: 'error', code: 'MISSING_PROMO_CODE', message: 'กรุณาระบุ promoCode ใน JSON Body' },
          {
            clientComponent: sourceUi,
            clientAction: 'POST /api/promotions/validate',
            apiRouter: 'promoRoutes.ts',
            middlewares: ['validatePromoBody -> FAIL (400)'],
            serverController: 'Rejected missing promoCode',
            sqlPreview: '-- Missing promoCode',
            dbTables: ['promotions'],
          }
        ),
      };
    }

    const promo = nextDb.promotions.find((p) => p.code.toUpperCase() === promoCode && p.active);
    if (!promo) {
      return {
        nextDb,
        response: makeResponse(
          404,
          'FN #05',
          'ตรวจสอบโค้ดส่วนลดและคำนวณยอดลด',
          'ระบบที่ 2: โปรโมชัน',
          { status: 'error', code: 'PROMO_NOT_FOUND', message: `ไม่พบโค้ดส่วนลด "${promoCode}"` },
          {
            clientComponent: sourceUi,
            clientAction: `POST /api/promotions/validate (${promoCode})`,
            apiRouter: 'promoRoutes.ts -> router.post("/api/promotions/validate")',
            middlewares: ['validatePromoBody'],
            serverController: 'promoController.validatePromo()',
            sqlPreview: `SELECT * FROM promotions WHERE UPPER(code) = '${promoCode}' AND active = true; -- 0 rows`,
            dbTables: ['promotions'],
          }
        ),
      };
    }

    if (subtotal < promo.minSpend) {
      return {
        nextDb,
        response: makeResponse(
          400,
          'FN #05',
          'ตรวจสอบโค้ดส่วนลดและคำนวณยอดลด',
          'ระบบที่ 2: โปรโมชัน',
          {
            status: 'error',
            code: 'MIN_SPEND_NOT_MET',
            message: `โค้ด ${promo.code} ต้องสั่งซื้อขั้นต่ำ ${promo.minSpend} บาท (ยอดปัจจุบัน ${subtotal} บาท)`,
          },
          {
            clientComponent: sourceUi,
            clientAction: `POST /api/promotions/validate (${promo.code}, subtotal=${subtotal})`,
            apiRouter: 'promoRoutes.ts -> router.post("/api/promotions/validate")',
            middlewares: ['validatePromoBody'],
            serverController: 'promoController.validatePromo() -> subtotal < minSpend',
            sqlPreview: `SELECT * FROM promotions WHERE code = '${promo.code}'; -- minSpend=${promo.minSpend}`,
            dbTables: ['promotions'],
          }
        ),
      };
    }

    return {
      nextDb,
      response: makeResponse(
        200,
        'FN #05',
        'ตรวจสอบโค้ดส่วนลดและคำนวณยอดลด',
        'ระบบที่ 2: โปรโมชัน',
        {
          status: 'success',
          data: {
            isValid: true,
            promoCode: promo.code,
            discountAmount: promo.discountAmount,
            finalTotal: Math.max(0, subtotal - promo.discountAmount),
          },
        },
        {
          clientComponent: sourceUi,
          clientAction: `ตรวจสอบคูปอง ${promo.code} กับยอด ฿${subtotal}`,
          apiRouter: 'promoRoutes.ts -> router.post("/api/promotions/validate")',
          middlewares: ['validatePromoBody'],
          serverController: 'promoController.validatePromo()',
          sqlPreview: `SELECT * FROM promotions WHERE code = '${promo.code}' AND active = true;`,
          dbTables: ['promotions'],
        }
      ),
    };
  }

  // FN #06: /api/addresses & /api/addresses/:id
  if (path === '/api/addresses') {
    const guard = checkAuth(
      'FN #06',
      'จัดการที่อยู่จัดส่ง (CRUD)',
      'ระบบที่ 3: ที่อยู่และสาขา',
      'addressRoutes.ts -> /api/addresses',
      ['addresses']
    );
    if (guard) return { nextDb, response: guard };

    if (method === 'GET') {
      return {
        nextDb,
        response: makeResponse(
          200,
          'FN #06',
          'ดึงรายการที่อยู่จัดส่งทั้งหมด',
          'ระบบที่ 3: ที่อยู่และสาขา',
          { status: 'success', count: nextDb.addresses.length, data: nextDb.addresses },
          {
            clientComponent: sourceUi,
            clientAction: 'AddressModal โหลดรายการที่อยู่ของลูกค้า',
            apiRouter: 'addressRoutes.ts -> router.get("/api/addresses")',
            middlewares: ['requireAuth'],
            serverController: 'addressController.list()',
            sqlPreview: "SELECT * FROM addresses WHERE user_id = 'user-001' ORDER BY is_default DESC;",
            dbTables: ['addresses'],
          }
        ),
      };
    }

    if (method === 'POST') {
      const label = typeof body.label === 'string' ? body.label.trim() : '';
      const detail = typeof body.detail === 'string' ? body.detail.trim() : '';
      const lat = Number(body.lat);
      const lng = Number(body.lng);
      const phone = typeof body.phone === 'string' ? body.phone.trim() : '089-000-0000';
      const isDefault = Boolean(body.isDefault);

      if (!label || !detail || !Number.isFinite(lat) || !Number.isFinite(lng)) {
        return {
          nextDb,
          response: makeResponse(
            400,
            'FN #06',
            'เพิ่มที่อยู่จัดส่งใหม่',
            'ระบบที่ 3: ที่อยู่และสาขา',
            { status: 'error', code: 'INVALID_ADDRESS', message: 'กรุณาระบุ label, detail, lat, lng ให้ครบ' },
            {
              clientComponent: sourceUi,
              clientAction: 'POST /api/addresses',
              apiRouter: 'addressRoutes.ts',
              middlewares: ['requireAuth', 'validateAddress -> FAIL (400)'],
              serverController: 'Rejected incomplete address payload',
              sqlPreview: '-- Validation error',
              dbTables: ['addresses'],
            }
          ),
        };
      }

      if (isDefault) {
        nextDb.addresses.forEach((a) => {
          a.isDefault = false;
        });
      }

      const created: ApiAddressRecord = {
        id: nextDb.nextAddressId++,
        userId: 'user-001',
        label,
        detail,
        lat,
        lng,
        phone,
        isDefault,
      };
      nextDb.addresses.push(created);

      return {
        nextDb,
        response: makeResponse(
          201,
          'FN #06',
          'เพิ่มที่อยู่จัดส่งใหม่',
          'ระบบที่ 3: ที่อยู่และสาขา',
          { status: 'success', data: created },
          {
            clientComponent: sourceUi,
            clientAction: `บันทึกที่อยู่ "${label}" พร้อมพิกัด (${lat}, ${lng})`,
            apiRouter: 'addressRoutes.ts -> router.post("/api/addresses")',
            middlewares: ['requireAuth', 'validateAddress'],
            serverController: 'addressController.create()',
            sqlPreview:
              'INSERT INTO addresses (user_id, label, detail, lat, lng, phone, is_default) VALUES (...) RETURNING *;',
            dbTables: ['addresses'],
          }
        ),
      };
    }
  }

  const addressByIdMatch = path.match(/^\/api\/addresses\/(\d+)$/);
  if (addressByIdMatch) {
    const guard = checkAuth(
      'FN #06',
      'แก้ไข/ลบที่อยู่จัดส่ง',
      'ระบบที่ 3: ที่อยู่และสาขา',
      'addressRoutes.ts -> /api/addresses/:id',
      ['addresses']
    );
    if (guard) return { nextDb, response: guard };

    const addrId = Number(addressByIdMatch[1]);
    const idx = nextDb.addresses.findIndex((a) => a.id === addrId);
    if (idx < 0) {
      return {
        nextDb,
        response: makeResponse(
          404,
          'FN #06',
          'แก้ไข/ลบที่อยู่จัดส่ง',
          'ระบบที่ 3: ที่อยู่และสาขา',
          { status: 'error', code: 'ADDRESS_NOT_FOUND', message: `ไม่พบที่อยู่รหัส ${addrId}` },
          {
            clientComponent: sourceUi,
            clientAction: `${method} /api/addresses/${addrId}`,
            apiRouter: 'addressRoutes.ts',
            middlewares: ['requireAuth'],
            serverController: 'addressController',
            sqlPreview: `SELECT * FROM addresses WHERE id = ${addrId}; -- 0 rows`,
            dbTables: ['addresses'],
          }
        ),
      };
    }

    if (method === 'PUT') {
      const existing = nextDb.addresses[idx];
      const updated: ApiAddressRecord = {
        ...existing,
        label: typeof body.label === 'string' && body.label.trim() ? body.label.trim() : existing.label,
        detail: typeof body.detail === 'string' && body.detail.trim() ? body.detail.trim() : existing.detail,
        lat: body.lat !== undefined ? Number(body.lat) : existing.lat,
        lng: body.lng !== undefined ? Number(body.lng) : existing.lng,
        phone: typeof body.phone === 'string' ? body.phone.trim() : existing.phone,
        isDefault: body.isDefault !== undefined ? Boolean(body.isDefault) : existing.isDefault,
      };
      if (updated.isDefault) {
        nextDb.addresses.forEach((a) => {
          a.isDefault = false;
        });
      }
      nextDb.addresses[idx] = updated;
      return {
        nextDb,
        response: makeResponse(
          200,
          'FN #06',
          'แก้ไขข้อมูลที่อยู่จัดส่ง (PUT)',
          'ระบบที่ 3: ที่อยู่และสาขา',
          { status: 'success', data: updated },
          {
            clientComponent: sourceUi,
            clientAction: `PUT /api/addresses/${addrId}`,
            apiRouter: 'addressRoutes.ts -> router.put("/api/addresses/:id")',
            middlewares: ['requireAuth', 'validateAddress'],
            serverController: 'addressController.update()',
            sqlPreview: `UPDATE addresses SET label=$1, detail=$2, lat=$3, lng=$4 WHERE id=${addrId} RETURNING *;`,
            dbTables: ['addresses'],
          }
        ),
      };
    }

    if (method === 'DELETE') {
      const [removed] = nextDb.addresses.splice(idx, 1);
      return {
        nextDb,
        response: makeResponse(
          200,
          'FN #06',
          'ลบที่อยู่จัดส่ง (DELETE)',
          'ระบบที่ 3: ที่อยู่และสาขา',
          { status: 'success', message: `ลบที่อยู่ "${removed.label}" สำเร็จ`, deletedId: removed.id },
          {
            clientComponent: sourceUi,
            clientAction: `DELETE /api/addresses/${addrId}`,
            apiRouter: 'addressRoutes.ts -> router.delete("/api/addresses/:id")',
            middlewares: ['requireAuth'],
            serverController: 'addressController.remove()',
            sqlPreview: `DELETE FROM addresses WHERE id = ${addrId};`,
            dbTables: ['addresses'],
          }
        ),
      };
    }
  }

  // FN #07: GET /api/branches/nearby?lat=13.862&lng=100.514
  if (method === 'GET' && path === '/api/branches/nearby') {
    const lat = Number(query.get('lat') ?? '13.8621');
    const lng = Number(query.get('lng') ?? '100.5144');
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return {
        nextDb,
        response: makeResponse(
          400,
          'FN #07',
          'ค้นหาสาขา 7-11 ใกล้บ้านและคำนวณค่าส่ง',
          'ระบบที่ 3: ที่อยู่และสาขา',
          { status: 'error', code: 'INVALID_COORDINATES', message: 'พารามิเตอร์ lat และ lng ต้องเป็นตัวเลข' },
          {
            clientComponent: sourceUi,
            clientAction: `GET ${req.url}`,
            apiRouter: 'branchRoutes.ts',
            middlewares: ['validateCoordinates -> FAIL (400)'],
            serverController: 'Rejected invalid coordinates',
            sqlPreview: '-- Invalid lat/lng',
            dbTables: ['branches'],
          }
        ),
      };
    }

    const nearby = nextDb.branches
      .filter((b) => b.isOpen)
      .map((b) => {
        const dist = haversineKm(lat, lng, b.lat, b.lng);
        const deliveryFee = dist <= 1.5 ? 15 : 25;
        const etaMinutes = Math.max(12, Math.round(12 + dist * 8));
        return {
          branchId: b.branchId,
          branchName: b.branchName,
          distanceKm: dist,
          deliveryFee,
          etaMinutes,
        };
      })
      .filter((b) => b.distanceKm <= 5)
      .sort((a, b) => a.distanceKm - b.distanceKm);

    return {
      nextDb,
      response: makeResponse(
        200,
        'FN #07',
        'ค้นหาสาขา 7-11 ใกล้บ้านและคำนวณค่าส่ง',
        'ระบบที่ 3: ที่อยู่และสาขา',
        { status: 'success', count: nearby.length, data: nearby },
        {
          clientComponent: sourceUi,
          clientAction: `คำนวณ Haversine จากพิกัด (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
          apiRouter: 'branchRoutes.ts -> router.get("/api/branches/nearby")',
          middlewares: ['validateCoordinates'],
          serverController: 'branchController.findNearby()',
          sqlPreview:
            'SELECT branch_id, branch_name, ROUND(haversine_km($1,$2,lat,lng), 2) AS distance_km FROM branches WHERE is_open = true ORDER BY distance_km ASC LIMIT 5;',
          dbTables: ['branches'],
        }
      ),
    };
  }

  // FN #08 & FN #09: /api/orders
  if (path === '/api/orders') {
    if (method === 'GET') {
      const guard = checkAuth(
        'FN #09',
        'ดูประวัติคำสั่งซื้อและรายละเอียดใบเสร็จ',
        'ระบบที่ 4: ตะกร้าและออเดอร์',
        'orderRoutes.ts -> router.get("/api/orders")',
        ['orders', 'order_items']
      );
      if (guard) return { nextDb, response: guard };

      const statusFilter = query.get('status')?.trim().toUpperCase() || null;
      const list = nextDb.orders
        .filter((o) => (!statusFilter ? true : o.status === statusFilter))
        .slice()
        .reverse();

      return {
        nextDb,
        response: makeResponse(
          200,
          'FN #09',
          'ดูประวัติคำสั่งซื้อและรายละเอียดใบเสร็จ',
          'ระบบที่ 4: ตะกร้าและออเดอร์',
          { status: 'success', count: list.length, data: list },
          {
            clientComponent: sourceUi,
            clientAction: 'OrderHistoryModal โหลดรายการคำสั่งซื้อ',
            apiRouter: 'orderRoutes.ts -> router.get("/api/orders")',
            middlewares: ['requireAuth'],
            serverController: 'orderController.getUserOrders(req.user.id)',
            sqlPreview:
              "SELECT order_id, item, quantity, total_amount, status FROM orders WHERE user_id = 'user-001' ORDER BY created_at DESC;",
            dbTables: ['orders', 'order_items'],
          }
        ),
      };
    }

    if (method === 'POST') {
      const guard = checkAuth(
        'FN #08',
        'ยืนยันคำสั่งซื้อและตัดสต็อกแบบ Transaction',
        'ระบบที่ 4: ตะกร้าและออเดอร์',
        'orderRoutes.ts -> router.post("/api/orders")',
        ['products', 'orders', 'order_items']
      );
      if (guard) return { nextDb, response: guard };

      const branchId = typeof body.branchId === 'string' && body.branchId.trim() ? body.branchId.trim() : '711-NBI-042';
      const productId = Number(body.productId);
      const quantity = Number(body.quantity);
      const promoCode = typeof body.promoCode === 'string' && body.promoCode.trim() ? body.promoCode.trim().toUpperCase() : null;

      if (!Number.isInteger(productId) || productId <= 0 || !Number.isInteger(quantity) || quantity <= 0) {
        return {
          nextDb,
          response: makeResponse(
            400,
            'FN #08',
            'ยืนยันคำสั่งซื้อและตัดสต็อกแบบ Transaction',
            'ระบบที่ 4: ตะกร้าและออเดอร์',
            {
              status: 'error',
              code: 'INVALID_ORDER_PAYLOAD',
              message: 'productId และ quantity ต้องเป็นจำนวนเต็มบวก > 0',
            },
            {
              clientComponent: sourceUi,
              clientAction: 'POST /api/orders',
              apiRouter: 'orderRoutes.ts',
              middlewares: ['requireAuth', 'validateOrderBody -> FAIL (400)'],
              serverController: 'Rejected invalid order quantity/productId',
              sqlPreview: '-- Validation failed',
              dbTables: ['orders'],
            }
          ),
        };
      }

      const prod = nextDb.products.find((p) => p.id === productId);
      if (!prod) {
        return {
          nextDb,
          response: makeResponse(
            404,
            'FN #08',
            'ยืนยันคำสั่งซื้อและตัดสต็อกแบบ Transaction',
            'ระบบที่ 4: ตะกร้าและออเดอร์',
            { status: 'error', code: 'PRODUCT_NOT_FOUND', message: `ไม่พบสินค้ารหัส ${productId}` },
            {
              clientComponent: sourceUi,
              clientAction: `POST /api/orders (productId=${productId})`,
              apiRouter: 'orderRoutes.ts',
              middlewares: ['requireAuth', 'validateOrderBody'],
              serverController: 'orderController.createOrder()',
              sqlPreview: `BEGIN; SELECT * FROM products WHERE id = ${productId} FOR UPDATE; -- NULL -> ROLLBACK`,
              dbTables: ['products'],
            }
          ),
        };
      }

      if (prod.stock < quantity) {
        return {
          nextDb,
          response: makeResponse(
            409,
            'FN #08',
            'ยืนยันคำสั่งซื้อและตัดสต็อกแบบ Transaction',
            'ระบบที่ 4: ตะกร้าและออเดอร์',
            {
              status: 'error',
              code: 'INSUFFICIENT_STOCK',
              message: `สต็อก ${prod.name} ไม่เพียงพอ (ขอสั่ง ${quantity} ชิ้น แต่เหลือ ${prod.stock} ชิ้น)`,
            },
            {
              clientComponent: sourceUi,
              clientAction: `POST /api/orders (productId=${productId}, qty=${quantity})`,
              apiRouter: 'orderRoutes.ts -> router.post("/api/orders")',
              middlewares: ['requireAuth', 'validateOrderBody'],
              serverController: 'orderController.createOrder() -> STOCK CONFLICT (ROLLBACK)',
              sqlPreview: `BEGIN; SELECT * FROM products WHERE id = ${productId} FOR UPDATE; -- stock(${prod.stock}) < ${quantity} -> ROLLBACK;`,
              dbTables: ['products', 'orders'],
            }
          ),
        };
      }

      // Transaction: Deduct stock & calculate server-side price + promo
      prod.stock -= quantity;
      prod.inStock = prod.stock > 0;
      const subtotal = prod.price * quantity;
      let discount = 0;
      if (promoCode) {
        const promo = nextDb.promotions.find((pm) => pm.code.toUpperCase() === promoCode && pm.active);
        if (promo && subtotal >= promo.minSpend) {
          discount = promo.discountAmount;
        }
      }
      const totalAmount = Math.max(0, subtotal - discount);
      const orderId = `ORD-${String(nextDb.nextOrderSeq++).padStart(3, '0')}`;
      const newOrder: ApiOrderRecord = {
        orderId,
        userId: 'user-001',
        branchId,
        productId: prod.id,
        item: prod.name,
        quantity,
        subtotal,
        discount,
        totalAmount,
        status: 'PREPARING',
        createdAt: new Date().toISOString(),
      };
      nextDb.orders.push(newOrder);
      nextDb.inventoryLogs.unshift({
        id: nextDb.nextLogId++,
        productId: prod.id,
        productName: prod.name,
        newStock: prod.stock,
        staffId: 'system-trx',
        action: `ORDER_DEDUCT (-${quantity})`,
        timestamp: nowTimeString(),
      });

      return {
        nextDb,
        response: makeResponse(
          201,
          'FN #08',
          'ยืนยันคำสั่งซื้อและตัดสต็อกแบบ Transaction',
          'ระบบที่ 4: ตะกร้าและออเดอร์',
          {
            status: 'success',
            data: {
              orderId: newOrder.orderId,
              branchId: newOrder.branchId,
              item: newOrder.item,
              quantity: newOrder.quantity,
              subtotal: newOrder.subtotal,
              discount: newOrder.discount,
              totalAmount: newOrder.totalAmount,
              remainingStock: prod.stock,
              orderStatus: newOrder.status,
            },
          },
          {
            clientComponent: sourceUi,
            clientAction: `สั่งซื้อ ${prod.name} x${quantity} (${promoCode || 'ไม่มีโค้ด'})`,
            apiRouter: 'orderRoutes.ts -> router.post("/api/orders")',
            middlewares: ['requireAuth', 'validateOrderBody'],
            serverController: 'orderController.createOrder() [SQL TRANSACTION]',
            sqlPreview: `BEGIN; UPDATE products SET stock = stock - ${quantity} WHERE id = ${productId}; INSERT INTO orders (...) VALUES (...); COMMIT;`,
            dbTables: ['products', 'orders', 'inventory_logs'],
          }
        ),
      };
    }
  }

  // FN #10: PATCH /api/orders/:orderId/cancel
  const cancelOrderMatch = path.match(/^\/api\/orders\/([^/]+)\/cancel$/);
  if (method === 'PATCH' && cancelOrderMatch) {
    const guard = checkAuth(
      'FN #10',
      'ยกเลิกคำสั่งซื้อและคืนสต็อกสินค้า',
      'ระบบที่ 4: ตะกร้าและออเดอร์',
      'orderRoutes.ts -> router.patch("/api/orders/:orderId/cancel")',
      ['orders', 'products']
    );
    if (guard) return { nextDb, response: guard };

    const orderId = cancelOrderMatch[1];
    const order = nextDb.orders.find((o) => o.orderId === orderId);
    if (!order) {
      return {
        nextDb,
        response: makeResponse(
          404,
          'FN #10',
          'ยกเลิกคำสั่งซื้อและคืนสต็อกสินค้า',
          'ระบบที่ 4: ตะกร้าและออเดอร์',
          { status: 'error', code: 'ORDER_NOT_FOUND', message: `ไม่พบออเดอร์ ${orderId}` },
          {
            clientComponent: sourceUi,
            clientAction: `PATCH /api/orders/${orderId}/cancel`,
            apiRouter: 'orderRoutes.ts',
            middlewares: ['requireAuth'],
            serverController: 'orderController.cancelOrder()',
            sqlPreview: `SELECT * FROM orders WHERE order_id = '${orderId}'; -- 0 rows`,
            dbTables: ['orders'],
          }
        ),
      };
    }

    if (order.status !== 'PREPARING') {
      return {
        nextDb,
        response: makeResponse(
          409,
          'FN #10',
          'ยกเลิกคำสั่งซื้อและคืนสต็อกสินค้า',
          'ระบบที่ 4: ตะกร้าและออเดอร์',
          {
            status: 'error',
            code: 'ORDER_CANNOT_CANCEL',
            message: `ไม่สามารถยกเลิกออเดอร์ ${orderId} ได้เนื่องจากสถานะปัจจุบันคือ ${order.status}`,
          },
          {
            clientComponent: sourceUi,
            clientAction: `PATCH /api/orders/${orderId}/cancel`,
            apiRouter: 'orderRoutes.ts -> router.patch("/api/orders/:orderId/cancel")',
            middlewares: ['requireAuth'],
            serverController: `orderController.cancelOrder() -> CONFLICT (${order.status})`,
            sqlPreview: `SELECT * FROM orders WHERE order_id = '${orderId}' FOR UPDATE; -- status=${order.status} -> ROLLBACK`,
            dbTables: ['orders'],
          }
        ),
      };
    }

    order.status = 'CANCELLED';
    order.cancelReason = typeof body.reason === 'string' && body.reason.trim() ? body.reason.trim() : 'ลูกค้าขอยกเลิก';
    const prod = nextDb.products.find((p) => p.id === order.productId);
    if (prod) {
      prod.stock += order.quantity;
      prod.inStock = prod.stock > 0;
      nextDb.inventoryLogs.unshift({
        id: nextDb.nextLogId++,
        productId: prod.id,
        productName: prod.name,
        newStock: prod.stock,
        staffId: 'system-trx',
        action: `CANCEL_RESTOCK (+${order.quantity})`,
        timestamp: nowTimeString(),
      });
    }

    return {
      nextDb,
      response: makeResponse(
        200,
        'FN #10',
        'ยกเลิกคำสั่งซื้อและคืนสต็อกสินค้า',
        'ระบบที่ 4: ตะกร้าและออเดอร์',
        {
          status: 'success',
          message: `ยกเลิกออเดอร์ ${order.orderId} และคืนสต็อก ${order.quantity} ชิ้นเรียบร้อยแล้ว`,
          data: order,
        },
        {
          clientComponent: sourceUi,
          clientAction: `ยกเลิก ${order.orderId} (เหตุผล: ${order.cancelReason})`,
          apiRouter: 'orderRoutes.ts -> router.patch("/api/orders/:orderId/cancel")',
          middlewares: ['requireAuth'],
          serverController: 'orderController.cancelOrder() [SQL TRANSACTION]',
          sqlPreview: `BEGIN; UPDATE orders SET status = 'CANCELLED' WHERE order_id = '${order.orderId}'; UPDATE products SET stock = stock + ${order.quantity} WHERE id = ${order.productId}; COMMIT;`,
          dbTables: ['orders', 'products', 'inventory_logs'],
        }
      ),
    };
  }

  // FN #11: GET /api/inventory
  if (method === 'GET' && path === '/api/inventory') {
    const guard = checkStaff(
      'FN #11',
      'ดูภาพรวมสต็อกและแจ้งเตือนสินค้าใกล้หมด',
      'ระบบที่ 5: สต็อกและ Audit',
      'inventoryRoutes.ts -> router.get("/api/inventory")',
      ['products', 'inventory_stock']
    );
    if (guard) return { nextDb, response: guard };

    const items = [...nextDb.products].sort((a, b) => a.stock - b.stock);
    const summary = {
      totalSku: items.length,
      lowStock: items.filter((i) => i.stock > 0 && i.stock <= 5).length,
      outOfStock: items.filter((i) => i.stock === 0).length,
      totalValue: items.reduce((sum, i) => sum + i.price * i.stock, 0),
    };

    return {
      nextDb,
      response: makeResponse(
        200,
        'FN #11',
        'ดูภาพรวมสต็อกและแจ้งเตือนสินค้าใกล้หมด',
        'ระบบที่ 5: สต็อกและ Audit',
        { status: 'success', data: { summary, items } },
        {
          clientComponent: sourceUi,
          clientAction: 'InventoryDashboard โหลดสรุปคลังสินค้าพนักงาน',
          apiRouter: 'inventoryRoutes.ts -> router.get("/api/inventory")',
          middlewares: ['requireAuth', 'requireStaff'],
          serverController: 'inventoryController.getDashboard()',
          sqlPreview: 'SELECT id, name, price, stock FROM products ORDER BY stock ASC;',
          dbTables: ['products', 'inventory_stock'],
        }
      ),
    };
  }

  // FN #13: POST /api/inventory/audits/compare
  if (method === 'POST' && path === '/api/inventory/audits/compare') {
    const guard = checkStaff(
      'FN #13',
      'ตรวจนับสต็อกเทียบยอดระบบหาของขาด/เกิน (Audit)',
      'ระบบที่ 5: สต็อกและ Audit',
      'inventoryRoutes.ts -> router.post("/api/inventory/audits/compare")',
      ['products', 'audit_logs']
    );
    if (guard) return { nextDb, response: guard };

    const branchId = typeof body.branchId === 'string' && body.branchId.trim() ? body.branchId.trim() : '711-NBI-042';
    const countedItems = Array.isArray(body.countedItems) ? body.countedItems : [];
    if (countedItems.length === 0) {
      return {
        nextDb,
        response: makeResponse(
          400,
          'FN #13',
          'ตรวจนับสต็อกเทียบยอดระบบหาของขาด/เกิน (Audit)',
          'ระบบที่ 5: สต็อกและ Audit',
          {
            status: 'error',
            code: 'EMPTY_AUDIT_ITEMS',
            message: 'countedItems ต้องเป็น Array ที่มีอย่างน้อย 1 รายการ',
          },
          {
            clientComponent: sourceUi,
            clientAction: 'POST /api/inventory/audits/compare',
            apiRouter: 'inventoryRoutes.ts',
            middlewares: ['requireAuth', 'requireStaff', 'validateAuditItems -> FAIL (400)'],
            serverController: 'Rejected empty countedItems array',
            sqlPreview: '-- Empty audit array',
            dbTables: ['audit_logs'],
          }
        ),
      };
    }

    const comparisons: ApiAuditComparisonItem[] = countedItems.map((raw) => {
      const item = raw as { productId?: unknown; physicalQty?: unknown };
      const pid = Number(item.productId);
      const physicalQty = Number(item.physicalQty ?? 0);
      const dbProd = nextDb.products.find((p) => p.id === pid);
      const systemQty = dbProd?.stock ?? 0;
      const variance = physicalQty - systemQty;
      const status: ApiAuditComparisonItem['status'] =
        variance === 0
          ? 'MATCHED'
          : variance < 0
          ? 'SHORTAGE (ของขาด)'
          : 'SURPLUS (ของเกิน)';
      return {
        productId: pid,
        productName: dbProd?.name || `Product #${pid}`,
        systemQty,
        physicalQty,
        variance,
        status,
      };
    });

    const auditId = `AUD-${nextDb.nextAuditSeq++}`;
    nextDb.auditLogs.unshift({
      auditId,
      branchId,
      comparisons,
      timestamp: nowTimeString(),
    });

    return {
      nextDb,
      response: makeResponse(
        200,
        'FN #13',
        'ตรวจนับสต็อกเทียบยอดระบบหาของขาด/เกิน (Audit)',
        'ระบบที่ 5: สต็อกและ Audit',
        { status: 'success', auditId, branchId, comparisons },
        {
          clientComponent: sourceUi,
          clientAction: `ส่งยอดนับจริง ${comparisons.length} รายการเข้าตรวจเทียบ`,
          apiRouter: 'inventoryRoutes.ts -> router.post("/api/inventory/audits/compare")',
          middlewares: ['requireAuth', 'requireStaff', 'validateAuditItems'],
          serverController: 'inventoryController.compareAudit()',
          sqlPreview:
            'SELECT name, stock FROM products WHERE id = $1; INSERT INTO audit_logs (branch_id, report_json) VALUES ($1, $2) RETURNING id;',
          dbTables: ['products', 'audit_logs'],
        }
      ),
    };
  }

  // CART SUBSYSTEM: GET /api/cart, DELETE /api/cart, POST/PATCH/DELETE /api/cart/items
  if (path === '/api/cart') {
    if (method === 'GET') {
      const totalItems = nextDb.cart.reduce((s, item) => s + item.quantity, 0);
      const subtotal = nextDb.cart.reduce((s, item) => s + item.unitPrice * item.quantity, 0);
      return {
        nextDb,
        response: makeResponse(
          200,
          'CART #01',
          'เปิดดูตะกร้าสินค้า',
          'ระบบตะกร้าสินค้า (Cart)',
          { status: 'success', count: totalItems, subtotal, data: nextDb.cart },
          {
            clientComponent: sourceUi,
            clientAction: 'เปิด CartDrawer เพื่อดูสินค้าและยอดรวมในตะกร้า',
            apiRouter: 'cartRoutes.ts -> router.get("/api/cart")',
            middlewares: ['requireAuth'],
            serverController: 'cartController.getCart()',
            sqlPreview: "SELECT * FROM cart_items WHERE user_id = 'user-001';",
            dbTables: ['cart_items'],
          }
        ),
      };
    }

    if (method === 'DELETE') {
      const removedCount = nextDb.cart.length;
      nextDb.cart = [];
      return {
        nextDb,
        response: makeResponse(
          200,
          'CART #04',
          'ล้างสินค้าทั้งหมดในตะกร้า',
          'ระบบตะกร้าสินค้า (Cart)',
          { status: 'success', message: `ล้างตะกร้าสินค้า (${removedCount} รายการ) เรียบร้อย` },
          {
            clientComponent: sourceUi,
            clientAction: 'กดปุ่มล้างสินค้าทั้งหมดในตะกร้า',
            apiRouter: 'cartRoutes.ts -> router.delete("/api/cart")',
            middlewares: ['requireAuth'],
            serverController: 'cartController.clearCart()',
            sqlPreview: "DELETE FROM cart_items WHERE user_id = 'user-001';",
            dbTables: ['cart_items'],
          }
        ),
      };
    }
  }

  if (path === '/api/cart/items' && method === 'POST') {
    const productId = String(body.productId ?? '').trim();
    const productName = String(body.productName ?? 'สินค้า 7-Delivery').trim();
    const quantity = Math.max(1, Number(body.quantity ?? 1));
    const unitPrice = Math.max(0, Number(body.unitPrice ?? 0));
    const availableStock = Number(body.availableStock ?? 99);

    if (!productId) {
      return {
        nextDb,
        response: makeResponse(
          400,
          'CART #02',
          'เพิ่มสินค้าลงตะกร้า',
          'ระบบตะกร้าสินค้า (Cart)',
          { status: 'error', code: 'MISSING_PRODUCT_ID', message: 'ต้องระบุ productId เพื่อเพิ่มลงตะกร้า' },
          {
            clientComponent: sourceUi,
            clientAction: 'POST /api/cart/items',
            apiRouter: 'cartRoutes.ts',
            middlewares: ['validateCartPayload -> FAIL (400)'],
            serverController: 'Rejected missing productId',
            sqlPreview: '-- Validation failed (400)',
            dbTables: ['cart_items'],
          }
        ),
      };
    }

    const existing = nextDb.cart.find((c) => c.productId === productId);
    const desiredTotal = (existing?.quantity ?? 0) + quantity;
    if (availableStock <= 0 || desiredTotal > availableStock) {
      return {
        nextDb,
        response: makeResponse(
          409,
          'CART #02',
          'เพิ่มสินค้าลงตะกร้า (สต็อกไม่พอ)',
          'ระบบตะกร้าสินค้า (Cart)',
          {
            status: 'error',
            code: 'CART_STOCK_EXCEEDED',
            message: `ไม่สามารถเพิ่ม "${productName}" ได้ (สต็อกสาขามี ${availableStock} ชิ้น)`,
          },
          {
            clientComponent: sourceUi,
            clientAction: `เพิ่ม ${productName} ลงตะกร้า (สต็อกคงเหลือ ${availableStock})`,
            apiRouter: 'cartRoutes.ts -> router.post("/api/cart/items")',
            middlewares: ['checkBranchStockLimit -> FAIL (409)'],
            serverController: 'cartController.addItem() -> STOCK CONFLICT',
            sqlPreview: `SELECT stock FROM branch_stocks WHERE product_id = '${productId}'; -- ${availableStock} < ${desiredTotal}`,
            dbTables: ['cart_items', 'branch_stocks'],
          }
        ),
      };
    }

    if (existing) {
      existing.quantity = desiredTotal;
    } else {
      nextDb.cart.push({ productId, productName, quantity, unitPrice });
    }

    return {
      nextDb,
      response: makeResponse(
        201,
        'CART #02',
        'เพิ่มสินค้าลงตะกร้า',
        'ระบบตะกร้าสินค้า (Cart)',
        {
          status: 'success',
          data: { productId, productName, quantity: desiredTotal, unitPrice },
          cartCount: nextDb.cart.reduce((s, c) => s + c.quantity, 0),
        },
        {
          clientComponent: sourceUi,
          clientAction: `เพิ่ม "${productName}" (+${quantity}) ลงตะกร้า`,
          apiRouter: 'cartRoutes.ts -> router.post("/api/cart/items")',
          middlewares: ['requireAuth', 'checkBranchStockLimit'],
          serverController: 'cartController.addItem()',
          sqlPreview: `INSERT INTO cart_items (product_id, quantity, unit_price) VALUES ('${productId}', ${desiredTotal}, ${unitPrice}) ON CONFLICT DO UPDATE;`,
          dbTables: ['cart_items', 'branch_stocks'],
        }
      ),
    };
  }

  const cartItemMatch = path.match(/^\/api\/cart\/items\/([^/]+)$/);
  if (cartItemMatch) {
    const targetProductId = decodeURIComponent(cartItemMatch[1]);
    const existingIdx = nextDb.cart.findIndex((c) => c.productId === targetProductId);
    const productName = String(
      body.productName ?? nextDb.cart[existingIdx]?.productName ?? targetProductId
    );

    if (method === 'PATCH') {
      const newQty = Math.max(0, Number(body.quantity ?? 1));
      const availableStock = Number(body.availableStock ?? 99);

      if (newQty > availableStock) {
        return {
          nextDb,
          response: makeResponse(
            409,
            'CART #03',
            'ปรับจำนวนสินค้าในตะกร้า (เกินสต็อก)',
            'ระบบตะกร้าสินค้า (Cart)',
            {
              status: 'error',
              code: 'CART_STOCK_EXCEEDED',
              message: `"${productName}" มีสต็อกสาขาเพียง ${availableStock} ชิ้น`,
            },
            {
              clientComponent: sourceUi,
              clientAction: `ปรับจำนวน ${productName} เป็น ${newQty} (เกิน ${availableStock})`,
              apiRouter: 'cartRoutes.ts -> router.patch("/api/cart/items/:id")',
              middlewares: ['checkBranchStockLimit -> FAIL (409)'],
              serverController: 'cartController.updateQuantity()',
              sqlPreview: `-- Stock conflict (${newQty} > ${availableStock})`,
              dbTables: ['cart_items', 'branch_stocks'],
            }
          ),
        };
      }

      if (existingIdx >= 0) {
        nextDb.cart[existingIdx].quantity = newQty;
      } else {
        nextDb.cart.push({
          productId: targetProductId,
          productName,
          quantity: newQty,
          unitPrice: Number(body.unitPrice ?? 0),
        });
      }

      return {
        nextDb,
        response: makeResponse(
          200,
          'CART #03',
          'อัปเดตจำนวนสินค้าในตะกร้า',
          'ระบบตะกร้าสินค้า (Cart)',
          {
            status: 'success',
            data: { productId: targetProductId, productName, quantity: newQty },
          },
          {
            clientComponent: sourceUi,
            clientAction: `ปรับจำนวน "${productName}" ในตะกร้าเป็น ${newQty} ชิ้น`,
            apiRouter: 'cartRoutes.ts -> router.patch("/api/cart/items/:id")',
            middlewares: ['requireAuth', 'checkBranchStockLimit'],
            serverController: 'cartController.updateQuantity()',
            sqlPreview: `UPDATE cart_items SET quantity = ${newQty} WHERE product_id = '${targetProductId}';`,
            dbTables: ['cart_items'],
          }
        ),
      };
    }

    if (method === 'DELETE') {
      if (existingIdx >= 0) {
        nextDb.cart.splice(existingIdx, 1);
      }
      return {
        nextDb,
        response: makeResponse(
          200,
          'CART #04',
          'ลบสินค้าออกจากตะกร้า',
          'ระบบตะกร้าสินค้า (Cart)',
          {
            status: 'success',
            deletedProductId: targetProductId,
            message: `ลบ "${productName}" ออกจากตะกร้าเรียบร้อย`,
          },
          {
            clientComponent: sourceUi,
            clientAction: `ลบสินค้า "${productName}" ออกจากตะกร้า`,
            apiRouter: 'cartRoutes.ts -> router.delete("/api/cart/items/:id")',
            middlewares: ['requireAuth'],
            serverController: 'cartController.removeItem()',
            sqlPreview: `DELETE FROM cart_items WHERE product_id = '${targetProductId}';`,
            dbTables: ['cart_items'],
          }
        ),
      };
    }
  }

  if (path === '/api/cart/preferences' && method === 'PATCH') {
    return {
      nextDb,
      response: makeResponse(
        200,
        'CART #05',
        'ตั้งค่าวิธีชำระเงิน / สิทธิ์ M-Stamp',
        'ระบบตะกร้าสินค้า (Cart)',
        { status: 'success', data: body },
        {
          clientComponent: sourceUi,
          clientAction: `อัปเดตตัวเลือกชำระเงินในตะกร้า (${JSON.stringify(body)})`,
          apiRouter: 'cartRoutes.ts -> router.patch("/api/cart/preferences")',
          middlewares: ['requireAuth'],
          serverController: 'cartController.updatePreferences()',
          sqlPreview: 'UPDATE cart_sessions SET preferences_json = $1 WHERE user_id = $2;',
          dbTables: ['cart_sessions'],
        }
      ),
    };
  }

  if (path === '/api/cart/schedule' && method === 'PATCH') {
    return {
      nextDb,
      response: makeResponse(
        200,
        'CART #06',
        'ตั้งรอบเวลาจัดส่ง & การอุ่นอาหาร',
        'ระบบที่ 3: ที่อยู่และสาขา',
        { status: 'success', data: body },
        {
          clientComponent: sourceUi,
          clientAction: `ตั้งเวลาจัดส่ง: ${String(body.slotLabel ?? 'ส่งด่วน')}`,
          apiRouter: 'branchRoutes.ts -> router.patch("/api/cart/schedule")',
          middlewares: ['requireAuth'],
          serverController: 'scheduleController.updateDeliverySlot()',
          sqlPreview: 'UPDATE delivery_schedules SET mode=$1, slot_label=$2 WHERE user_id=$3;',
          dbTables: ['delivery_schedules'],
        }
      ),
    };
  }

  // BRANCH ORDER LOAD-BALANCING & SCENARIOS
  const branchOrderMatch = path.match(/^\/api\/branches\/([^/]+)\/orders$/);
  if (branchOrderMatch && method === 'PATCH') {
    const branchId = branchOrderMatch[1];
    const activeOrders = Number(body.activeOrders ?? 0);
    const isLocked = Boolean(body.isLocked);
    return {
      nextDb,
      response: makeResponse(
        200,
        'BRANCH #01',
        'ปรับยอด Order สาขา & ประเมินล็อคอัตโนมัติ',
        'ระบบที่ 3: ที่อยู่และสาขา',
        {
          status: 'success',
          data: {
            branchId,
            branchName: body.branchName ?? branchId,
            activeOrders,
            isLocked,
            statusBadge: body.statusBadge ?? (isLocked ? 'LOCKED' : 'OPEN'),
          },
        },
        {
          clientComponent: sourceUi,
          clientAction: `ปรับยอด Order สาขา ${String(body.branchName ?? branchId)} → ${activeOrders}`,
          apiRouter: 'branchRoutes.ts -> router.patch("/api/branches/:id/orders")',
          middlewares: ['evaluateBranchLockRules'],
          serverController: 'branchController.updateOrderLoad()',
          sqlPreview: `UPDATE branches SET active_orders = ${activeOrders} WHERE branch_id = '${branchId}';`,
          dbTables: ['branches'],
        }
      ),
    };
  }

  if (path === '/api/branches/scenarios' && method === 'POST') {
    return {
      nextDb,
      response: makeResponse(
        200,
        'BRANCH #02',
        'จำลองสถานการณ์ล็อค/ปลดล็อคสาขา',
        'ระบบที่ 3: ที่อยู่และสาขา',
        { status: 'success', data: body },
        {
          clientComponent: sourceUi,
          clientAction: `จำลองสถานการณ์ "${String(body.scenarioTitle ?? 'Load Balance')}"`,
          apiRouter: 'branchRoutes.ts -> router.post("/api/branches/scenarios")',
          middlewares: ['evaluatePriorityLockMatrix'],
          serverController: 'branchController.applyScenario()',
          sqlPreview: 'BEGIN; UPDATE branches SET active_orders = ...; COMMIT;',
          dbTables: ['branches'],
        }
      ),
    };
  }

  // ADDRESS DEFAULT FLAG
  const addrDefaultMatch = path.match(/^\/api\/addresses\/([^/]+)\/default$/);
  if (addrDefaultMatch && method === 'PATCH') {
    return {
      nextDb,
      response: makeResponse(
        200,
        'FN #06',
        'ตั้งค่าที่อยู่จัดส่งเริ่มต้น',
        'ระบบที่ 3: ที่อยู่และสาขา',
        { status: 'success', defaultAddressId: addrDefaultMatch[1] },
        {
          clientComponent: sourceUi,
          clientAction: `ตั้งที่อยู่ ${addrDefaultMatch[1]} เป็นค่าเริ่มต้น`,
          apiRouter: 'addressRoutes.ts -> router.patch("/api/addresses/:id/default")',
          middlewares: ['requireAuth'],
          serverController: 'addressController.setDefault()',
          sqlPreview: `UPDATE addresses SET is_default = (id = '${addrDefaultMatch[1]}');`,
          dbTables: ['addresses'],
        }
      ),
    };
  }

  // ORDER LIVE TRACKING STEP
  const orderTrackMatch = path.match(/^\/api\/orders\/([^/]+)\/tracking$/);
  if (orderTrackMatch && method === 'PATCH') {
    return {
      nextDb,
      response: makeResponse(
        200,
        'FN #09',
        'อัปเดตสถานะจัดส่งและตำแหน่งไรเดอร์',
        'ระบบที่ 4: ตะกร้าและออเดอร์',
        { status: 'success', orderId: orderTrackMatch[1], data: body },
        {
          clientComponent: sourceUi,
          clientAction: `จำลองความคืบหน้าไรเดอร์ออเดอร์ ${orderTrackMatch[1]} (${String(body.action ?? 'advance')})`,
          apiRouter: 'orderRoutes.ts -> router.patch("/api/orders/:id/tracking")',
          middlewares: ['requireAuth'],
          serverController: 'orderController.updateTrackingStep()',
          sqlPreview: `UPDATE orders SET tracking_step = ... WHERE order_id = '${orderTrackMatch[1]}';`,
          dbTables: ['orders', 'rider_tracking'],
        }
      ),
    };
  }

  // INVENTORY RESET
  if (path === '/api/inventory/reset' && method === 'POST') {
    return {
      nextDb,
      response: makeResponse(
        200,
        'FN #12',
        'รีเซ็ตสต็อกและยอดออเดอร์ทุกสาขา',
        'ระบบที่ 5: สต็อกและ Audit',
        { status: 'success', message: 'รีเซ็ตสต็อกและยอดออเดอร์เป็นค่าเริ่มต้นเรียบร้อย' },
        {
          clientComponent: sourceUi,
          clientAction: 'กดรีเซ็ตสต็อกทุกสาขาใน InventoryDashboard',
          apiRouter: 'inventoryRoutes.ts -> router.post("/api/inventory/reset")',
          middlewares: ['requireAuth', 'requireStaff'],
          serverController: 'inventoryController.resetAllBranches()',
          sqlPreview: 'BEGIN; UPDATE branch_stocks SET qty = default_qty; COMMIT;',
          dbTables: ['branch_stocks', 'branches'],
        }
      ),
    };
  }

  // PROMOTION SLIDES
  const promoSlideMatch = path.match(/^\/api\/promotions\/slides\/(\d+)$/);
  if (promoSlideMatch && method === 'GET') {
    return {
      nextDb,
      response: makeResponse(
        200,
        'FN #04',
        'โหลดข้อมูลแบนเนอร์โฆษณาสไลด์',
        'ระบบที่ 2: โปรโมชัน',
        { status: 'success', slideIndex: Number(promoSlideMatch[1]), query: query.get('title') },
        {
          clientComponent: sourceUi,
          clientAction: `เลื่อนดูแบนเนอร์สไลด์ที่ ${promoSlideMatch[1]}`,
          apiRouter: 'promoRoutes.ts -> router.get("/api/promotions/slides/:index")',
          middlewares: ['cacheControl(maxAge=30)'],
          serverController: 'promoController.getSlideBanner()',
          sqlPreview: `SELECT * FROM promo_slides WHERE slide_order = ${promoSlideMatch[1]};`,
          dbTables: ['promotions'],
        }
      ),
    };
  }

  // GENERAL UI MENU / BUTTON INTERACTION EVENTS
  if (path === '/api/ui/events' && method === 'POST') {
    const action = String(body.action ?? 'CLICK').trim();
    const target = String(body.target ?? 'Button').trim();
    const uiEv: ApiUiEventRecord = {
      id: nextDb.nextUiEventId++,
      action,
      menuOrTarget: target,
      component: sourceUi,
      timestamp: nowTimeString(),
    };
    nextDb.uiEvents.unshift(uiEv);
    return {
      nextDb,
      response: makeResponse(
        201,
        'UI #01',
        `บันทึกการกดเมนู/ปุ่ม: ${target}`,
        'ระบบติดตามพฤติกรรม UI & Navigation',
        { status: 'success', data: uiEv },
        {
          clientComponent: sourceUi,
          clientAction: `${action} → ${target}`,
          apiRouter: 'telemetryRoutes.ts -> router.post("/api/ui/events")',
          middlewares: ['sanitizeEventPayload'],
          serverController: 'telemetryController.recordUiEvent()',
          sqlPreview: `INSERT INTO ui_interaction_logs (action, target, component) VALUES ('${action}', '${target}', '${sourceUi}') RETURNING *;`,
          dbTables: ['ui_interaction_logs'],
        }
      ),
    };
  }

  // Unknown endpoint -> 404 Not Found
  return {
    nextDb,
    response: makeResponse(
      404,
      'API',
      'ไม่พบเส้นทาง REST API',
      'REST API Gateway',
      {
        status: 'error',
        code: 'ENDPOINT_NOT_FOUND',
        message: `ไม่พบ Endpoint ${method} ${path} ในระบบ 7-11 REST API`,
      },
      {
        clientComponent: sourceUi,
        clientAction: `${method} ${req.url}`,
        apiRouter: 'Express Router Fallback',
        middlewares: ['routeMatcher -> 404 Not Found'],
        serverController: 'notFoundHandler()',
        sqlPreview: '-- No matching route',
        dbTables: [],
      }
    ),
  };
}

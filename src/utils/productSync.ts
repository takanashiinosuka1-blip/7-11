import { BranchStock, Product } from './inventory.ts';
import type { ApiProductRecord } from './restApiEngine.ts';

/**
 * Preferred ID ordering so Quick Presets (#3, #4, #6, #7, #9, #11)
 * map deterministically onto real storefront products.
 */
export const STOREFRONT_SEED_ORDER: string[] = [
  'prod-allcafe-matcha', // DB ID 1 (price 45, matches Preset #3 & #4)
  'prod-kaprao-pork-egg', // DB ID 2 (matches Preset #7 PUT)
  'prod-nestle-milo-icecream', // DB ID 3 (stock 0 at Asoke, matches Preset #6 PATCH & #11 409)
  'prod-water-7select', // DB ID 4 (matches Preset #9 DELETE)
  'prod-toastie-ham-cheese', // DB ID 5
  'prod-allselect-toffy-coconut', // DB ID 6
  'prod-chat-rice-5kg', // DB ID 7
  'prod-taro-fish-snack', // DB ID 8
  'prod-c-vitt-orange', // DB ID 9
  'prod-tissue-scott', // DB ID 10
];

const CATEGORY_FALLBACK_IMAGES: Record<Product['category'], string> = {
  toasties: '/src/assets/images/product_toastie_ham_cheese_1794199682090.jpg',
  ready_meals: '/src/assets/images/product_bento_kaprao_egg_1794199683472.jpg',
  all_cafe: '/src/assets/images/product_all_cafe_matcha_1794199683072.jpg',
  snacks: '/src/assets/images/product_toastie_ham_cheese_1794199682090.jpg',
  beverages: '/src/assets/images/product_all_cafe_matcha_1794199683072.jpg',
  daily_essentials: '/src/assets/images/hero_7eleven_fresh_delivery_1794199681870.jpg',
};

export function normalizeStorefrontCategory(rawCategory: string): Product['category'] {
  const c = rawCategory.trim().toLowerCase();
  if (c === 'all_cafe' || c === 'all-cafe') return 'all_cafe';
  if (c === 'ready_meals' || c === 'bento') return 'ready_meals';
  if (c === 'toasties' || c === 'bakery') return 'toasties';
  if (c === 'beverages' || c === 'drink') return 'beverages';
  if (c === 'snacks') return 'snacks';
  if (c === 'daily_essentials') return 'daily_essentials';
  return 'toasties';
}

export function getStorefrontIdForApiRecord(dbProd: ApiProductRecord): string {
  if (dbProd.storefrontId && dbProd.storefrontId.trim()) {
    return dbProd.storefrontId.trim();
  }
  return `prod-db-${dbProd.id}`;
}

export function buildSeededApiProducts(
  initialProducts: Product[],
  branchStockMap: Record<string, number>
): ApiProductRecord[] {
  const byId = new Map<string, Product>();
  initialProducts.forEach((p) => byId.set(p.id, p));

  const ordered: Product[] = [];
  STOREFRONT_SEED_ORDER.forEach((id) => {
    const found = byId.get(id);
    if (found) {
      ordered.push(found);
      byId.delete(id);
    }
  });
  byId.forEach((remaining) => ordered.push(remaining));

  return ordered.map((prod, idx) => {
    const stockQty = Math.max(0, branchStockMap[prod.id] ?? 0);
    return {
      id: idx + 1,
      storefrontId: prod.id,
      name: prod.name,
      category: prod.category,
      price: prod.price,
      stock: stockQty,
      inStock: stockQty > 0,
    };
  });
}

export function syncStorefrontFromApiDb(
  apiProducts: ApiProductRecord[],
  catalogById: Record<string, Product>,
  currentBranchStock: BranchStock
): {
  products: Product[];
  branchStock: BranchStock;
  dbIdByStorefrontId: Record<string, number>;
} {
  const nextStockMap: Record<string, number> = {};
  const dbIdByStorefrontId: Record<string, number> = {};

  const nextProducts: Product[] = apiProducts.map((dbProd) => {
    const storefrontId = getStorefrontIdForApiRecord(dbProd);
    dbIdByStorefrontId[storefrontId] = dbProd.id;
    nextStockMap[storefrontId] = Math.max(0, dbProd.stock);

    const existingTemplate = catalogById[storefrontId];
    const normalizedCat = normalizeStorefrontCategory(dbProd.category);

    if (existingTemplate) {
      return {
        ...existingTemplate,
        id: storefrontId,
        name: dbProd.name,
        category: normalizedCat,
        price: dbProd.price,
      };
    }

    return {
      id: storefrontId,
      name: dbProd.name,
      nameEn: dbProd.name,
      category: normalizedCat,
      price: dbProd.price,
      image: CATEGORY_FALLBACK_IMAGES[normalizedCat],
      description: `สินค้าใหม่จากฐานข้อมูล Server DB (รหัส #${dbProd.id}) พร้อมตัดสต๊อกอัตโนมัติ`,
      isHotDeal: false,
      isMStamp: true,
      mStampEarned: Math.max(1, Math.floor(dbProd.price / 20)),
      volumeOrWeight: 'มาตรฐาน 7-Eleven',
    };
  });

  return {
    products: nextProducts,
    branchStock: {
      ...currentBranchStock,
      stock: nextStockMap,
    },
    dbIdByStorefrontId,
  };
}

export function findApiProductIdForStorefront(
  storefrontProductId: string,
  apiProducts: ApiProductRecord[]
): number | null {
  const found = apiProducts.find(
    (p) => getStorefrontIdForApiRecord(p) === storefrontProductId
  );
  return found ? found.id : null;
}

import { PRODUCTS } from '../data/products';
import { CatalogCategory, Product, ProductCategory } from '../types';

export interface CategoryRow {
  id: string;
  name: string;
  slug: string;
}

export interface ProductRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number | string;
  compare_at_price: number | string | null;
  category_id: string | null;
  image_url: string | null;
  stock: number | null;
  is_active: boolean | null;
  metadata?: Record<string, unknown> | null;
  categories?: CategoryRow | CategoryRow[] | null;
}

const CATEGORY_FALLBACK_IMAGES: Record<ProductCategory, string> = {
  clothing:
    'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800&auto=format&fit=crop&q=80',
  watches:
    'https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=800&auto=format&fit=crop&q=80',
  jewelry:
    'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=800&auto=format&fit=crop&q=80',
  accessories:
    'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&auto=format&fit=crop&q=80',
};

/** Maps sample Supabase slugs onto the Stitch editorial catalogue. */
export const PRODUCT_SLUG_ALIASES: Record<string, string> = {
  'oversized-black-hoodie': 'oversized-essential-hoodie',
  'classic-wristwatch': 'minimal-steel-watch-316l',
  'silver-pendant': 'everyday-silver-chain-925',
};

export const CATEGORY_PILL_LABELS: Record<string, string> = {
  all: 'All Drops',
  clothing: 'Outerwear & Clothing',
  watches: '316L Watches',
  jewelry: '925 Jewelry',
  accessories: 'Accessories',
  ornaments: '925 Jewelry',
};

export function toProductCategory(slug?: string | null): ProductCategory {
  if (slug === 'watches' || slug === 'jewelry' || slug === 'accessories' || slug === 'clothing') {
    return slug;
  }
  return 'jewelry';
}

export function stitchBySlug(): Map<string, Product> {
  return new Map(PRODUCTS.map((product) => [product.slug, product]));
}

function nestedCategory(row: ProductRow): CategoryRow | null {
  if (!row.categories) return null;
  return Array.isArray(row.categories) ? row.categories[0] ?? null : row.categories;
}

function asNumber(value: unknown, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function asStringArray(value: unknown): string[] | undefined {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
    ? (value as string[])
    : undefined;
}

export function mapDbProductToStoreProduct(
  row: ProductRow,
  categories: CatalogCategory[],
  stitch?: Product
): Product {
  const joined = nestedCategory(row);
  const categorySlug =
    joined?.slug ||
    categories.find((category) => category.id === row.category_id)?.slug ||
    stitch?.category ||
    'clothing';
  const category = toProductCategory(categorySlug);
  const price = asNumber(row.price, stitch?.price ?? 999);
  const originalPrice = asNumber(
    row.compare_at_price,
    stitch?.originalPrice ?? Math.round(price * 1.3)
  );
  const stock = typeof row.stock === 'number' ? row.stock : stitch?.stock ?? 0;
  const meta = row.metadata && typeof row.metadata === 'object' ? row.metadata : {};
  const additionalImages =
    (meta.additionalImages as Product['additionalImages'] | undefined) ||
    stitch?.additionalImages ||
    [];
  const availableSizes =
    asStringArray(meta.availableSizes) || stitch?.availableSizes || ['S', 'M', 'L', 'XL'];
  const availableColours =
    (meta.availableColours as Product['availableColours'] | undefined) ||
    stitch?.availableColours || [{ name: 'Obsidian Black', hex: '#111111' }];

  return {
    ...(stitch || {}),
    id: row.id,
    slug: row.slug || stitch?.slug || `prod-${row.id.slice(0, 8)}`,
    name: row.name || stitch?.name || 'Archive Drop',
    category,
    categoryLabel:
      (typeof meta.categoryLabel === 'string' && meta.categoryLabel) ||
      stitch?.categoryLabel ||
      `${joined?.name || category} // Live Drop`,
    department:
      (typeof meta.department === 'string' && meta.department) ||
      stitch?.department ||
      joined?.name ||
      'Collection',
    description: row.description || stitch?.description || 'Curated drop from SK Store archives.',
    longDescription:
      (typeof meta.longDescription === 'string' && meta.longDescription) || stitch?.longDescription,
    price,
    originalPrice,
    discountPercent:
      originalPrice > price ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0,
    image: row.image_url || stitch?.image || CATEGORY_FALLBACK_IMAGES[category],
    additionalImages,
    availableSizes,
    defaultSize: stitch?.defaultSize || availableSizes[0],
    availableColours,
    defaultColour: stitch?.defaultColour || availableColours[0]?.name,
    rating: asNumber(meta.rating, stitch?.rating ?? 4.8),
    reviewsCount: asNumber(meta.reviewsCount, stitch?.reviewsCount ?? 12),
    stock,
    isLowStock: stock > 0 && stock <= 5,
    lowStockText: stock > 0 && stock <= 5 ? `Low Stock: ${stock} left in Asia` : stitch?.lowStockText,
    tags: asStringArray(meta.tags) || stitch?.tags || ['Supabase Live'],
    badge: (typeof meta.badge === 'string' && meta.badge) || stitch?.badge || 'LIVE DROP',
    badgeType: stitch?.badgeType || 'orange',
    sku: (typeof meta.sku === 'string' && meta.sku) || stitch?.sku || `SK-${row.id.slice(0, 6).toUpperCase()}`,
    specs: (meta.specs as Product['specs'] | undefined) || stitch?.specs,
  };
}

export function mergeCatalog(
  dbProducts: ProductRow[],
  categories: CatalogCategory[],
  localCatalog: Product[] = PRODUCTS
): Product[] {
  const local = new Map(localCatalog.map((product) => [product.slug, { ...product }]));
  return dbProducts.map((row) => {
    const enrichSlug = PRODUCT_SLUG_ALIASES[row.slug] || row.slug;
    const stitch = local.get(enrichSlug);
    return mapDbProductToStoreProduct(row, categories, stitch);
  });
}

export function productToDbPayload(
  product: Product,
  categoryId: string
): Record<string, unknown> {
  return {
    name: product.name,
    slug: product.slug,
    description: product.description,
    price: product.price,
    compare_at_price: product.originalPrice,
    category_id: categoryId,
    image_url: product.image,
    stock: product.stock,
    is_active: true,
    metadata: {
      longDescription: product.longDescription,
      sku: product.sku,
      tags: product.tags,
      badge: product.badge,
      categoryLabel: product.categoryLabel,
      department: product.department,
      additionalImages: product.additionalImages,
      availableSizes: product.availableSizes,
      availableColours: product.availableColours,
      specs: product.specs,
      rating: product.rating,
      reviewsCount: product.reviewsCount,
    },
  };
}

export function categoryIdBySlug(categories: CatalogCategory[]): Record<string, string> {
  return Object.fromEntries(categories.map((category) => [category.slug, category.id]));
}

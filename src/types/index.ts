export interface Product {
  id: string;
  slug: string;
  name: string;
  category: ProductCategory;
  categoryLabel: string;
  department: string;
  description: string;
  longDescription?: string;
  price: number;
  originalPrice: number;
  discountPercent: number;
  image: string;
  additionalImages: {
    label: string;
    url: string;
  }[];
  availableSizes: string[];
  defaultSize?: string;
  availableColours: {
    name: string;
    hex: string;
  }[];
  defaultColour?: string;
  rating: number;
  reviewsCount: number;
  stock: number;
  isLowStock?: boolean;
  lowStockText?: string;
  tags: string[];
  badge?: string;
  badgeType?: 'primary' | 'orange' | 'dark' | 'error' | 'gray';
  sku: string;
  specs?: {
    fabric?: string;
    waterproofRating?: string;
    breathability?: string;
    hardware?: string;
    weight?: string;
    silhouette?: string;
    movement?: string;
    caseSize?: string;
    material?: string;
    finish?: string;
    capacity?: string;
    [key: string]: string | undefined;
  };
}

export interface CartItem {
  cartItemId: string;
  productId: string;
  name: string;
  slug: string;
  category: string;
  price: number;
  originalPrice: number;
  image: string;
  selectedSize: string;
  selectedColour: string;
  quantity: number;
  sku: string;
}

export interface OrderDetails {
  orderId: string;
  orderDate: string;
  items: CartItem[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  customer: {
    fullName: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    state: string;
    pincode: string;
  };
  deliveryMethod: string;
  paymentMethod: string;
  paymentStatus?: 'PAID (TEST)' | 'PENDING' | 'PAID' | 'COD CONFIRMED' | 'REFUNDED';
  orderStatus?: 'PENDING' | 'CONFIRMED' | 'PROCESSING' | 'DISPATCHED' | 'DELIVERED' | 'CANCELLED';
  trackingNumber: string;
  estimatedDelivery: string;
}

export type ProductCategory = 'clothing' | 'watches' | 'jewelry' | 'accessories';

export interface CatalogCategory {
  id: string;
  name: string;
  slug: string;
}

export type ViewMode = 'home' | 'shop' | 'product' | 'cart' | 'checkout' | 'account' | 'admin';

export interface FilterState {
  searchQuery: string;
  category: string;
  minPrice: number;
  maxPrice: number;
  sizes: string[];
  colors: string[];
  inStockOnly: boolean;
  sortBy: 'featured' | 'price-low' | 'price-high' | 'newest' | 'rating';
}

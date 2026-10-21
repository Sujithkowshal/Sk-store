import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User } from '@supabase/supabase-js';
import { Product, CartItem, ViewMode, OrderDetails, CatalogCategory } from '../types';
import { PRODUCTS } from '../data/products';
import { supabase } from '../lib/supabase';
import { serverApi } from '../lib/serverApi';
import {
  mergeCatalog,
  productToDbPayload,
  categoryIdBySlug,
  mapDbProductToStoreProduct,
  ProductRow,
  CategoryRow,
} from '../lib/catalog';

interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'warning';
  title: string;
  message?: string;
}

interface ShopContextType {
  products: Product[];
  categories: CatalogCategory[];
  isProductsLoading: boolean;
  catalogSource: 'supabase' | 'local';
  catalogError: string | null;
  refreshProducts: () => Promise<void>;
  publishCatalog: () => Promise<{ error: string | null }>;
  updateProductStock: (productId: string, stock: number) => Promise<void>;
  addStoreProduct: (product: Product) => Promise<{ error: string | null; product?: Product }>;
  updateStoreProduct: (product: Product) => Promise<void>;
  deleteStoreProduct: (productId: string) => Promise<void>;
  currentView: ViewMode;
  setCurrentView: (view: ViewMode) => void;
  selectedProductSlug: string;
  setSelectedProductSlug: (slug: string) => void;
  navigateToProduct: (slug: string) => void;
  cart: CartItem[];
  addToCart: (product: Product, size?: string, colour?: string, quantity?: number) => void;
  updateCartQuantity: (cartItemId: string, newQuantity: number) => void;
  removeFromCart: (cartItemId: string) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;
  cartOriginalTotal: number;
  cartSavings: number;
  promoCode: string;
  discountAmount: number;
  shippingFee: number;
  cartTotal: number;
  applyPromoCode: (code: string) => boolean;
  removePromoCode: () => void;
  promoError: string | null;
  wishlist: string[];
  toggleWishlist: (productId: string) => void;
  isInWishlist: (productId: string) => boolean;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  selectedCategory: string;
  setSelectedCategory: (cat: string) => void;
  lastOrder: OrderDetails | null;
  setLastOrder: (order: OrderDetails | null) => void;
  orders: OrderDetails[];
  addOrder: (order: OrderDetails) => Promise<void>;
  updateOrderStatus: (orderId: string, status: NonNullable<OrderDetails['orderStatus']>) => Promise<void>;
  toasts: ToastMessage[];
  addToast: (type: 'success' | 'info' | 'warning', title: string, message?: string) => void;
  removeToast: (id: string) => void;
  isMemberModalOpen: boolean;
  setIsMemberModalOpen: (open: boolean) => void;
  isSearchModalOpen: boolean;
  setIsSearchModalOpen: (open: boolean) => void;
  activeDeliverySpeed: 'standard' | 'express';
  setActiveDeliverySpeed: (speed: 'standard' | 'express') => void;
  user: User | null;
  isAuthLoading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string, fullName?: string, phone?: string) => Promise<{ error: string | null; message?: string }>;
  signOut: () => Promise<void>;
  isAdmin: boolean;
}

const ShopContext = createContext<ShopContextType | undefined>(undefined);

const FREE_SHIPPING_THRESHOLD = 1999;
const STANDARD_SHIPPING_FEE = 0; // Free on 1999+ else 149
const EXPRESS_SURCHARGE = 149;

const mapDbStatusToUi = (status?: string | null): NonNullable<OrderDetails['orderStatus']> => {
  const normalized = (status || 'confirmed').toLowerCase();
  if (normalized === 'pending') return 'PENDING';
  if (normalized === 'processing' || normalized === 'payment_review') return 'PROCESSING';
  if (normalized === 'dispatched' || normalized === 'shipped') return 'DISPATCHED';
  if (normalized === 'delivered') return 'DELIVERED';
  if (normalized === 'cancelled' || normalized === 'canceled') return 'CANCELLED';
  return 'CONFIRMED';
};

type OrderRow = {
  id: string;
  user_id?: string;
  total_amount?: number | string;
  status?: string | null;
  payment_status?: string | null;
  metadata?: Record<string, unknown> | null;
  created_at?: string;
};

type OrderItemRow = {
  id?: string;
  order_id?: string;
  product_id?: string;
  quantity?: number;
  unit_price?: number | string;
  metadata?: Record<string, unknown> | null;
};

function reconstructOrder(
  row: OrderRow,
  items: OrderItemRow[],
  catalog: Product[]
): OrderDetails {
  const meta = (row.metadata && typeof row.metadata === 'object' ? row.metadata : {}) as Partial<OrderDetails> & {
    customer?: OrderDetails['customer'];
  };

  if (meta.orderId && Array.isArray(meta.items) && meta.items.length > 0) {
    return {
      ...(meta as OrderDetails),
      orderId: String(meta.orderId),
      orderStatus: mapDbStatusToUi(row.status || meta.orderStatus),
      paymentStatus: row.payment_status === 'cod'
        ? 'COD CONFIRMED'
        : row.payment_status === 'paid'
          ? 'PAID'
          : row.payment_status === 'refunded'
            ? 'REFUNDED'
          : 'PENDING',
      total: asNumber(row.total_amount, Number(meta.total) || 0),
    };
  }

  const mappedItems: CartItem[] = items.map((item, index) => {
    const itemMeta = (item.metadata && typeof item.metadata === 'object' ? item.metadata : {}) as Partial<CartItem>;
    const product = catalog.find((entry) => entry.id === item.product_id);
    return {
      cartItemId: itemMeta.cartItemId || `${item.product_id}-${index}`,
      productId: item.product_id || product?.id || `item-${index}`,
      name: itemMeta.name || product?.name || 'Archive piece',
      slug: itemMeta.slug || product?.slug || '',
      category: itemMeta.category || product?.categoryLabel || '',
      price: asNumber(item.unit_price, product?.price || 0),
      originalPrice: itemMeta.originalPrice || product?.originalPrice || asNumber(item.unit_price, 0),
      image: itemMeta.image || product?.image || '',
      selectedSize: itemMeta.selectedSize || 'Standard',
      selectedColour: itemMeta.selectedColour || 'Default',
      quantity: item.quantity || 1,
      sku: itemMeta.sku || product?.sku || '',
    };
  });

  return {
    orderId: String(meta.orderId || row.id.slice(0, 8).toUpperCase()),
    orderDate:
      meta.orderDate ||
      (row.created_at
        ? new Date(row.created_at).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })
        : new Date().toLocaleDateString('en-IN')),
    items: mappedItems,
    subtotal: Number(meta.subtotal) || mappedItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
    discount: Number(meta.discount) || 0,
    shipping: Number(meta.shipping) || 0,
    total: asNumber(row.total_amount, Number(meta.total) || 0),
    customer: meta.customer || {
      fullName: 'SK Member',
      email: '',
      phone: '',
      address: '',
      city: '',
      state: '',
      pincode: '',
    },
    deliveryMethod: String(meta.deliveryMethod || 'Standard Surface Delivery'),
    paymentMethod: String(meta.paymentMethod || 'UPI'),
    paymentStatus:
      row.payment_status === 'cod'
        ? 'COD CONFIRMED'
        : row.payment_status === 'paid'
          ? 'PAID'
          : row.payment_status === 'refunded'
            ? 'REFUNDED'
          : 'PENDING',
    orderStatus: mapDbStatusToUi(row.status),
    trackingNumber: String(meta.trackingNumber || ''),
    estimatedDelivery: String(meta.estimatedDelivery || ''),
  };
}

function mergeRemoteOrders(remote: OrderDetails[], local: OrderDetails[]): OrderDetails[] {
  const byId = new Map<string, OrderDetails>();
  local.forEach((order) => byId.set(order.orderId, order));
  remote.forEach((order) => byId.set(order.orderId, order));
  return Array.from(byId.values());
}

function asNumber(value: unknown, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export const ShopProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CatalogCategory[]>([]);
  const [isProductsLoading, setIsProductsLoading] = useState<boolean>(true);
  const [catalogSource, setCatalogSource] = useState<'supabase' | 'local'>('local');
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [currentView, setCurrentView] = useState<ViewMode>('home');
  const [selectedProductSlug, setSelectedProductSlug] = useState<string>('oversized-matrix-shell-jacket');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isMemberModalOpen, setIsMemberModalOpen] = useState<boolean>(false);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState<boolean>(false);
  const [activeDeliverySpeed, setActiveDeliverySpeed] = useState<'standard' | 'express'>('standard');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [lastOrder, setLastOrder] = useState<OrderDetails | null>(null);
  
  // Auth state
  const [user, setUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(true);
  const [isProfileAdmin, setIsProfileAdmin] = useState<boolean>(false);

  // Orders history
  const [orders, setOrders] = useState<OrderDetails[]>(() => {
    try {
      const saved = localStorage.getItem('sk_store_order_history');
      if (saved) return JSON.parse(saved);
    } catch {
      // fallback
    }
    return [];
  });

  const refreshProducts = useCallback(async () => {
    setIsProductsLoading(true);
    try {
      const [{ data: dbCategories, error: categoryError }, { data: dbProducts, error: productError }] =
        await Promise.all([
          supabase.from('categories').select('id, name, slug').order('name'),
          supabase
            .from('products')
            .select('*, categories(id, name, slug)')
            .eq('is_active', true),
        ]);

      if (categoryError) {
        setCatalogError(categoryError.message);
      }
      if (productError) {
        setCatalogError(productError.message);
      }

      const nextCategories: CatalogCategory[] = (dbCategories as CategoryRow[] | null) ?? [];
      if (!categoryError) setCategories(nextCategories);

      if (!productError && dbProducts) {
        setProducts(mergeCatalog(dbProducts as ProductRow[], nextCategories, PRODUCTS));
        setCatalogSource('supabase');
        if (!categoryError) setCatalogError(null);
      } else if (productError) {
        setProducts(PRODUCTS);
        setCatalogSource('local');
      }
    } catch (err) {
      console.warn('Could not refresh products from Supabase, keeping local catalog:', err);
      setCatalogError(err instanceof Error ? err.message : 'Catalog sync failed');
      setCatalogSource('local');
      setProducts(PRODUCTS);
    } finally {
      setIsProductsLoading(false);
    }
  }, []);

  const updateProductStock = async (productId: string, stock: number) => {
    await serverApi('/api/admin/products/' + encodeURIComponent(productId) + '/stock', {
      method: 'PATCH',
      body: JSON.stringify({ stock }),
    });
    setProducts((prev) => prev.map((p) => p.id === productId
      ? { ...p, stock, isLowStock: stock > 0 && stock <= 5 }
      : p));
  };

  const addStoreProduct = async (
    product: Product
  ): Promise<{ error: string | null; product?: Product }> => {
    try {
      const { product: row } = await serverApi<{ product: ProductRow }>('/api/admin/products', {
        method: 'POST',
        body: JSON.stringify({ product }),
      });
      const synced = mapDbProductToStoreProduct(row, categories, product);
      setProducts((prev) => [synced, ...prev.filter((p) => p.slug !== synced.slug)]);
      return { error: null, product: synced };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to save product to database';
      return { error: message, product };
    }
  };

  const updateStoreProduct = async (product: Product) => {
    const { product: row } = await serverApi<{ product: ProductRow }>(
      '/api/admin/products/' + encodeURIComponent(product.id),
      {
        method: 'PATCH',
        body: JSON.stringify({ product }),
      }
    );
    const synced = mapDbProductToStoreProduct(row, categories, product);
    setProducts((prev) => prev.map((current) => current.id === synced.id ? synced : current));
  };

  const deleteStoreProduct = async (productId: string) => {
    await serverApi('/api/admin/products/' + encodeURIComponent(productId), { method: 'DELETE' });
    setProducts((prev) => prev.filter((product) => product.id !== productId));
  };

  const publishCatalog = async (): Promise<{ error: string | null }> => {
    try {
      const defaultCategories = [
        { name: 'Outerwear & Clothing', slug: 'clothing' },
        { name: '316L Watches', slug: 'watches' },
        { name: '925 Jewelry', slug: 'jewelry' },
        { name: 'Accessories', slug: 'accessories' },
      ];

      const { data: existingCategories, error: catFetchErr } = await supabase
        .from('categories')
        .select('id, name, slug');

      if (catFetchErr) {
        return { error: catFetchErr.message };
      }

      let currentCats = (existingCategories as CategoryRow[]) || [];
      for (const cat of defaultCategories) {
        if (!currentCats.some((c) => c.slug === cat.slug)) {
          const { data: newCat } = await supabase
            .from('categories')
            .insert(cat)
            .select('id, name, slug')
            .single();
          if (newCat) currentCats.push(newCat as CategoryRow);
        }
      }
      setCategories(currentCats);

      const categoryMap = categoryIdBySlug(currentCats);
      const rowsToUpsert = PRODUCTS.map((product) => {
        const categoryId = categoryMap[product.category] || currentCats[0]?.id;
        return productToDbPayload(product, categoryId);
      });

      const { error: upsertErr } = await supabase
        .from('products')
        .upsert(rowsToUpsert, { onConflict: 'slug' });

      if (upsertErr) {
        return { error: upsertErr.message };
      }

      await refreshProducts();
      return { error: null };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Catalog publish failed';
      return { error: message };
    }
  };

  // Initial load of Supabase products
  useEffect(() => {
    refreshProducts();
  }, [refreshProducts]);

  const productsRef = React.useRef(products);
  productsRef.current = products;

  const loadProfileAndOrders = useCallback(async (nextUser: User | null) => {
    if (!nextUser) {
      setIsProfileAdmin(false);
      return;
    }

    let profileAdmin = false;
    const profileWithFlag = await supabase
      .from('profiles')
      .select('id, full_name, phone, is_admin')
      .eq('id', nextUser.id)
      .maybeSingle();

    if (profileWithFlag.error) {
      await supabase.from('profiles').select('id, full_name, phone').eq('id', nextUser.id).maybeSingle();
      profileAdmin = false;
    } else {
      profileAdmin = Boolean(profileWithFlag.data?.is_admin);
    }
    setIsProfileAdmin(profileAdmin);

    const selectWithMeta = 'id, user_id, total_amount, status, payment_status, metadata, created_at';
    const selectCore = 'id, user_id, total_amount, status, payment_status';
    let query = supabase.from('orders').select(selectWithMeta);
    if (!profileAdmin) {
      query = query.eq('user_id', nextUser.id);
    }
    const fullQuery = await query;

    let orderRows = fullQuery.data as OrderRow[] | null;
    if (fullQuery.error) {
      let fallbackQuery = supabase.from('orders').select(selectCore);
      if (!profileAdmin) {
        fallbackQuery = fallbackQuery.eq('user_id', nextUser.id);
      }
      const fallback = await fallbackQuery;
      orderRows = (fallback.data as OrderRow[] | null) ?? [];
    }

    if (!orderRows) return;

    const withItems = await Promise.all(
      orderRows.map(async (row) => {
        const withMeta = await supabase
          .from('order_items')
          .select('id, order_id, product_id, quantity, unit_price, metadata')
          .eq('order_id', row.id);
        const items = withMeta.error
          ? (
              await supabase
                .from('order_items')
                .select('id, order_id, product_id, quantity, unit_price')
                .eq('order_id', row.id)
            ).data
          : withMeta.data;
        return reconstructOrder(row, (items as OrderItemRow[]) || [], productsRef.current);
      })
    );

    setOrders((prev) => mergeRemoteOrders(withItems, prev));
  }, []);

  // Supabase Auth listener
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setIsAuthLoading(false);
      void loadProfileAndOrders(session?.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setIsAuthLoading(false);
      void loadProfileAndOrders(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, [loadProfileAndOrders]);

  // Save orders history to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('sk_store_order_history', JSON.stringify(orders));
    } catch {
      // ignore
    }
  }, [orders]);

  // Cart state
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('sk_store_cart');
      if (saved) return JSON.parse(saved);
    } catch {
      // fallback
    }
    const initialProduct = PRODUCTS[0];
    return [
      {
        cartItemId: `${initialProduct.id}-L-Obsidian Black`,
        productId: initialProduct.id,
        name: initialProduct.name,
        slug: initialProduct.slug,
        category: initialProduct.categoryLabel,
        price: initialProduct.price,
        originalPrice: initialProduct.originalPrice,
        image: initialProduct.image,
        selectedSize: 'L',
        selectedColour: 'Obsidian Black',
        quantity: 1,
        sku: initialProduct.sku,
      },
    ];
  });

  // Keep a persisted bag within the live stock count after a catalog refresh/admin edit.
  useEffect(() => {
    if (isProductsLoading || catalogSource !== 'supabase') return;
    setCart((previous) => {
      let changed = false;
      const next = previous.flatMap((item) => {
        const liveProduct = products.find((product) => product.id === item.productId || product.slug === item.slug);
        if (!liveProduct || liveProduct.stock <= 0) {
          changed = true;
          return [];
        }
        const quantity = Math.min(item.quantity, liveProduct.stock);
        if (quantity !== item.quantity) changed = true;
        return [{ ...item, productId: liveProduct.id, quantity }];
      });
      return changed ? next : previous;
    });
  }, [products, isProductsLoading, catalogSource]);

  // Wishlist state
  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('sk_store_wishlist');
      if (saved) return JSON.parse(saved);
    } catch {
      // fallback
    }
    return ['prod-02', 'prod-03'];
  });

  // Promo code state
  const [promoCode, setPromoCode] = useState<string>('');
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [promoError, setPromoError] = useState<string | null>(null);

  // Persist cart
  useEffect(() => {
    try {
      localStorage.setItem('sk_store_cart', JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  // Persist wishlist
  useEffect(() => {
    try {
      localStorage.setItem('sk_store_wishlist', JSON.stringify(wishlist));
    } catch {
      // ignore
    }
  }, [wishlist]);

  // Scroll to top on view change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentView, selectedProductSlug]);

  const addToast = (type: 'success' | 'info' | 'warning', title: string, message?: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const navigateToProduct = (slug: string) => {
    setSelectedProductSlug(slug);
    setCurrentView('product');
  };

  const addToCart = (product: Product, size?: string, colour?: string, quantity: number = 1) => {
    if (product.stock <= 0) {
      addToast('warning', 'Out of Stock', `${product.name} is currently unavailable.`);
      return;
    }
    const chosenSize = size || product.defaultSize || product.availableSizes[0] || 'Standard';
    const chosenColour =
      colour ||
      product.defaultColour ||
      (product.availableColours[0] ? product.availableColours[0].name : 'Default');
    const cartItemId = `${product.id}-${chosenSize}-${chosenColour}`;

    setCart((prevCart) => {
      const existingIndex = prevCart.findIndex((item) => item.cartItemId === cartItemId);
      if (existingIndex > -1) {
        const updated = [...prevCart];
        const newQty = Math.min(updated[existingIndex].quantity + quantity, product.stock);
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: newQty,
        };
        return updated;
      } else {
        const newItem: CartItem = {
          cartItemId,
          productId: product.id,
          name: product.name,
          slug: product.slug,
          category: product.categoryLabel,
          price: product.price,
          originalPrice: product.originalPrice,
          image: product.image,
          selectedSize: chosenSize,
          selectedColour: chosenColour,
          quantity: Math.min(quantity, product.stock),
          sku: product.sku,
        };
        return [...prevCart, newItem];
      }
    });

    addToast(
      'success',
      'Added to shopping bag',
      `${product.name} (${chosenSize} // ${chosenColour}) x${quantity}`
    );
  };

  const updateCartQuantity = (cartItemId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeFromCart(cartItemId);
      return;
    }
    setCart((prev) => prev.flatMap((item) => {
      if (item.cartItemId !== cartItemId) return [item];
      const liveProduct = products.find((product) => product.id === item.productId || product.slug === item.slug);
      if (!liveProduct || liveProduct.stock <= 0) return [];
      return [{ ...item, quantity: Math.min(newQuantity, liveProduct.stock) }];
    }));
  };

  const removeFromCart = (cartItemId: string) => {
    const itemToRemove = cart.find((i) => i.cartItemId === cartItemId);
    setCart((prev) => prev.filter((item) => item.cartItemId !== cartItemId));
    if (itemToRemove) {
      addToast('info', 'Removed from bag', itemToRemove.name);
    }
  };

  const clearCart = () => {
    setCart([]);
  };

  const toggleWishlist = (productId: string) => {
    const product = products.find((p) => p.id === productId);
    const productName = product ? product.name : 'Item';

    if (wishlist.includes(productId)) {
      setWishlist((prev) => prev.filter((id) => id !== productId));
      addToast('info', 'Removed from Wishlist', productName);
    } else {
      setWishlist((prev) => [...prev, productId]);
      addToast('success', 'Saved to Wishlist', productName);
    }
  };

  const isInWishlist = (productId: string) => wishlist.includes(productId);

  const applyPromoCode = (code: string): boolean => {
    const normalized = code.trim().toUpperCase();
    if (!normalized) {
      setPromoError('Please enter a voucher code');
      return false;
    }

    if (normalized === 'SKFIRST10' || normalized === 'SK10') {
      setPromoCode(normalized);
      setDiscountPercent(10);
      setPromoError(null);
      addToast('success', 'Promo Code Applied!', '10% discount applied to your order.');
      return true;
    } else if (normalized === 'STITCH20' || normalized === 'ARCHIVE20') {
      setPromoCode(normalized);
      setDiscountPercent(20);
      setPromoError(null);
      addToast('success', 'VIP Promo Applied!', '20% special discount applied.');
      return true;
    } else if (normalized === 'FREESHIP') {
      setPromoCode(normalized);
      setDiscountPercent(5);
      setPromoError(null);
      addToast('success', 'Free Shipping Voucher Applied!', '5% extra discount & free shipping.');
      return true;
    } else {
      setPromoError(`Code "${normalized}" is invalid or expired`);
      addToast('warning', 'Invalid Promo Code', 'Try "SKFIRST10" or "STITCH20"');
      return false;
    }
  };

  const removePromoCode = () => {
    setPromoCode('');
    setDiscountPercent(0);
    setPromoError(null);
    addToast('info', 'Promo code removed');
  };

  // The trusted checkout API has already saved the order before it reaches this UI state.
  const addOrder = async (order: OrderDetails) => {
    setOrders((prev) => [order, ...prev]);
    setLastOrder(order);
    await refreshProducts();
  };

  // Order status updater (Admin)
  const updateOrderStatus = async (
    orderId: string,
    status: NonNullable<OrderDetails['orderStatus']>
  ) => {
    try {
      await serverApi(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
    } catch (error) {
      addToast('warning', 'Order Update Failed', error instanceof Error ? error.message : 'Could not update this order.');
      return;
    }
    setOrders((prev) => prev.map((ord) => ord.orderId === orderId ? { ...ord, orderStatus: status } : ord));
    if (lastOrder?.orderId === orderId) setLastOrder((prev) => prev ? { ...prev, orderStatus: status } : null);
    addToast('success', 'Order Status Updated', `Order #${orderId} marked as ${status}`);
  };

  // Authentication methods
  const signIn = async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) {
        return { error: error.message };
      }
      setUser(data.user);
      addToast('success', 'Welcome Back', `Logged in as ${data.user.email}`);
      return { error: null };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Login failed';
      return { error: message };
    }
  };

  const signUp = async (email: string, password: string, fullName?: string, phone?: string) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            phone: phone,
          },
        },
      });

      if (error) {
        return { error: error.message };
      }

      if (data.user) {
        setUser(data.user);
        // Try creating profile
        try {
          await supabase.from('profiles').insert({
            id: data.user.id,
            full_name: fullName || 'VIP Member',
            phone: phone || '',
          });
        } catch {
          // RLS might trigger if confirmation required
        }
      }

      addToast(
        'success',
        'Account Created',
        'Check your inbox if email confirmation is required.'
      );
      return {
        error: null,
        message: 'Account created! Please check your email for confirmation.',
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Sign up failed';
      return { error: message };
    }
  };

  const signOut = async () => {
    try {
      await supabase.auth.signOut();
      setUser(null);
      addToast('info', 'Signed Out', 'You have been signed out.');
    } catch {
      setUser(null);
    }
  };

  // This flag only controls the UI. Supabase RLS remains the authorization boundary.
  const isAdmin = isProfileAdmin;

  // Financial calculations
  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  const cartSubtotal = cart.reduce((total, item) => total + item.price * item.quantity, 0);
  const cartOriginalTotal = cart.reduce((total, item) => total + item.originalPrice * item.quantity, 0);
  const cartSavings = Math.max(0, cartOriginalTotal - cartSubtotal);
  const discountAmount = Math.round((cartSubtotal * discountPercent) / 100);

  let baseShipping = 0;
  if (cartSubtotal > 0) {
    if (cartSubtotal >= FREE_SHIPPING_THRESHOLD || promoCode === 'FREESHIP') {
      baseShipping = STANDARD_SHIPPING_FEE;
    } else {
      baseShipping = 149;
    }
  }
  const shippingFee = activeDeliverySpeed === 'express' ? baseShipping + EXPRESS_SURCHARGE : baseShipping;
  const cartTotal = Math.max(0, cartSubtotal - discountAmount + shippingFee);

  return (
    <ShopContext.Provider
      value={{
        products,
        categories,
        isProductsLoading,
        catalogSource,
        catalogError,
        refreshProducts,
        publishCatalog,
        updateProductStock,
        addStoreProduct,
        updateStoreProduct,
        deleteStoreProduct,
        currentView,
        setCurrentView,
        selectedProductSlug,
        setSelectedProductSlug,
        navigateToProduct,
        cart,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        cartCount,
        cartSubtotal,
        cartOriginalTotal,
        cartSavings,
        promoCode,
        discountAmount,
        shippingFee,
        cartTotal,
        applyPromoCode,
        removePromoCode,
        promoError,
        wishlist,
        toggleWishlist,
        isInWishlist,
        searchQuery,
        setSearchQuery,
        selectedCategory,
        setSelectedCategory,
        lastOrder,
        setLastOrder,
        orders,
        addOrder,
        updateOrderStatus,
        toasts,
        addToast,
        removeToast,
        isMemberModalOpen,
        setIsMemberModalOpen,
        isSearchModalOpen,
        setIsSearchModalOpen,
        activeDeliverySpeed,
        setActiveDeliverySpeed,
        user,
        isAuthLoading,
        signIn,
        signUp,
        signOut,
        isAdmin,
      }}
    >
      {children}
    </ShopContext.Provider>
  );
};

export const useShop = () => {
  const context = useContext(ShopContext);
  if (!context) {
    throw new Error('useShop must be used within a ShopProvider');
  }
  return context;
};

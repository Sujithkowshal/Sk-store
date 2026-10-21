import express, { Request, Response } from 'express';
import crypto from 'crypto';
import Razorpay from 'razorpay';
import dotenv from 'dotenv';
import { createClient, SupabaseClient, User } from '@supabase/supabase-js';
import { OrderDetails, Product } from '../src/types';

dotenv.config();
dotenv.config({ path: '.env.local' });

export const apiApp = express();
apiApp.use(express.json({ limit: '100kb' }));
apiApp.use(express.urlencoded({ extended: true }));

type CheckoutItem = { slug: string; quantity: number; selectedSize?: string; selectedColour?: string };
type CustomerDetails = {
  fullName: string;
  email: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  pincode: string;
};

const serverUrl = () => process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const publishableKey = () => process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const secretKey = () => process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

function getServerClient(): SupabaseClient {
  const url = serverUrl();
  const key = secretKey();
  if (!url || !key) throw new Error('Server Supabase credentials are not configured.');
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

function getRazorpayInstance() {
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key_id || !key_secret) throw new Error('Razorpay credentials are not configured on the server.');
  return new Razorpay({ key_id, key_secret });
}

function bearerToken(req: Request): string | null {
  const value = req.header('authorization');
  return value?.startsWith('Bearer ') ? value.slice(7) : null;
}

async function getOptionalUser(req: Request): Promise<User | null> {
  const token = bearerToken(req);
  if (!token) return null;
  const url = serverUrl();
  const key = publishableKey();
  if (!url || !key) throw new Error('Supabase URL and publishable key are not configured on the server.');
  const client = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) throw new Error('Your sign-in session is invalid. Please sign in again.');
  return data.user;
}

async function requireAdmin(req: Request): Promise<{ client: SupabaseClient; user: User }> {
  const user = await getOptionalUser(req);
  if (!user) throw new Error('Sign in with an admin account to continue.');
  const client = getServerClient();
  const { data: profile, error } = await client
    .from('profiles')
    .select('is_admin')
    .eq('id', user.id)
    .maybeSingle();
  if (error) throw new Error('Could not verify admin access. Apply the SK Store database updates and try again.');
  if (!profile?.is_admin) throw new Error('Admin access is required for this action.');
  return { client, user };
}

function readCustomer(value: unknown): CustomerDetails {
  if (!value || typeof value !== 'object') throw new Error('Delivery details are required.');
  const input = value as Record<string, unknown>;
  const text = (key: string, max = 200) => typeof input[key] === 'string' ? input[key].trim().slice(0, max) : '';
  const customer: CustomerDetails = {
    fullName: text('fullName', 100),
    email: text('email', 254).toLowerCase(),
    phone: text('phone', 20).replace(/\D/g, '').slice(-10),
    addressLine1: text('addressLine1', 200),
    addressLine2: text('addressLine2', 200),
    city: text('city', 100),
    state: text('state', 100),
    pincode: text('pincode', 10),
  };
  if (!customer.fullName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email) || customer.phone.length !== 10 ||
      !customer.addressLine1 || !customer.city || !customer.state || !/^\d{6}$/.test(customer.pincode)) {
    throw new Error('Please enter valid name, email, 10-digit phone, full address, and 6-digit PIN code.');
  }
  return customer;
}

function calculateTotals(subtotal: number, promoCode: string, deliverySpeed: string) {
  const code = promoCode.trim().toUpperCase();
  const discountRate = ['SKFIRST10', 'SK10'].includes(code) ? 10
    : ['STITCH20', 'ARCHIVE20'].includes(code) ? 20
      : code === 'FREESHIP' ? 5 : 0;
  if (code && !discountRate) throw new Error('That promo code is invalid or expired.');
  const discount = Math.round(subtotal * discountRate / 100);
  const baseShipping = subtotal >= 1999 || code === 'FREESHIP' ? 0 : 149;
  const shipping = deliverySpeed === 'express' ? baseShipping + 149 : baseShipping;
  return { subtotal, discount, shipping, total: Math.max(0, subtotal - discount + shipping) };
}

function displayOrderId() {
  return `SK-${Math.floor(100000 + Math.random() * 900000)}`;
}

function asProduct(row: any): Product {
  const metadata = row.metadata && typeof row.metadata === 'object' ? row.metadata : {};
  const price = Number(row.price) || 0;
  const originalPrice = Number(row.compare_at_price) || price;
  const category = row.categories?.slug || 'clothing';
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category,
    categoryLabel: metadata.categoryLabel || `${row.categories?.name || category} // Live Drop`,
    department: metadata.department || row.categories?.name || 'Collection',
    description: row.description || '',
    longDescription: metadata.longDescription,
    price,
    originalPrice,
    discountPercent: originalPrice > price ? Math.round((originalPrice - price) * 100 / originalPrice) : 0,
    image: row.image_url || '',
    additionalImages: metadata.additionalImages || [],
    availableSizes: metadata.availableSizes || ['S', 'M', 'L', 'XL'],
    defaultSize: (metadata.availableSizes || ['S'])[0],
    availableColours: metadata.availableColours || [{ name: 'Default', hex: '#111111' }],
    defaultColour: (metadata.availableColours || [{ name: 'Default' }])[0]?.name,
    rating: Number(metadata.rating) || 4.8,
    reviewsCount: Number(metadata.reviewsCount) || 0,
    stock: Number(row.stock) || 0,
    isLowStock: Number(row.stock) > 0 && Number(row.stock) <= 5,
    tags: metadata.tags || [],
    badge: metadata.badge,
    badgeType: metadata.badgeType || 'orange',
    sku: metadata.sku || `SK-${String(row.id).slice(0, 6).toUpperCase()}`,
    specs: metadata.specs,
  };
}

function customerAddress(customer: CustomerDetails) {
  return `${customer.addressLine1}${customer.addressLine2 ? `, ${customer.addressLine2}` : ''}`;
}

function newOrderDetails(
  orderId: string,
  items: Product[],
  cart: CheckoutItem[],
  customer: CustomerDetails,
  totals: ReturnType<typeof calculateTotals>,
  deliverySpeed: string,
  paymentMethod: string,
  paymentStatus: OrderDetails['paymentStatus'],
  orderStatus: OrderDetails['orderStatus']
): OrderDetails {
  const itemDetails = cart.map((cartItem) => {
    const product = items.find((entry) => entry.slug === cartItem.slug)!;
    const colour = product.availableColours.find((entry) => entry.name === cartItem.selectedColour) || product.availableColours[0];
    return {
      cartItemId: `${product.id}-${cartItem.selectedSize || product.defaultSize || 'Standard'}-${colour?.name || 'Default'}`,
      productId: product.id,
      name: product.name,
      slug: product.slug,
      category: product.categoryLabel,
      price: product.price,
      originalPrice: product.originalPrice,
      image: product.image,
      selectedSize: cartItem.selectedSize || product.defaultSize || 'Standard',
      selectedColour: colour?.name || 'Default',
      quantity: cartItem.quantity,
      sku: product.sku,
    };
  });
  return {
    orderId,
    orderDate: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
    items: itemDetails,
    ...totals,
    customer: { fullName: customer.fullName, email: customer.email, phone: customer.phone, address: customerAddress(customer), city: customer.city, state: customer.state, pincode: customer.pincode },
    deliveryMethod: deliverySpeed === 'express' ? 'Express Air Dispatch' : 'Standard Surface Delivery',
    paymentMethod,
    paymentStatus,
    orderStatus,
    trackingNumber: '',
    estimatedDelivery: new Date(Date.now() + (deliverySpeed === 'express' ? 2 : 4) * 86400000).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }),
  };
}

apiApp.post('/api/checkout/create', async (req: Request, res: Response) => {
  try {
    const { items: rawItems, customer: rawCustomer, promoCode = '', deliverySpeed = 'standard', paymentMethod } = req.body || {};
    if (!Array.isArray(rawItems) || rawItems.length < 1 || rawItems.length > 30) throw new Error('Your bag must contain between 1 and 30 items.');
    if (!['standard', 'express'].includes(deliverySpeed)) throw new Error('Choose a valid delivery option.');
    if (!['razorpay', 'cod'].includes(paymentMethod)) throw new Error('Choose a valid payment method.');
    const customer = readCustomer(rawCustomer);
    const items: CheckoutItem[] = rawItems.map((item: any) => {
      if (!item || typeof item.slug !== 'string' || !/^[a-z0-9-]{1,120}$/.test(item.slug) ||
          !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20) {
        throw new Error('One or more bag items are invalid.');
      }
      return { slug: item.slug, quantity: item.quantity, selectedSize: typeof item.selectedSize === 'string' ? item.selectedSize.slice(0, 30) : undefined,
        selectedColour: typeof item.selectedColour === 'string' ? item.selectedColour.slice(0, 50) : undefined };
    });
    const slugs = [...new Set(items.map((item) => item.slug))];
    if (slugs.length !== items.length) {
      const counts = new Map<string, number>();
      items.forEach((item) => counts.set(item.slug, (counts.get(item.slug) || 0) + item.quantity));
      if ([...counts.values()].some((quantity) => quantity > 20)) throw new Error('Item quantity exceeds the limit.');
    }

    const client = getServerClient();
    const { data: user, error: authError } = await (async () => {
      try { return { data: await getOptionalUser(req), error: null }; }
      catch (error) { return { data: null, error }; }
    })();
    if (authError) throw authError;
    const { data: rows, error: productError } = await client.from('products')
      .select('id, slug, name, description, price, compare_at_price, category_id, image_url, stock, metadata, categories(id, name, slug)')
      .in('slug', slugs).eq('is_active', true);
    if (productError) throw new Error('Could not load live product prices. Please try again.');
    const products: Product[] = (rows || []).map(asProduct);
    if (products.length !== slugs.length) throw new Error('A product in your bag is no longer available. Refresh the catalog and try again.');
    const requestedQty = new Map<string, number>();
    items.forEach((item) => requestedQty.set(item.slug, (requestedQty.get(item.slug) || 0) + item.quantity));
    for (const product of products) {
      const quantity = requestedQty.get(product.slug) || 0;
      if (quantity > product.stock) throw new Error(`${product.name} only has ${product.stock} in stock.`);
    }
    for (const item of items) {
      const product = products.find((entry) => entry.slug === item.slug)!;
      if (item.selectedSize && product.availableSizes.length && !product.availableSizes.includes(item.selectedSize)) {
        throw new Error(`${product.name} is no longer available in size ${item.selectedSize}.`);
      }
      if (item.selectedColour && product.availableColours.length && !product.availableColours.some((colour) => colour.name === item.selectedColour)) {
        throw new Error(`${product.name} is no longer available in ${item.selectedColour}.`);
      }
    }
    const subtotal = products.reduce((total, product) => total + product.price * (requestedQty.get(product.slug) || 0), 0);
    const totals = calculateTotals(subtotal, String(promoCode), deliverySpeed);
    if (paymentMethod === 'razorpay' && totals.total < 1) throw new Error('The payment amount must be at least ₹1.');

    const orderId = displayOrderId();
    const paymentLabel = paymentMethod === 'cod' ? 'COD' : 'RAZORPAY';
    const order = newOrderDetails(orderId, products, items, customer, totals, deliverySpeed, paymentLabel,
      paymentMethod === 'cod' ? 'COD CONFIRMED' : 'PENDING', paymentMethod === 'cod' ? 'CONFIRMED' : 'PENDING');
    const metadata = { ...order, promoCode: String(promoCode).trim().toUpperCase(), deliverySpeed };
    const { data: dbOrder, error: orderError } = await client.from('orders').insert({
      user_id: user?.id || null,
      total_amount: totals.total,
      status: paymentMethod === 'cod' ? 'confirmed' : 'pending',
      payment_status: paymentMethod === 'cod' ? 'cod' : 'pending',
      metadata,
    }).select('id').single();
    if (orderError) {
      console.error('Checkout order insert failed:', orderError.message);
      const message = process.env.NODE_ENV === 'production'
        ? 'Could not save this order. Please try again.'
        : `Could not save this order: ${orderError.message}`;
      throw new Error(message);
    }
    if (!dbOrder) throw new Error('Could not save this order. Please try again.');

    const orderItems = items.map((item, index) => {
      const product = products.find((entry) => entry.slug === item.slug)!;
      const cartItem = order.items[index];
      return { order_id: dbOrder.id, product_id: product.id, product_name: product.name, quantity: item.quantity, unit_price: product.price,
        metadata: { selectedSize: cartItem.selectedSize, selectedColour: cartItem.selectedColour } };
    });
    const { error: itemError } = await client.from('order_items').insert(orderItems);
    if (itemError) {
      await client.from('orders').delete().eq('id', dbOrder.id);
      throw new Error('Could not save the items in this order. Please try again.');
    }

    if (paymentMethod === 'cod') {
      const { error: stockError } = await client.rpc('reserve_store_order_inventory', { p_order_id: dbOrder.id });
      if (stockError) {
        await client.from('order_items').delete().eq('order_id', dbOrder.id);
        await client.from('orders').delete().eq('id', dbOrder.id);
        throw new Error('Stock changed while checking out. Refresh your bag and try again.');
      }
      return res.status(200).json({ recordId: dbOrder.id, order });
    }

    const razorpay = getRazorpayInstance();
    let razorpayOrder;
    try {
      razorpayOrder = await razorpay.orders.create({ amount: Math.round(totals.total * 100), currency: 'INR', receipt: dbOrder.id, payment_capture: true });
    } catch (error) {
      await client.from('order_items').delete().eq('order_id', dbOrder.id);
      await client.from('orders').delete().eq('id', dbOrder.id);
      throw error;
    }
    const { error: metaError } = await client.from('orders').update({ metadata: { ...metadata, razorpayOrderId: razorpayOrder.id } }).eq('id', dbOrder.id);
    if (metaError) throw new Error('Payment was prepared, but the order could not be linked. Please contact support before retrying.');
    return res.status(200).json({ recordId: dbOrder.id, order, razorpayOrder: { order_id: razorpayOrder.id, amount: razorpayOrder.amount, currency: razorpayOrder.currency } });
  } catch (error: any) {
    const message = error instanceof Error ? error.message : 'Could not prepare checkout.';
    const status = /sign-in session|valid name|invalid|choose|bag must|quantity|stock|no longer available|promo code|at least/i.test(message) ? 400 : 500;
    return res.status(status).json({ error: message });
  }
});

apiApp.post('/api/verify-payment', async (req: Request, res: Response) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, store_order_id } = req.body || {};
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !store_order_id) {
      return res.status(400).json({ success: false, error: 'Payment details are incomplete.' });
    }
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) return res.status(500).json({ success: false, error: 'Payment verification is not configured.' });
    const expected = crypto.createHmac('sha256', keySecret).update(`${razorpay_order_id}|${razorpay_payment_id}`).digest();
    const supplied = Buffer.from(String(razorpay_signature), 'hex');
    if (expected.length !== supplied.length || !crypto.timingSafeEqual(expected, supplied)) {
      return res.status(400).json({ success: false, error: 'Payment signature could not be verified.' });
    }

    const client = getServerClient();
    const { data: dbOrder, error: orderError } = await client.from('orders').select('id,total_amount,payment_status,metadata').eq('id', store_order_id).maybeSingle();
    if (orderError || !dbOrder) return res.status(404).json({ success: false, error: 'The matching store order was not found.' });
    if (dbOrder.metadata?.razorpayOrderId !== razorpay_order_id) return res.status(400).json({ success: false, error: 'This payment does not match the store order.' });
    if (dbOrder.payment_status === 'paid') return res.status(200).json({ success: true, order: { ...dbOrder.metadata, paymentStatus: 'PAID' } });

    const razorpay = getRazorpayInstance();
    const [providerOrder, initialPayment] = await Promise.all([
      razorpay.orders.fetch(razorpay_order_id),
      razorpay.payments.fetch(razorpay_payment_id),
    ]);
    let payment = initialPayment;
    if (payment.status === 'authorized' && payment.order_id === razorpay_order_id && payment.amount === providerOrder.amount) {
      payment = await razorpay.payments.capture(razorpay_payment_id, providerOrder.amount, 'INR');
    }
    if (providerOrder.amount !== Math.round(Number(dbOrder.total_amount) * 100) || providerOrder.currency !== 'INR' ||
        payment.order_id !== razorpay_order_id || payment.amount !== providerOrder.amount || payment.currency !== 'INR' || payment.status !== 'captured') {
      return res.status(400).json({ success: false, error: 'Payment is not captured for the full order amount yet.' });
    }
    const updatedOrder: OrderDetails = { ...dbOrder.metadata, paymentStatus: 'PAID', orderStatus: 'CONFIRMED' };
    const { error: updateError } = await client.from('orders').update({
      payment_status: 'paid', payment_reference: razorpay_payment_id, status: 'confirmed', metadata: updatedOrder,
    }).eq('id', dbOrder.id);
    if (updateError) throw new Error('Payment was verified but the order update failed. Contact support with the payment ID.');
    const { error: stockError } = await client.rpc('reserve_store_order_inventory', { p_order_id: dbOrder.id });
    if (stockError) {
      try {
        const refund = await razorpay.payments.refund(razorpay_payment_id, { receipt: `stock-${String(dbOrder.id).slice(0, 30)}` });
        const refundedOrder: OrderDetails = { ...updatedOrder, paymentStatus: 'REFUNDED', orderStatus: 'CANCELLED' };
        await client.from('orders').update({ payment_status: 'refunded', payment_reference: refund.id, status: 'cancelled', metadata: refundedOrder }).eq('id', dbOrder.id);
        return res.status(200).json({ success: true, order: refundedOrder, inventoryIssue: true });
      } catch {
        const reviewOrder: OrderDetails = { ...updatedOrder, orderStatus: 'PROCESSING' };
        await client.from('orders').update({ status: 'payment_review', metadata: { ...reviewOrder, inventoryIssue: true } }).eq('id', dbOrder.id);
        return res.status(200).json({ success: true, order: reviewOrder, inventoryIssue: true });
      }
    }
    return res.status(200).json({ success: true, order: updatedOrder });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error instanceof Error ? error.message : 'Payment verification failed.' });
  }
});

apiApp.post('/api/admin/products', async (req: Request, res: Response) => {
  try {
    const { client } = await requireAdmin(req);
    const product = req.body?.product as Partial<Product> | undefined;
    if (!product || !product.name || !product.slug || !['clothing', 'watches', 'jewelry', 'accessories'].includes(String(product.category)) ||
        !Number.isFinite(product.price) || !Number.isFinite(product.originalPrice) || !product.image) {
      return res.status(400).json({ error: 'Product details are incomplete.' });
    }
    const { data: category, error: categoryError } = await client.from('categories').select('id').eq('slug', product.category).maybeSingle();
    if (categoryError || !category) return res.status(400).json({ error: 'Create the product category in Supabase first.' });
    const { data, error } = await client.from('products').insert({
      name: product.name.slice(0, 160), slug: product.slug.slice(0, 120), description: product.description || '',
      price: product.price, compare_at_price: product.originalPrice, category_id: category.id, image_url: product.image,
      stock: Math.max(0, Math.floor(Number(product.stock) || 0)), is_active: true,
      metadata: {
        longDescription: product.longDescription, sku: product.sku, tags: product.tags || [], badge: product.badge,
        categoryLabel: product.categoryLabel, department: product.department, additionalImages: product.additionalImages || [],
        availableSizes: product.availableSizes || [], availableColours: product.availableColours || [], specs: product.specs || {},
        rating: product.rating, reviewsCount: product.reviewsCount,
      },
    }).select('*, categories(id,name,slug)').single();
    if (error || !data) return res.status(400).json({ error: error?.message || 'Could not save this product.' });
    return res.status(201).json({ product: data });
  } catch (error: any) {
    return res.status(/admin|sign in/i.test(error?.message || '') ? 403 : 500).json({ error: error?.message || 'Could not save product.' });
  }
});

apiApp.patch('/api/admin/products/:id', async (req: Request, res: Response) => {
  try {
    const { client } = await requireAdmin(req);
    const product = req.body?.product as Partial<Product> | undefined;
    if (!product || typeof product.name !== 'string' || !product.name.trim() || product.name.length > 160 ||
        !['clothing', 'watches', 'jewelry', 'accessories'].includes(String(product.category)) ||
        !Number.isInteger(product.price) || Number(product.price) < 1 ||
        !Number.isInteger(product.originalPrice) || Number(product.originalPrice) < Number(product.price) ||
        !Number.isInteger(product.stock) || Number(product.stock) < 0 || Number(product.stock) > 100000 ||
        typeof product.image !== 'string' || !product.image.trim() || product.image.length > 2048 ||
        typeof product.description !== 'string' || product.description.length > 2000) {
      return res.status(400).json({ error: 'Enter a valid name, category, price, compare price, stock, image, and description.' });
    }
    const { data: category, error: categoryError } = await client.from('categories')
      .select('id')
      .eq('slug', product.category)
      .maybeSingle();
    if (categoryError || !category) return res.status(400).json({ error: 'Create the product category in Supabase first.' });
    const { data, error } = await client.from('products')
      .update({
        name: product.name.trim(),
        description: product.description,
        price: product.price,
        compare_at_price: product.originalPrice,
        category_id: category.id,
        image_url: product.image.trim(),
        stock: product.stock,
        metadata: {
          longDescription: product.longDescription, sku: product.sku, tags: product.tags || [], badge: product.badge,
          categoryLabel: product.categoryLabel, department: product.department, additionalImages: product.additionalImages || [],
          availableSizes: product.availableSizes || [], availableColours: product.availableColours || [], specs: product.specs || {},
          rating: product.rating, reviewsCount: product.reviewsCount,
        },
      })
      .eq('id', req.params.id)
      .eq('is_active', true)
      .select('*, categories(id,name,slug)')
      .single();
    if (error || !data) return res.status(400).json({ error: error?.message || 'Live product was not found.' });
    return res.status(200).json({ product: data });
  } catch (error: any) {
    return res.status(/admin|sign in/i.test(error?.message || '') ? 403 : 500).json({ error: error?.message || 'Could not update product.' });
  }
});

apiApp.patch('/api/admin/products/:id/stock', async (req: Request, res: Response) => {
  try {
    const { client } = await requireAdmin(req);
    const stock = Number(req.body?.stock);
    if (!Number.isInteger(stock) || stock < 0 || stock > 100000) return res.status(400).json({ error: 'Enter a valid stock count.' });
    const { data, error } = await client.from('products').update({ stock }).eq('id', req.params.id).select('id,stock').single();
    if (error || !data) return res.status(400).json({ error: error?.message || 'Product was not found.' });
    return res.status(200).json({ product: data });
  } catch (error: any) {
    return res.status(/admin|sign in/i.test(error?.message || '') ? 403 : 500).json({ error: error?.message || 'Could not update stock.' });
  }
});

// Archive products instead of hard-deleting them so past order items keep their references.
apiApp.delete('/api/admin/products/:id', async (req: Request, res: Response) => {
  try {
    const { client } = await requireAdmin(req);
    const { data, error } = await client.from('products')
      .update({ is_active: false })
      .eq('id', req.params.id)
      .select('id')
      .maybeSingle();
    if (error || !data) return res.status(404).json({ error: error?.message || 'Product was not found.' });
    return res.status(200).json({ success: true });
  } catch (error: any) {
    return res.status(/admin|sign in/i.test(error?.message || '') ? 403 : 500).json({ error: error?.message || 'Could not remove product.' });
  }
});

apiApp.patch('/api/admin/orders/:orderId/status', async (req: Request, res: Response) => {
  try {
    const { client } = await requireAdmin(req);
    const statusMap: Record<string, string> = { PENDING: 'pending', CONFIRMED: 'confirmed', PROCESSING: 'processing', DISPATCHED: 'dispatched', DELIVERED: 'delivered', CANCELLED: 'cancelled' };
    const status = statusMap[String(req.body?.status)];
    if (!status) return res.status(400).json({ error: 'Choose a valid fulfillment status.' });
    const { data: order, error: findError } = await client.from('orders').select('id,metadata').eq('metadata->>orderId', req.params.orderId).maybeSingle();
    if (findError || !order) return res.status(404).json({ error: 'Order not found.' });
    const metadata = { ...(order.metadata || {}), orderStatus: String(req.body.status) };
    const { error } = await client.from('orders').update({ status, metadata }).eq('id', order.id);
    if (error) return res.status(500).json({ error: 'Could not update order status.' });
    return res.status(200).json({ success: true });
  } catch (error: any) {
    return res.status(/admin|sign in/i.test(error?.message || '') ? 403 : 500).json({ error: error?.message || 'Could not update order.' });
  }
});

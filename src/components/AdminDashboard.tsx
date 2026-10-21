import React, { useState } from 'react';
import { useShop } from '../context/ShopContext';
import { Product, OrderDetails } from '../types';
import { generateProductWithAI } from '../lib/gemini';
import {
  ArrowLeft,
  Package,
  Layers,
  Sparkles,
  DollarSign,
  TrendingUp,
  Clock,
  CheckCircle2,
  Truck,
  RotateCw,
  Plus,
  Edit2,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  Trash2,
} from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const {
    products,
    orders,
    updateOrderStatus,
    setCurrentView,
    addToast,
    refreshProducts,
    isProductsLoading,
    addStoreProduct,
    updateStoreProduct,
    deleteStoreProduct,
    updateProductStock,
  } = useShop();

  const [activeTab, setActiveTab] = useState<'orders' | 'inventory' | 'ai'>('orders');

  // AI Product Generator form state
  const [aiPrompt, setAiPrompt] = useState('Oversized Stormproof Techwear Cargo Jacket with Fidlock magnetic closures');
  const [aiCategory, setAiCategory] = useState<'clothing' | 'watches' | 'jewelry' | 'accessories'>('clothing');
  const [aiPrice, setAiPrice] = useState(3499);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedProduct, setGeneratedProduct] = useState<any | null>(null);
  const [showProductForm, setShowProductForm] = useState(false);
  const [isSavingProduct, setIsSavingProduct] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [productForm, setProductForm] = useState({
    name: '', category: 'clothing' as Product['category'], price: '', originalPrice: '', stock: '', image: '', description: '',
  });

  // Local inventory stock adjustments

  const totalRevenue = orders.reduce((sum, ord) => sum + ord.total, 0);

  const handleGenerateAI = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsGenerating(true);
    try {
      const result = await generateProductWithAI(aiPrompt, aiCategory, aiPrice);
      setGeneratedProduct(result);
      addToast('success', 'AI Product Generated', `Created ${result.name}`);
    } catch {
      addToast('warning', 'AI Generator', 'Failed to generate product');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDeployAIDrop = async () => {
    if (!generatedProduct) return;
    const newProduct: Product = {
      id: `prod-ai-${Date.now()}`,
      slug: generatedProduct.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
      name: generatedProduct.name,
      category: generatedProduct.category,
      categoryLabel: generatedProduct.categoryLabel,
      department: generatedProduct.department,
      description: generatedProduct.description,
      longDescription: generatedProduct.longDescription,
      price: generatedProduct.price,
      originalPrice: generatedProduct.originalPrice,
      discountPercent: Math.round(((generatedProduct.originalPrice - generatedProduct.price) / generatedProduct.originalPrice) * 100),
      image: generatedProduct.image,
      additionalImages: [],
      availableSizes: ['S', 'M', 'L', 'XL'],
      availableColours: [{ name: 'Obsidian Black', hex: '#111111' }],
      rating: 5.0,
      reviewsCount: 1,
      stock: 25,
      tags: generatedProduct.tags,
      badge: generatedProduct.badge,
      badgeType: 'orange',
      sku: generatedProduct.sku,
      specs: generatedProduct.specs,
    };

    const result = await addStoreProduct(newProduct);
    if (result.error) {
      addToast('warning', 'Product Not Saved', result.error);
      return;
    }
    addToast('success', 'Drop Deployed to Store!', `${newProduct.name} is now live in the catalog.`);
    setGeneratedProduct(null);
    setActiveTab('inventory');
  };

  const handleUpdateStock = async (productId: string, delta: number) => {
    const current = products.find((p) => p.id === productId)?.stock ?? 0;
    try {
      await updateProductStock(productId, Math.max(0, current + delta));
      addToast('success', 'Stock Saved', 'The live catalog inventory has been updated.');
    } catch (error) {
      addToast('warning', 'Stock Not Saved', error instanceof Error ? error.message : 'Could not update inventory.');
    }
  };

  const handleEditProduct = (product: Product) => {
    setProductForm({
      name: product.name,
      category: product.category,
      price: String(product.price),
      originalPrice: String(product.originalPrice),
      stock: String(product.stock),
      image: product.image,
      description: product.description,
    });
    setEditingProductId(product.id);
    setShowProductForm(true);
  };

  const handleSaveProduct = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const slugBase = productForm.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const price = Number(productForm.price);
    const originalPrice = Number(productForm.originalPrice || productForm.price);
    const stock = Number(productForm.stock);
    if (!slugBase || !Number.isInteger(price) || price <= 0 || !Number.isInteger(originalPrice) || originalPrice < price || !Number.isInteger(stock) || stock < 0 || stock > 100000 || !productForm.image.trim()) {
      addToast('warning', 'Check Product Details', 'Enter a name, valid price, compare price at least as high as the price, and whole-number stock.');
      return;
    }
    const existingProduct = editingProductId
      ? products.find((product) => product.id === editingProductId)
      : undefined;
    if (editingProductId && !existingProduct) {
      addToast('warning', 'Product Not Saved', 'This live product is no longer available. Refresh the catalog and try again.');
      return;
    }
    const timestamp = Date.now();
    const product: Product = {
      ...(existingProduct || {}),
      id: existingProduct?.id || `new-${timestamp}`,
      slug: existingProduct?.slug || `${slugBase}-${timestamp.toString(36)}`,
      name: productForm.name.trim(),
      category: productForm.category,
      categoryLabel: productForm.category,
      department: productForm.category,
      description: productForm.description.trim() || 'New product from SK Store.',
      price,
      originalPrice,
      discountPercent: originalPrice > price ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0,
      image: productForm.image.trim(),
      additionalImages: existingProduct?.additionalImages || [],
      availableSizes: existingProduct?.availableSizes || [],
      availableColours: existingProduct?.availableColours || [{ name: 'Default', hex: '#111111' }],
      rating: existingProduct?.rating || 0,
      reviewsCount: existingProduct?.reviewsCount || 0,
      stock,
      tags: existingProduct?.tags || [],
      sku: existingProduct?.sku || `SK-${timestamp.toString(36).toUpperCase()}`,
    };
    setIsSavingProduct(true);
    try {
      if (existingProduct) {
        await updateStoreProduct(product);
      } else {
        const result = await addStoreProduct(product);
        if (result.error) throw new Error(result.error);
      }
      setProductForm({ name: '', category: 'clothing', price: '', originalPrice: '', stock: '', image: '', description: '' });
      setShowProductForm(false);
      setEditingProductId(null);
      addToast('success', existingProduct ? 'Product Updated' : 'Product Added', `${product.name} is now in your live catalog.`);
    } catch (error) {
      addToast('warning', 'Product Not Saved', error instanceof Error ? error.message : 'Could not save this product.');
    } finally {
      setIsSavingProduct(false);
    }
  };

  const handleRemoveProduct = async (product: Product) => {
    if (!window.confirm(`Remove ${product.name} from the storefront? Past orders will be kept.`)) return;
    try {
      await deleteStoreProduct(product.id);
      addToast('success', 'Product Removed', `${product.name} is no longer visible in the storefront.`);
    } catch (error) {
      addToast('warning', 'Product Not Removed', error instanceof Error ? error.message : 'Could not remove this product.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F6F8] text-[#222222] pb-16 font-jakarta">
      {/* Editorial Ops Bar */}
      <div className="bg-[#111111] text-white py-6 px-4 sm:px-8 border-b border-neutral-800">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="text-[10px] font-mono tracking-widest text-neutral-400 uppercase">
                SK CENTRAL OPERATIONS // ADMIN PORTAL
              </span>
            </div>
            <h1 className="font-syne font-extrabold text-2xl sm:text-3xl tracking-tight text-white flex items-center gap-3">
              OPS CONTROL CENTER
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => refreshProducts()}
              disabled={isProductsLoading}
              className="text-xs font-mono bg-neutral-800 hover:bg-neutral-700 text-neutral-200 px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCw className={`w-3.5 h-3.5 ${isProductsLoading ? 'animate-spin' : ''}`} />
              SYNC SUPABASE
            </button>
            <button
              onClick={() => setCurrentView('home')}
              className="text-xs font-mono font-bold bg-[#6C3CE9] hover:bg-[#582cd1] text-white px-4 py-2 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              BACK TO STOREFRONT
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-8 space-y-8">
        {/* KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-[#E7E7EB] shadow-sm">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-xs font-mono uppercase">Gross Revenue</span>
              <DollarSign className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="font-syne font-extrabold text-2xl text-neutral-900">
              ₹{totalRevenue.toLocaleString('en-IN')}
            </div>
            <p className="text-[11px] text-neutral-400 mt-1">Processed in current session & DB</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-[#E7E7EB] shadow-sm">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-xs font-mono uppercase">Total Orders</span>
              <Package className="w-4 h-4 text-[#6C3CE9]" />
            </div>
            <div className="font-syne font-extrabold text-2xl text-neutral-900">
              {orders.length}
            </div>
            <p className="text-[11px] text-neutral-400 mt-1">Live order archive count</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-[#E7E7EB] shadow-sm">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-xs font-mono uppercase">Active Products</span>
              <Layers className="w-4 h-4 text-[#FF8A00]" />
            </div>
            <div className="font-syne font-extrabold text-2xl text-neutral-900">
              {products.length} Drops
            </div>
            <p className="text-[11px] text-neutral-400 mt-1">Synchronized with Supabase</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-[#E7E7EB] shadow-sm">
            <div className="flex items-center justify-between text-neutral-500 mb-2">
              <span className="text-xs font-mono uppercase">System Health</span>
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="font-syne font-bold text-base text-emerald-600 mt-1">
              SUPABASE ONLINE
            </div>
            <p className="text-[11px] text-neutral-400 mt-1">REST API & Auth Active</p>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-neutral-300 gap-2">
          <button
            onClick={() => setActiveTab('orders')}
            className={`px-5 py-3 text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'orders'
                ? 'border-[#6C3CE9] text-black'
                : 'border-transparent text-neutral-500 hover:text-black'
            }`}
          >
            <Package className="w-4 h-4" />
            ORDERS DISPATCH ({orders.length})
          </button>
          <button
            onClick={() => setActiveTab('inventory')}
            className={`px-5 py-3 text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'inventory'
                ? 'border-[#6C3CE9] text-black'
                : 'border-transparent text-neutral-500 hover:text-black'
            }`}
          >
            <Layers className="w-4 h-4" />
            INVENTORY & DROPS ({products.length})
          </button>
          <button
            onClick={() => setActiveTab('ai')}
            className={`px-5 py-3 text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'ai'
                ? 'border-[#6C3CE9] text-black'
                : 'border-transparent text-neutral-500 hover:text-black'
            }`}
          >
            <Sparkles className="w-4 h-4 text-[#FF8A00]" />
            AI PRODUCT STUDIO (GEMINI)
          </button>
        </div>

        {/* TAB 1: ORDERS */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            {orders.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 text-center border border-[#E7E7EB] space-y-3">
                <Package className="w-10 h-10 text-neutral-300 mx-auto" />
                <h3 className="font-syne font-bold text-lg text-neutral-800">No Orders in Archive Yet</h3>
                <p className="text-xs text-neutral-500 max-w-sm mx-auto">
                  When customers place orders via UPI, Card, or COD in Checkout, they will appear here with live fulfillment controls.
                </p>
                <button
                  onClick={() => setCurrentView('checkout')}
                  className="px-4 py-2 bg-neutral-900 hover:bg-black text-white text-xs font-mono font-bold rounded-lg cursor-pointer"
                >
                  TEST CHECKOUT NOW
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((ord) => (
                  <div
                    key={ord.orderId}
                    className="bg-white rounded-2xl p-5 border border-[#E7E7EB] shadow-sm space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-neutral-100 gap-2">
                      <div className="flex items-center gap-3">
                        <span className="font-syne font-extrabold text-base text-black">
                          #{ord.orderId}
                        </span>
                        <span className="text-[11px] font-mono text-neutral-500">
                          {ord.orderDate}
                        </span>
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-neutral-100 text-neutral-700">
                          {ord.paymentMethod} • {ord.paymentStatus || 'PAID'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono text-neutral-400">STATUS:</span>
                        <select
                          value={ord.orderStatus || 'CONFIRMED'}
                          onChange={(e) =>
                            updateOrderStatus(ord.orderId, e.target.value as any)
                          }
                          className="text-xs font-mono font-bold bg-[#F6F6F8] border border-neutral-300 rounded-md px-2.5 py-1 text-black cursor-pointer focus:outline-none focus:border-[#6C3CE9]"
                        >
                          <option value="PENDING">AWAITING PAYMENT</option>
                          <option value="CONFIRMED">CONFIRMED</option>
                          <option value="PROCESSING">PROCESSING</option>
                          <option value="DISPATCHED">DISPATCHED</option>
                          <option value="DELIVERED">DELIVERED</option>
                          <option value="CANCELLED">CANCELLED</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                      <div>
                        <span className="block text-[10px] font-mono text-neutral-400 uppercase">
                          CUSTOMER
                        </span>
                        <p className="font-semibold text-neutral-900">{ord.customer.fullName}</p>
                        <p className="text-neutral-500">{ord.customer.email}</p>
                        <p className="text-neutral-500">+91 {ord.customer.phone}</p>
                      </div>

                      <div>
                        <span className="block text-[10px] font-mono text-neutral-400 uppercase">
                          SHIPPING DESTINATION
                        </span>
                        <p className="text-neutral-800">{ord.customer.address}</p>
                        <p className="text-neutral-500">
                          {ord.customer.city}, {ord.customer.state} - {ord.customer.pincode}
                        </p>
                        <p className="text-[11px] text-[#6C3CE9] font-mono mt-1">
                          Tracking: {ord.trackingNumber}
                        </p>
                      </div>

                      <div className="bg-[#F6F6F8] p-3 rounded-xl border border-neutral-200/80">
                        <span className="block text-[10px] font-mono text-neutral-400 uppercase mb-1">
                          LINE ITEMS ({ord.items.length})
                        </span>
                        <div className="space-y-1">
                          {ord.items.map((it, idx) => (
                            <div key={idx} className="flex justify-between text-[11px]">
                              <span className="truncate max-w-[150px]">
                                {it.name} ({it.selectedSize}) x{it.quantity}
                              </span>
                              <span className="font-mono font-semibold">
                                ₹{(it.price * it.quantity).toLocaleString('en-IN')}
                              </span>
                            </div>
                          ))}
                        </div>
                        <div className="pt-2 mt-2 border-t border-neutral-200 flex justify-between font-bold text-xs">
                          <span>Total Paid:</span>
                          <span className="font-syne text-[#6C3CE9]">
                            ₹{ord.total.toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: INVENTORY & CATALOG */}
        {activeTab === 'inventory' && (
          <div className="bg-white rounded-2xl border border-[#E7E7EB] overflow-hidden shadow-sm">
            <div className="p-4 bg-[#111111] text-white flex items-center justify-between text-xs">
              <span className="font-mono tracking-wider uppercase text-neutral-300">
                ACTIVE CATALOG REGISTRY ({products.length} PIECES)
              </span>
              <div className="flex items-center gap-3">
                <span className="hidden sm:inline text-[11px] font-mono text-emerald-400">LIVE EDITABLE CATALOG</span>
                <button
                  type="button"
                    onClick={() => {
                      if (showProductForm) {
                        setShowProductForm(false);
                        setEditingProductId(null);
                      } else {
                        setProductForm({ name: '', category: 'clothing', price: '', originalPrice: '', stock: '', image: '', description: '' });
                        setEditingProductId(null);
                        setShowProductForm(true);
                      }
                    }}
                    className="rounded-lg bg-[#6C3CE9] px-3 py-2 font-mono text-[11px] font-bold text-white hover:bg-[#582cd1]"
                  >
                    {showProductForm ? 'CLOSE FORM' : '+ ADD PRODUCT'}
                  </button>
              </div>
            </div>

            {showProductForm && (
              <form onSubmit={handleSaveProduct} className="grid grid-cols-1 gap-3 border-b border-neutral-200 bg-neutral-50 p-4 sm:grid-cols-2 lg:grid-cols-3">
                <p className="text-xs font-mono font-bold uppercase text-neutral-600 sm:col-span-2 lg:col-span-3">
                  {editingProductId
                    ? `Editing live product: ${productForm.name}`
                    : 'Add a new live product'}
                </p>
                <input required maxLength={160} value={productForm.name} onChange={(event) => setProductForm((form) => ({ ...form, name: event.target.value }))} placeholder="Product name" className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm" />
                <select value={productForm.category} onChange={(event) => setProductForm((form) => ({ ...form, category: event.target.value as Product['category'] }))} className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm">
                  <option value="clothing">Outerwear & Clothing</option>
                  <option value="watches">316L Watches</option>
                  <option value="jewelry">925 Jewelry</option>
                  <option value="accessories">Accessories</option>
                </select>
                <input required type="number" min="1" step="1" value={productForm.price} onChange={(event) => setProductForm((form) => ({ ...form, price: event.target.value }))} placeholder="Selling price (₹)" className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm" />
                <input type="number" min="1" step="1" value={productForm.originalPrice} onChange={(event) => setProductForm((form) => ({ ...form, originalPrice: event.target.value }))} placeholder="Original price (₹, optional)" className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm" />
                <input required type="number" min="0" max="100000" step="1" value={productForm.stock} onChange={(event) => setProductForm((form) => ({ ...form, stock: event.target.value }))} placeholder="Available pieces" className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm" />
                <input required type="url" value={productForm.image} onChange={(event) => setProductForm((form) => ({ ...form, image: event.target.value }))} placeholder="Product image URL" className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm" />
                <textarea maxLength={2000} value={productForm.description} onChange={(event) => setProductForm((form) => ({ ...form, description: event.target.value }))} placeholder="Short description (optional)" className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm sm:col-span-2" />
                <button disabled={isSavingProduct} type="submit" className="rounded-lg bg-black px-4 py-2 text-sm font-bold text-white disabled:opacity-50">{isSavingProduct ? 'SAVING…' : editingProductId ? 'SAVE CHANGES' : 'SAVE PRODUCT'}</button>
              </form>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F6F6F8] border-b border-neutral-200 font-mono text-[11px] text-neutral-600 uppercase">
                  <tr>
                    <th className="py-3 px-4">Item</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Price</th>
                    <th className="py-3 px-4">Stock</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {products.map((p) => {
                    const currentStock = p.stock;
                    return (
                      <tr key={p.id} className="hover:bg-neutral-50 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={p.image}
                              alt={p.name}
                              className="w-10 h-10 object-cover rounded-md bg-neutral-100 shrink-0 border border-neutral-200"
                            />
                            <div>
                              <p className="font-bold text-neutral-900">{p.name}</p>
                              <p className="text-[10px] font-mono text-neutral-400">{p.sku}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 capitalize font-mono text-neutral-600">
                          {p.category}
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-neutral-900">
                          ₹{p.price.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5 font-mono">
                            <button
                              onClick={() => handleUpdateStock(p.id, -1)}
                              className="w-6 h-6 rounded bg-neutral-200 hover:bg-neutral-300 flex items-center justify-center font-bold text-xs cursor-pointer"
                            >
                              -
                            </button>
                            <span className="w-8 text-center font-bold text-sm">
                              {currentStock}
                            </span>
                            <button
                              onClick={() => handleUpdateStock(p.id, 1)}
                              className="w-6 h-6 rounded bg-neutral-200 hover:bg-neutral-300 flex items-center justify-center font-bold text-xs cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-block text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                              currentStock > 10
                                ? 'bg-emerald-100 text-emerald-800'
                                : currentStock > 0
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {currentStock > 10
                              ? 'HEALTHY'
                              : currentStock > 0
                              ? 'LOW STOCK'
                              : 'DEPLETED'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-3">
                            <button
                              onClick={() => handleEditProduct(p)}
                              className="inline-flex items-center gap-1 text-[#6C3CE9] hover:text-[#4d25b5] font-mono text-[11px] font-bold cursor-pointer"
                              aria-label={`Edit ${p.name}`}
                            >
                              <Edit2 className="h-3.5 w-3.5" /> EDIT
                            </button>
                            <button
                              onClick={() => handleRemoveProduct(p)}
                              className="inline-flex items-center gap-1 text-red-600 hover:text-red-800 font-mono text-[11px] font-bold cursor-pointer"
                              aria-label={`Remove ${p.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" /> REMOVE
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: AI PRODUCT STUDIO (GEMINI) */}
        {activeTab === 'ai' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Input Form */}
            <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-[#E7E7EB] shadow-sm space-y-5">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#FF8A00]" />
                  <span className="text-[11px] font-mono text-neutral-500 uppercase">
                    GEMINI 2.5 ARCHIVE GENERATOR
                  </span>
                </div>
                <h3 className="font-syne font-bold text-xl text-neutral-900">
                  Generate Capsule Drop
                </h3>
                <p className="text-xs text-neutral-500">
                  Describe a product concept and Gemini will draft complete architectural technical specs, descriptions, pricing, and imagery.
                </p>
              </div>

              <form onSubmit={handleGenerateAI} className="space-y-4">
                <div>
                  <label className="block text-xs font-mono uppercase text-neutral-600 mb-1">
                    Drop Category
                  </label>
                  <select
                    value={aiCategory}
                    onChange={(e) => setAiCategory(e.target.value as any)}
                    className="w-full text-xs bg-[#F6F6F8] border border-neutral-300 rounded-lg p-2.5 text-black font-semibold focus:outline-none focus:border-[#6C3CE9]"
                  >
                    <option value="clothing">Outerwear & Clothing</option>
                    <option value="watches">316L Watches</option>
                    <option value="jewelry">Solid 925 Jewelry</option>
                    <option value="accessories">Tactical Accessories</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-neutral-600 mb-1">
                    Design Prompt / Materials
                  </label>
                  <textarea
                    rows={3}
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder="e.g. Minimalist titanium signet ring with micro-etched coordinate markings..."
                    className="w-full text-xs bg-[#F6F6F8] border border-neutral-300 rounded-lg p-2.5 text-black focus:outline-none focus:border-[#6C3CE9]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-neutral-600 mb-1">
                    Target Retail Price (₹ INR)
                  </label>
                  <input
                    type="number"
                    value={aiPrice}
                    onChange={(e) => setAiPrice(Number(e.target.value))}
                    className="w-full text-xs font-mono bg-[#F6F6F8] border border-neutral-300 rounded-lg p-2.5 text-black focus:outline-none focus:border-[#6C3CE9]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isGenerating}
                  className="w-full py-3 bg-[#111111] hover:bg-[#6C3CE9] disabled:opacity-50 text-white font-syne font-bold text-xs uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md"
                >
                  <Sparkles className="w-4 h-4 text-[#FF8A00]" />
                  {isGenerating ? 'ENGINEERING DROP WITH AI...' : 'GENERATE ARCHIVE PIECE'}
                </button>
              </form>
            </div>

            {/* Generated Preview */}
            <div className="lg:col-span-7">
              {generatedProduct ? (
                <div className="bg-white rounded-2xl border border-neutral-300 shadow-lg overflow-hidden space-y-4 p-6">
                  <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">
                      ✓ READY FOR DEPLOYMENT
                    </span>
                    <span className="text-xs font-mono text-neutral-500 font-bold">
                      {generatedProduct.sku}
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-5">
                    <img
                      src={generatedProduct.image}
                      alt={generatedProduct.name}
                      className="w-full sm:w-48 h-48 object-cover rounded-xl border border-neutral-200 bg-neutral-100"
                    />

                    <div className="space-y-2 flex-1">
                      <span className="text-[10px] font-mono tracking-widest text-[#FF8A00] uppercase font-bold block">
                        {generatedProduct.categoryLabel}
                      </span>
                      <h4 className="font-syne font-extrabold text-xl text-neutral-900">
                        {generatedProduct.name}
                      </h4>
                      <div className="flex items-baseline gap-2">
                        <span className="font-syne font-bold text-lg text-black">
                          ₹{generatedProduct.price.toLocaleString('en-IN')}
                        </span>
                        <span className="text-xs text-neutral-400 line-through font-mono">
                          ₹{generatedProduct.originalPrice.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-600 leading-relaxed">
                        {generatedProduct.description}
                      </p>
                    </div>
                  </div>

                  {/* Specs */}
                  <div className="bg-[#F6F6F8] p-4 rounded-xl border border-neutral-200 text-xs space-y-2">
                    <span className="block text-[10px] font-mono text-neutral-500 uppercase font-bold">
                      TECHNICAL SPECIFICATIONS
                    </span>
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      {Object.entries(generatedProduct.specs).map(([k, v]) => (
                        <div key={k}>
                          <span className="font-mono text-neutral-400 capitalize">{k}: </span>
                          <span className="font-semibold text-neutral-800">{String(v)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={handleDeployAIDrop}
                    className="w-full py-3 bg-[#6C3CE9] hover:bg-[#582cd1] text-white font-syne font-bold text-xs uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                  >
                    <Plus className="w-4 h-4" />
                    DEPLOY THIS DROP TO LIVE STOREFRONT
                  </button>
                </div>
              ) : (
                <div className="bg-white rounded-2xl p-12 text-center border border-dashed border-neutral-300 space-y-3 h-full flex flex-col items-center justify-center">
                  <Sparkles className="w-10 h-10 text-neutral-300" />
                  <h4 className="font-syne font-bold text-base text-neutral-700">
                    AI Drop Preview Chamber
                  </h4>
                  <p className="text-xs text-neutral-400 max-w-sm">
                    Enter your concept in the generator form to see the complete architectural streetwear piece with technical specifications and deployment controls.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import { useShop } from '../context/ShopContext';
import { 
  Heart, 
  ShoppingBag, 
  Zap, 
  ShieldCheck, 
  Truck, 
  RotateCcw, 
  Check, 
  ArrowLeft,
  ChevronRight,
  Share2,
  Info,
  Ruler,
  Clock,
  Sparkles
} from 'lucide-react';

export const ProductDetailView: React.FC = () => {
  const {
    products,
    selectedProductSlug,
    navigateToProduct,
    setCurrentView,
    addToCart,
    toggleWishlist,
    isInWishlist,
    addToast,
  } = useShop();

  // Find product or fallback to first product
  const product = products.find((p) => p.slug === selectedProductSlug) || products[0];

  // Image Gallery selection
  const allImages = [
    { label: 'MAIN', url: product.image },
    ...product.additionalImages,
  ];
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  // Variant selections
  const [selectedSize, setSelectedSize] = useState<string>(product.defaultSize || product.availableSizes[0] || 'Standard');
  const [selectedColour, setSelectedColour] = useState<string>(
    product.defaultColour || (product.availableColours[0] ? product.availableColours[0].name : 'Default')
  );
  const [quantity, setQuantity] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<'specs' | 'fit' | 'shipping' | 'care'>('specs');
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);

  // Reset variant selections when selected product changes
  useEffect(() => {
    setActiveImageIndex(0);
    setSelectedSize(product.defaultSize || product.availableSizes[0] || 'Standard');
    setSelectedColour(product.defaultColour || (product.availableColours[0] ? product.availableColours[0].name : 'Default'));
    setQuantity(1);
  }, [product.id]);

  useEffect(() => {
    setQuantity((current) => Math.max(1, Math.min(current, Math.max(1, product.stock))));
  }, [product.stock]);

  const handleAddToCart = () => {
    addToCart(product, selectedSize, selectedColour, quantity);
  };

  const handleBuyNow = () => {
    addToCart(product, selectedSize, selectedColour, quantity);
    setCurrentView('checkout');
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: product.name,
        text: product.description,
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(window.location.href);
      addToast('info', 'Link Copied', 'Product link copied to clipboard');
    }
  };

  // Pair with this drop items
  const relatedProducts = products
    .filter((p) => p.id !== product.id)
    .slice(0, 4);

  return (
    <div className="min-h-screen bg-[#F6F6F8] pb-24">
      {/* Breadcrumb Navigation Bar */}
      <div className="bg-white border-b border-[#E7E7EB] py-3">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between text-xs text-neutral-500">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              <button 
                onClick={() => setCurrentView('home')}
                className="hover:text-black transition-colors cursor-pointer"
              >
                HOME
              </button>
              <ChevronRight className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
              <button 
                onClick={() => setCurrentView('shop')}
                className="hover:text-black transition-colors cursor-pointer uppercase"
              >
                ARCHIVE DROPS
              </button>
              <ChevronRight className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
              <span className="text-black font-semibold uppercase truncate">
                {product.name}
              </span>
            </div>

            <button
              onClick={() => setCurrentView('shop')}
              className="hidden sm:flex items-center gap-1.5 text-neutral-600 hover:text-black font-mono text-[11px] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> BACK TO CATALOG
            </button>
          </div>
        </div>
      </div>

      {/* Main Product Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14">
          
          {/* LEFT: Multi-image Gallery */}
          <div className="lg:col-span-7 space-y-4">
            {/* Main Stage Image */}
            <div className="relative aspect-[4/5] sm:aspect-[1/1] lg:aspect-[4/5] bg-white rounded-3xl overflow-hidden border border-[#E7E7EB] shadow-sm">
              <img
                src={allImages[activeImageIndex]?.url || product.image}
                alt={`${product.name} - ${allImages[activeImageIndex]?.label || 'View'}`}
                className="w-full h-full object-cover object-center transition-all duration-300"
              />

              {/* Floating badges */}
              <div className="absolute top-4 left-4 flex flex-col gap-2 items-start">
                {product.badge && (
                  <span className={`text-[11px] font-mono uppercase font-bold px-3 py-1 rounded-full shadow-md ${
                    product.badgeType === 'orange'
                      ? 'bg-[#FF8A00] text-black'
                      : 'bg-black text-white'
                  }`}>
                    {product.badge}
                  </span>
                )}
                {product.isLowStock && (
                  <span className="text-[10px] font-mono bg-rose-600 text-white px-2.5 py-0.5 rounded-full font-bold uppercase shadow-sm">
                    {product.lowStockText || 'Low Stock In Bengaluru Hub'}
                  </span>
                )}
              </div>

              {/* Share & Wishlist quick buttons */}
              <div className="absolute top-4 right-4 flex items-center gap-2">
                <button
                  onClick={handleShare}
                  className="p-3 rounded-full bg-white/90 backdrop-blur-md text-neutral-700 hover:text-black hover:bg-white shadow-md transition-colors cursor-pointer"
                  title="Share Drop"
                >
                  <Share2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => toggleWishlist(product.id)}
                  className="p-3 rounded-full bg-white/90 backdrop-blur-md text-neutral-700 hover:text-[#6C3CE9] hover:bg-white shadow-md transition-colors cursor-pointer"
                  title="Save to Wishlist"
                >
                  <Heart className={`w-4 h-4 ${isInWishlist(product.id) ? 'text-[#6C3CE9] fill-[#6C3CE9]' : ''}`} />
                </button>
              </div>

              {/* Technical Overlay Pill */}
              <div className="absolute bottom-4 left-4 right-4 bg-black/80 backdrop-blur-md text-white px-4 py-2.5 rounded-xl border border-white/10 flex items-center justify-between text-xs font-mono">
                <span className="text-neutral-400">SKU: {product.sku}</span>
                <span className="text-[#FF8A00]">VIEW: {allImages[activeImageIndex]?.label || 'PRIMARY'}</span>
              </div>
            </div>

            {/* Thumbnail Selectors */}
            {allImages.length > 1 && (
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
                {allImages.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImageIndex(idx)}
                    className={`relative aspect-square rounded-2xl overflow-hidden border-2 transition-all bg-white cursor-pointer ${
                      activeImageIndex === idx
                        ? 'border-black ring-2 ring-black/10'
                        : 'border-[#E7E7EB] opacity-70 hover:opacity-100 hover:border-neutral-400'
                    }`}
                  >
                    <img src={img.url} alt={img.label} className="w-full h-full object-cover" />
                    <span className="absolute bottom-1 left-1 right-1 text-[9px] font-mono text-center bg-black/75 text-white rounded py-0.5 uppercase">
                      {img.label}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT: Product Specifications, Variant Selectors & Cart Actions */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Header info */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-[11px] font-mono uppercase tracking-widest text-neutral-500 font-bold">
                  {product.categoryLabel}
                </span>
                <span className="text-neutral-300">•</span>
                <div className="flex items-center text-xs text-amber-500 font-bold">
                  ★ {product.rating}
                  <span className="text-neutral-400 font-normal ml-1">({product.reviewsCount} reviews)</span>
                </div>
              </div>

              <h1 className="font-syne font-extrabold text-2xl sm:text-3xl lg:text-4xl text-neutral-900 tracking-tight leading-tight">
                {product.name}
              </h1>

              {/* Price Banner */}
              <div className="mt-4 p-4 bg-white rounded-2xl border border-[#E7E7EB] flex items-center justify-between">
                <div>
                  <div className="flex items-baseline gap-3">
                    <span className="font-syne font-black text-2xl sm:text-3xl text-neutral-900">
                      ₹{product.price.toLocaleString('en-IN')}
                    </span>
                    {product.originalPrice > product.price && (
                      <span className="text-sm sm:text-base text-neutral-400 line-through">
                        ₹{product.originalPrice.toLocaleString('en-IN')}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-neutral-500 mt-0.5 font-mono">
                    Inclusive of all taxes & standard metro delivery
                  </p>
                </div>

                {product.discountPercent > 0 && (
                  <div className="text-right">
                    <span className="inline-block bg-[#16834A] text-white text-xs font-mono font-bold px-2.5 py-1 rounded-lg">
                      SAVE {product.discountPercent}%
                    </span>
                    <span className="block text-[10px] text-emerald-700 font-semibold mt-1">
                      ₹{(product.originalPrice - product.price).toLocaleString('en-IN')} OFF
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Description */}
            <div className="text-xs sm:text-sm text-neutral-700 leading-relaxed font-normal">
              {product.longDescription || product.description}
            </div>

            {/* Colour Swatches */}
            {product.availableColours.length > 0 && (
              <div className="space-y-2.5 pt-2 border-t border-[#E7E7EB]">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-syne font-bold uppercase text-neutral-900">
                    COLOUR: <span className="text-neutral-600 font-medium">{selectedColour}</span>
                  </span>
                  <span className="text-[11px] font-mono text-neutral-400">
                    {product.availableColours.length} VARIANTS
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  {product.availableColours.map((col) => (
                    <button
                      key={col.name}
                      onClick={() => setSelectedColour(col.name)}
                      className={`group relative p-1 rounded-full transition-all cursor-pointer ${
                        selectedColour === col.name
                          ? 'ring-2 ring-black scale-105'
                          : 'ring-1 ring-neutral-300 hover:ring-neutral-500'
                      }`}
                      title={col.name}
                    >
                      <span
                        className="block w-6 h-6 rounded-full border border-black/10"
                        style={{ backgroundColor: col.hex }}
                      ></span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Size Selector */}
            {product.availableSizes.length > 0 && (
              <div className="space-y-2.5 pt-2 border-t border-[#E7E7EB]">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-syne font-bold uppercase text-neutral-900">
                    SELECT SIZE: <span className="text-neutral-600 font-medium">{selectedSize}</span>
                  </span>
                  <button
                    onClick={() => setIsSizeGuideOpen(true)}
                    className="text-[11px] font-mono text-[#6C3CE9] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Ruler className="w-3.5 h-3.5" /> SIZE GUIDE
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {product.availableSizes.map((size) => (
                    <button
                      key={size}
                      onClick={() => setSelectedSize(size)}
                      className={`min-w-12 h-11 px-3 rounded-xl font-mono text-xs font-bold transition-all cursor-pointer flex items-center justify-center ${
                        selectedSize === size
                          ? 'bg-black text-white shadow-md'
                          : 'bg-white text-neutral-800 border border-[#E7E7EB] hover:border-black'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity Adjuster & Actions */}
            <div className="pt-2 border-t border-[#E7E7EB] space-y-4">
              <div className="flex items-center gap-4">
                <span className="text-xs font-syne font-bold uppercase text-neutral-900">
                  QUANTITY:
                </span>
                <div className="flex items-center border border-[#E7E7EB] bg-white rounded-xl overflow-hidden shadow-sm">
                  <button
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    className="px-3.5 py-2 text-neutral-600 hover:text-black disabled:opacity-30 cursor-pointer"
                  >
                    -
                  </button>
                  <span className="px-4 py-2 font-mono text-xs font-bold text-neutral-900 min-w-8 text-center">
                    {quantity}
                  </span>
                  <button
                    onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                    disabled={quantity >= product.stock}
                    className="px-3.5 py-2 text-neutral-600 hover:text-black disabled:opacity-30 cursor-pointer"
                  >
                    +
                  </button>
                </div>
                <span className="text-[11px] font-mono text-neutral-500">
                  {product.stock} Units In Stock
                </span>
              </div>

              {/* CTAs: Add to Cart & Buy Now */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  onClick={handleAddToCart}
                  disabled={product.stock <= 0}
                  className="w-full py-3.5 bg-black hover:bg-neutral-800 text-white rounded-2xl font-syne font-bold text-xs uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-2 shadow-md cursor-pointer group disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ShoppingBag className="w-4 h-4 transition-transform group-hover:scale-110" />
                  <span>ADD TO SHOPPING BAG</span>
                </button>

                <button
                  onClick={handleBuyNow}
                  disabled={product.stock <= 0}
                  className="w-full py-3.5 bg-[#6C3CE9] hover:bg-[#582cb8] text-white rounded-2xl font-syne font-bold text-xs uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Zap className="w-4 h-4 fill-white text-white" />
                  <span>BUY NOW // EXPRESS CHECKOUT</span>
                </button>
              </div>
            </div>

            {/* Assurances Banner */}
            <div className="bg-white rounded-2xl p-4 border border-[#E7E7EB] space-y-3">
              <div className="flex items-center gap-3 text-xs text-neutral-800">
                <Truck className="w-4 h-4 text-[#FF8A00] shrink-0" />
                <span>Free express delivery on orders over ₹1,999 across India</span>
              </div>
              <div className="flex items-center gap-3 text-xs text-neutral-800">
                <RotateCcw className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>7-Day doorstep sizing exchange guarantee</span>
              </div>
              <div className="flex items-center gap-3 text-xs text-neutral-800">
                <ShieldCheck className="w-4 h-4 text-[#6C3CE9] shrink-0" />
                <span>100% Authentic materials with BIS & hallmarked specifications</span>
              </div>
            </div>

            {/* Technical Tabs & Specs */}
            <div className="bg-white rounded-2xl border border-[#E7E7EB] overflow-hidden">
              <div className="flex border-b border-[#E7E7EB] text-xs font-syne font-bold">
                {[
                  { id: 'specs', label: 'SPECS' },
                  { id: 'fit', label: 'SILHOUETTE' },
                  { id: 'shipping', label: 'DISPATCH' },
                  { id: 'care', label: 'CARE' },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setActiveTab(t.id as any)}
                    className={`flex-1 py-3 text-center transition-colors cursor-pointer ${
                      activeTab === t.id
                        ? 'border-b-2 border-black text-black bg-[#F6F6F8]/50'
                        : 'text-neutral-500 hover:text-black'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="p-5 text-xs text-neutral-600">
                {activeTab === 'specs' && (
                  <div className="space-y-2 font-mono">
                    {product.specs &&
                      Object.entries(product.specs).map(([k, v]) => (
                        <div key={k} className="flex justify-between py-1 border-b border-neutral-100 last:border-0">
                          <span className="text-neutral-400 capitalize">{k.replace(/([A-Z])/g, ' $1')}:</span>
                          <span className="text-neutral-900 font-semibold">{v}</span>
                        </div>
                      ))}
                    <div className="flex justify-between py-1">
                      <span className="text-neutral-400">Department:</span>
                      <span className="text-neutral-900 font-semibold">{product.department}</span>
                    </div>
                  </div>
                )}

                {activeTab === 'fit' && (
                  <div className="space-y-2">
                    <p className="font-semibold text-neutral-900">Engineered Oversized Drop:</p>
                    <p className="leading-relaxed">
                      Tailored with boxy drop shoulders and ergonomic arm articulation. Take your normal size for an editorial relaxed street fit, or size down for a conventional structured silhouette.
                    </p>
                  </div>
                )}

                {activeTab === 'shipping' && (
                  <div className="space-y-2">
                    <p className="font-semibold text-neutral-900">Bengaluru Studio Dispatch:</p>
                    <p className="leading-relaxed">
                      Orders placed before 2 PM IST are dispatched same-day via Blue Dart Air or Delhivery Surface. Metro delivery window: 48-72 hours.
                    </p>
                  </div>
                )}

                {activeTab === 'care' && (
                  <div className="space-y-2">
                    <p className="font-semibold text-neutral-900">Maintenance & Longevity:</p>
                    <p className="leading-relaxed">
                      Cold machine wash inside out at 30°C. Do not tumble dry. Use neutral detergent to maintain waterproof laminate membrane integrity.
                    </p>
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>

        {/* RELATED PRODUCTS ("PAIR WITH THIS DROP") */}
        <div className="mt-16 pt-12 border-t border-[#E7E7EB]">
          <div className="flex items-center justify-between mb-8">
            <div>
              <span className="text-[11px] font-mono uppercase text-[#FF8A00] font-bold">
                RECOMMENDED MATCHES
              </span>
              <h3 className="font-syne font-extrabold text-2xl text-neutral-900">
                PAIR WITH THIS DROP
              </h3>
            </div>
            <button
              onClick={() => setCurrentView('shop')}
              className="text-xs font-syne font-bold uppercase text-[#6C3CE9] hover:underline cursor-pointer"
            >
              VIEW ALL ARCHIVES
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedProducts.map((rel) => (
              <div
                key={rel.id}
                onClick={() => navigateToProduct(rel.slug)}
                className="bg-white rounded-2xl overflow-hidden border border-[#E7E7EB] hover:border-black cursor-pointer group transition-all"
              >
                <div className="aspect-square bg-neutral-100 overflow-hidden relative">
                  <img
                    src={rel.image}
                    alt={rel.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  {rel.badge && (
                    <span className="absolute top-2 left-2 text-[9px] font-mono px-2 py-0.5 bg-black text-white rounded">
                      {rel.badge}
                    </span>
                  )}
                </div>
                <div className="p-3.5">
                  <p className="text-[10px] font-mono text-neutral-400 uppercase">{rel.category}</p>
                  <h4 className="font-syne font-bold text-sm text-neutral-900 group-hover:text-[#6C3CE9] truncate">
                    {rel.name}
                  </h4>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="font-syne font-bold text-sm text-neutral-900">
                      ₹{rel.price.toLocaleString('en-IN')}
                    </span>
                    <span className="text-[10px] font-mono text-emerald-600 font-bold">
                      {rel.discountPercent}% OFF
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Sizing Modal */}
      {isSizeGuideOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white max-w-lg w-full rounded-2xl p-6 shadow-2xl border border-neutral-200">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-syne font-bold text-lg text-neutral-900 flex items-center gap-2">
                <Ruler className="w-5 h-5 text-[#6C3CE9]" /> ARCHIVE SIZING MATRIX (INCHES)
              </h3>
              <button onClick={() => setIsSizeGuideOpen(false)} className="text-neutral-400 hover:text-black">
                ✕
              </button>
            </div>
            <div className="overflow-x-auto text-xs">
              <table className="w-full text-left font-mono">
                <thead className="bg-[#F6F6F8] border-b border-[#E7E7EB]">
                  <tr>
                    <th className="p-2.5">SIZE</th>
                    <th className="p-2.5">CHEST</th>
                    <th className="p-2.5">LENGTH</th>
                    <th className="p-2.5">SHOULDER</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7E7EB]">
                  <tr>
                    <td className="p-2.5 font-bold">S</td>
                    <td className="p-2.5">42"</td>
                    <td className="p-2.5">27.5"</td>
                    <td className="p-2.5">21"</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-bold">M</td>
                    <td className="p-2.5">44"</td>
                    <td className="p-2.5">28.5"</td>
                    <td className="p-2.5">22"</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-bold">L (Default)</td>
                    <td className="p-2.5">46"</td>
                    <td className="p-2.5">29.5"</td>
                    <td className="p-2.5">23"</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-bold">XL</td>
                    <td className="p-2.5">48"</td>
                    <td className="p-2.5">30.5"</td>
                    <td className="p-2.5">24"</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-bold">XXL</td>
                    <td className="p-2.5">50"</td>
                    <td className="p-2.5">31.5"</td>
                    <td className="p-2.5">25"</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-neutral-500 mt-4 leading-relaxed">
              *All pieces follow structured drop-shoulder patterns. Measurements are in inches with a standard +/- 0.5" studio tolerance.
            </p>
            <div className="mt-5 text-right">
              <button
                onClick={() => setIsSizeGuideOpen(false)}
                className="px-4 py-2 bg-black text-white text-xs font-syne font-bold uppercase rounded-lg"
              >
                GOT IT
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

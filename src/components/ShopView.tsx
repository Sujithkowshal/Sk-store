import React, { useState, useMemo } from 'react';
import { useShop } from '../context/ShopContext';
import { 
  Search, 
  SlidersHorizontal, 
  X, 
  RotateCcw, 
  Heart, 
  ShoppingBag, 
  ArrowUpDown,
  Check,
  ChevronDown,
  Sparkles
} from 'lucide-react';

export const ShopView: React.FC = () => {
  const {
    products,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    setSearchQuery,
    navigateToProduct,
    toggleWishlist,
    isInWishlist,
    addToCart,
    setCurrentView,
  } = useShop();

  // Local Filter & Sort States
  const [sortBy, setSortBy] = useState<'featured' | 'price-low' | 'price-high' | 'rating' | 'discount'>('featured');
  const [priceRange, setPriceRange] = useState<'all' | 'under-1000' | '1000-2500' | 'above-2500'>('all');
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState<boolean>(false);

  // Extract all unique tags
  const allTags = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => p.tags.forEach((t) => set.add(t)));
    return Array.from(set);
  }, [products]);

  // Compute filtered & sorted products
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      // Category filter
      if (selectedCategory !== 'all' && p.category !== selectedCategory) {
        return false;
      }

      // Search query filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesName = p.name.toLowerCase().includes(query);
        const matchesCategory = p.categoryLabel.toLowerCase().includes(query);
        const matchesDesc = p.description.toLowerCase().includes(query);
        const matchesSku = p.sku.toLowerCase().includes(query);
        const matchesTag = p.tags.some((t) => t.toLowerCase().includes(query));
        if (!matchesName && !matchesCategory && !matchesDesc && !matchesSku && !matchesTag) {
          return false;
        }
      }

      // Price range filter
      if (priceRange === 'under-1000' && p.price >= 1000) return false;
      if (priceRange === '1000-2500' && (p.price < 1000 || p.price > 2500)) return false;
      if (priceRange === 'above-2500' && p.price <= 2500) return false;

      // Tag filter
      if (selectedTag !== 'all' && !p.tags.includes(selectedTag)) {
        return false;
      }

      // In-stock filter
      if (inStockOnly && p.stock <= 0) return false;

      return true;
    }).sort((a, b) => {
      if (sortBy === 'price-low') return a.price - b.price;
      if (sortBy === 'price-high') return b.price - a.price;
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'discount') return b.discountPercent - a.discountPercent;
      return 0; // featured / default order
    });
  }, [products, selectedCategory, searchQuery, priceRange, selectedTag, inStockOnly, sortBy]);

  const resetAllFilters = () => {
    setSelectedCategory('all');
    setSearchQuery('');
    setPriceRange('all');
    setSelectedTag('all');
    setInStockOnly(false);
    setSortBy('featured');
  };

  const hasActiveFilters =
    selectedCategory !== 'all' ||
    searchQuery.trim() !== '' ||
    priceRange !== 'all' ||
    selectedTag !== 'all' ||
    inStockOnly;

  return (
    <div className="min-h-screen bg-[#F6F6F8] pb-24">
      {/* Editorial Header Bar */}
      <div className="bg-[#111111] text-white py-10 border-b border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-[11px] font-mono tracking-widest text-[#FF8A00] mb-2 uppercase">
                <span className="w-2 h-2 rounded-full bg-[#FF8A00]"></span>
                <span>ARCHIVE DROPS // FULL INVENTORY</span>
              </div>
              <h1 className="font-syne font-extrabold text-3xl sm:text-4xl lg:text-5xl tracking-tight text-white">
                ALL PRODUCTS
              </h1>
              <p className="text-xs sm:text-sm text-neutral-400 mt-2 max-w-xl leading-relaxed">
                Explore our full line of functional street silhouettes, Japanese 3-layer waterproof fabrics, 316L stainless steel watches, and solid 925 sterling pieces.
              </p>
            </div>

            {/* Quick stats pill */}
            <div className="bg-white/10 backdrop-blur-md px-4 py-2 rounded-xl border border-white/15 flex items-center gap-4 text-xs font-mono self-start md:self-auto">
              <div>
                <span className="text-neutral-400 block text-[10px]">INVENTORY</span>
                <span className="text-white font-bold">{filteredProducts.length} of {products.length} Drops</span>
              </div>
              <div className="border-l border-white/20 pl-4">
                <span className="text-neutral-400 block text-[10px]">CURRENCY</span>
                <span className="text-white font-bold">INR (₹)</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        
        {/* Controls Bar: Category Pills + Search Bar + Sort Dropdown */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E7E7EB] shadow-sm mb-8 space-y-4">
          
          {/* Top Row: Category tabs */}
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar w-full sm:w-auto">
              {[
                { id: 'all', label: 'All Drops' },
                { id: 'clothing', label: 'Outerwear & Clothing' },
                { id: 'watches', label: '316L Watches' },
                { id: 'jewelry', label: '925 Jewelry' },
                { id: 'accessories', label: 'Accessories' },
              ].map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`text-xs font-syne font-bold px-4 py-2 rounded-full uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer ${
                    selectedCategory === cat.id
                      ? 'bg-black text-white shadow-sm'
                      : 'bg-[#F6F6F8] text-neutral-700 hover:bg-neutral-200'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Mobile Filter toggle button */}
            <button
              onClick={() => setIsMobileFilterOpen(!isMobileFilterOpen)}
              className="lg:hidden flex items-center gap-2 px-3 py-2 bg-[#F6F6F8] text-neutral-800 text-xs font-bold rounded-xl border border-[#E7E7EB]"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filters {hasActiveFilters && '•'}</span>
            </button>
          </div>

          {/* Bottom Row: Search Box, Price filter & Sort Selector */}
          <div className="pt-3 border-t border-[#E7E7EB] grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            {/* Search Input */}
            <div className="sm:col-span-6 relative">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter by name, material, specs, or SKU..."
                className="w-full bg-[#F6F6F8] border border-[#E7E7EB] rounded-xl pl-10 pr-9 py-2 text-xs sm:text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-black transition-colors"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Price Filter Selector */}
            <div className="sm:col-span-3">
              <select
                value={priceRange}
                onChange={(e) => setPriceRange(e.target.value as any)}
                aria-label="Filter products by price range"
                className="w-full bg-[#F6F6F8] border border-[#E7E7EB] rounded-xl px-3 py-2 text-xs font-medium text-neutral-800 focus:outline-none focus:border-black cursor-pointer"
              >
                <option value="all">Price: All Tiers</option>
                <option value="under-1000">Under ₹1,000</option>
                <option value="1000-2500">₹1,000 — ₹2,500</option>
                <option value="above-2500">Above ₹2,500</option>
              </select>
            </div>

            {/* Sort Selector */}
            <div className="sm:col-span-3">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                aria-label="Sort products by criteria"
                className="w-full bg-[#F6F6F8] border border-[#E7E7EB] rounded-xl px-3 py-2 text-xs font-medium text-neutral-800 focus:outline-none focus:border-black cursor-pointer"
              >
                <option value="featured">Sort: Featured Archive</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="rating">Top Customer Rated</option>
                <option value="discount">Biggest Discount (%)</option>
              </select>
            </div>
          </div>

          {/* Active Filter Chips Bar */}
          {hasActiveFilters && (
            <div className="pt-2 flex items-center justify-between flex-wrap gap-2 text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-[11px] text-neutral-400 uppercase">ACTIVE FILTERS:</span>
                
                {selectedCategory !== 'all' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-neutral-100 border border-[#E7E7EB] rounded-full text-neutral-800 text-[11px] font-medium">
                    Category: {selectedCategory}
                    <button onClick={() => setSelectedCategory('all')} className="hover:text-black">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}

                {searchQuery && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-neutral-100 border border-[#E7E7EB] rounded-full text-neutral-800 text-[11px] font-medium">
                    Search: "{searchQuery}"
                    <button onClick={() => setSearchQuery('')} className="hover:text-black">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}

                {priceRange !== 'all' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-neutral-100 border border-[#E7E7EB] rounded-full text-neutral-800 text-[11px] font-medium">
                    Price: {priceRange}
                    <button onClick={() => setPriceRange('all')} className="hover:text-black">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}

                {selectedTag !== 'all' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-neutral-100 border border-[#E7E7EB] rounded-full text-neutral-800 text-[11px] font-medium">
                    Tag: {selectedTag}
                    <button onClick={() => setSelectedTag('all')} className="hover:text-black">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
              </div>

              <button
                onClick={resetAllFilters}
                className="text-[11px] font-mono text-[#6C3CE9] hover:underline flex items-center gap-1 cursor-pointer font-bold"
              >
                <RotateCcw className="w-3 h-3" /> RESET ALL FILTERS
              </button>
            </div>
          )}
        </div>

        {/* Popular Tag Filters */}
        <div className="mb-6 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <span className="text-[11px] font-mono text-neutral-400 uppercase shrink-0">DROP TAGS:</span>
          <button
            onClick={() => setSelectedTag('all')}
            className={`text-xs px-3 py-1 rounded-full border transition-colors shrink-0 cursor-pointer ${
              selectedTag === 'all'
                ? 'bg-neutral-900 text-white border-neutral-900'
                : 'bg-white text-neutral-600 border-[#E7E7EB] hover:border-black'
            }`}
          >
            All Tags
          </button>
          {allTags.slice(0, 8).map((tag) => (
            <button
              key={tag}
              onClick={() => setSelectedTag(tag === selectedTag ? 'all' : tag)}
              className={`text-xs px-3 py-1 rounded-full border transition-colors shrink-0 cursor-pointer ${
                selectedTag === tag
                  ? 'bg-[#6C3CE9] text-white border-[#6C3CE9]'
                  : 'bg-white text-neutral-600 border-[#E7E7EB] hover:border-black'
              }`}
            >
              #{tag}
            </button>
          ))}
        </div>

        {/* Product Grid or Empty State */}
        {filteredProducts.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-[#E7E7EB] max-w-xl mx-auto my-12 shadow-sm">
            <div className="w-14 h-14 bg-neutral-100 text-neutral-400 rounded-full flex items-center justify-center mx-auto mb-4">
              <Search className="w-7 h-7" />
            </div>
            <h3 className="font-syne font-extrabold text-xl text-neutral-900 mb-2">
              NO DROPS MATCH YOUR FILTERS
            </h3>
            <p className="text-xs text-neutral-500 mb-6 leading-relaxed">
              We couldn't find any products matching your specific combination of category, search keywords, or price thresholds.
            </p>
            <button
              onClick={resetAllFilters}
              className="px-6 py-3 bg-black hover:bg-[#6C3CE9] text-white text-xs font-syne font-bold uppercase tracking-wider rounded-full transition-colors cursor-pointer inline-flex items-center gap-2"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>CLEAR ALL FILTERS</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className="group bg-white rounded-2xl overflow-hidden border border-[#E7E7EB] hover:border-black shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col"
              >
                {/* Product Thumbnail Container */}
                <div
                  onClick={() => navigateToProduct(product.slug)}
                  className="relative aspect-square overflow-hidden bg-neutral-100 cursor-pointer"
                >
                  <img
                    src={product.image}
                    alt={product.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />

                  {/* Badges */}
                  <div className="absolute top-3 left-3 flex flex-col gap-1 items-start">
                    {product.badge && (
                      <span className={`text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded shadow-sm ${
                        product.badgeType === 'orange'
                          ? 'bg-[#FF8A00] text-black'
                          : product.badgeType === 'primary'
                          ? 'bg-[#6C3CE9] text-white'
                          : 'bg-black text-white'
                      }`}>
                        {product.badge}
                      </span>
                    )}
                    {product.isLowStock && (
                      <span className="text-[9px] font-mono bg-rose-600 text-white px-1.5 py-0.5 rounded font-bold uppercase shadow-sm">
                        LOW STOCK
                      </span>
                    )}
                  </div>

                  {/* Wishlist button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleWishlist(product.id);
                    }}
                    className="absolute top-3 right-3 p-2 rounded-full bg-white/90 backdrop-blur-sm text-neutral-700 hover:text-[#6C3CE9] hover:bg-white shadow-sm transition-colors cursor-pointer"
                    title="Toggle Wishlist"
                  >
                    <Heart className={`w-4 h-4 ${isInWishlist(product.id) ? 'text-[#6C3CE9] fill-[#6C3CE9]' : ''}`} />
                  </button>

                  {/* Quick Add overlay button */}
                  <div className="absolute inset-x-3 bottom-3 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        addToCart(product);
                      }}
                      className="w-full py-2.5 bg-black hover:bg-[#6C3CE9] text-white text-xs font-syne font-bold uppercase rounded-xl tracking-wider backdrop-blur-md transition-colors flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>ADD TO BAG</span>
                    </button>
                  </div>
                </div>

                {/* Meta block */}
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-mono text-neutral-500 mb-1">
                      <span className="uppercase">{product.department}</span>
                      <span className="font-semibold text-neutral-700">★ {product.rating}</span>
                    </div>

                    <h3
                      onClick={() => navigateToProduct(product.slug)}
                      className="font-syne font-bold text-sm sm:text-base text-neutral-900 group-hover:text-[#6C3CE9] cursor-pointer line-clamp-1 transition-colors"
                    >
                      {product.name}
                    </h3>

                    <p className="text-xs text-neutral-500 line-clamp-1 mt-1">
                      {product.description}
                    </p>

                    {/* Available Sizes preview */}
                    <div className="mt-2.5 flex items-center gap-1 overflow-x-auto no-scrollbar">
                      {product.availableSizes.map((s) => (
                        <span key={s} className="text-[10px] font-mono px-1.5 py-0.5 bg-neutral-100 text-neutral-600 rounded">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Pricing footer */}
                  <div className="mt-4 pt-3 border-t border-[#E7E7EB] flex items-center justify-between">
                    <div>
                      <div className="font-syne font-black text-base text-neutral-900">
                        ₹{product.price.toLocaleString('en-IN')}
                      </div>
                      {product.originalPrice > product.price && (
                        <div className="text-[11px] text-neutral-400 line-through">
                          ₹{product.originalPrice.toLocaleString('en-IN')}
                        </div>
                      )}
                    </div>

                    {product.discountPercent > 0 && (
                      <span className="text-[10px] font-mono font-bold text-[#16834A] bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        {product.discountPercent}% OFF
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

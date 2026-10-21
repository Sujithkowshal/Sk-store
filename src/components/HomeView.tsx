import React from 'react';
import { useShop } from '../context/ShopContext';
import { 
  ArrowRight, 
  Sparkles, 
  Heart, 
  ShoppingBag, 
  ShieldCheck, 
  Zap,
  TrendingUp,
  Layers,
  ChevronRight
} from 'lucide-react';

export const HomeView: React.FC = () => {
  const {
    products,
    isProductsLoading,
    setCurrentView,
    navigateToProduct,
    setSelectedCategory,
    toggleWishlist,
    isInWishlist,
    addToCart,
    setIsMemberModalOpen,
  } = useShop();

  const heroProduct = products.find((p) => p.slug === 'oversized-matrix-shell-jacket') || products[0];
  const featuredProducts = products.slice(0, 8);
  const bestsellers = products.filter((p) => p.rating >= 4.8).slice(0, 4);

  if (!heroProduct) {
    return (
      <main className="min-h-[60vh] bg-[#F6F6F8] flex items-center justify-center px-6 text-center">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-neutral-500">SK STORE ARCHIVE</p>
          <h1 className="mt-3 font-syne font-extrabold text-3xl text-neutral-900">
            {isProductsLoading ? 'Loading the archive…' : 'No active drops yet'}
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            {isProductsLoading ? 'Checking the live catalog.' : 'Products published in the live catalog will appear here.'}
          </p>
        </div>
      </main>
    );
  }

  const categoryTemplates = [
    {
      id: 'clothing',
      title: 'OUTERWEAR & APPAREL',
      subtitle: '420 GSM Tri-Laminate & Dense Cotton',
      image: heroProduct.image,
    },
    {
      id: 'watches',
      title: '316L SURGICAL STEEL WATCHES',
      subtitle: 'Brushed Monolithic Stainless Steel & Miyota Quartz',
      image: products.find((p) => p.category === 'watches')?.image || heroProduct.image,
    },
    {
      id: 'jewelry',
      title: 'SOLID 925 STERLING JEWELRY',
      subtitle: 'Diamond-Cut Curb Chains & Signet Rings',
      image: products.find((p) => p.category === 'jewelry')?.image || heroProduct.image,
    },
    {
      id: 'accessories',
      title: 'TACTICAL ACCESSORIES',
      subtitle: 'Ballistic Cordura Totes & Hardware Wallets',
      image: products.find((p) => p.category === 'accessories')?.image || heroProduct.image,
    },
  ];
  const categories = categoryTemplates
    .map((category) => {
      const categoryProducts = products.filter((product) => product.category === category.id);
      return {
        ...category,
        image: categoryProducts[0]?.image || heroProduct.image,
        count: `${categoryProducts.length} ${category.id === 'watches' ? 'Timepieces' : category.id === 'jewelry' ? 'Pieces' : 'Drops'}`,
        productCount: categoryProducts.length,
      };
    })
    .filter((category) => category.productCount > 0);

  return (
    <div className="min-h-screen bg-[#F6F6F8] pb-16">
      {/* 1. EDITORIAL HERO SECTION - Replicating Stitch Screen 1 */}
      <section className="relative bg-[#111111] text-white overflow-hidden border-b border-neutral-800">
        {/* Subtle grid background */}
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 lg:py-24 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            
            {/* Left Column: Editorial Headline & Specifications */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-[11px] font-mono tracking-widest text-[#FF8A00]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>WINTER ARCHIVE 05 // LIMITED 100 PIECES</span>
              </div>

              <h1 className="font-syne font-extrabold text-4xl sm:text-6xl lg:text-7xl tracking-tighter leading-[0.95] text-white">
                STREETWEAR <br />
                <span className="text-neutral-400">ARCHITECTURAL</span> <br />
                PRECISION.
              </h1>

              <p className="text-sm sm:text-base text-neutral-300 max-w-xl font-normal leading-relaxed">
                Designed for high-tempo urban living. Engineered with Japanese tri-laminate waterproof fabrics, 316L monolithic surgical steel, and solid 925 sterling hallmarks.
              </p>

              {/* Technical badge specs */}
              <div className="grid grid-cols-3 gap-3 pt-2 max-w-lg border-t border-white/10">
                <div>
                  <span className="block text-[10px] font-mono text-neutral-400 uppercase">FABRIC TECH</span>
                  <span className="font-syne font-bold text-xs sm:text-sm text-neutral-200">420 GSM Tri-Lam</span>
                </div>
                <div>
                  <span className="block text-[10px] font-mono text-neutral-400 uppercase">WATERPROOFING</span>
                  <span className="font-syne font-bold text-xs sm:text-sm text-neutral-200">20,000mm Head</span>
                </div>
                <div>
                  <span className="block text-[10px] font-mono text-neutral-400 uppercase">SEALED SEAMS</span>
                  <span className="font-syne font-bold text-xs sm:text-sm text-emerald-400">100% Thermal Tap</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-4">
                <button
                  onClick={() => navigateToProduct(heroProduct.slug)}
                  className="px-6 py-3.5 bg-white text-black hover:bg-[#6C3CE9] hover:text-white font-syne font-bold text-xs sm:text-sm tracking-wider uppercase rounded-full transition-all duration-200 flex items-center gap-2 cursor-pointer shadow-lg group"
                >
                  <span>EXPLORE HERO PIECE</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </button>

                <button
                  onClick={() => {
                    setSelectedCategory('all');
                    setCurrentView('shop');
                  }}
                  className="px-6 py-3.5 bg-transparent text-white border border-white/30 hover:border-white hover:bg-white/10 font-syne font-bold text-xs sm:text-sm tracking-wider uppercase rounded-full transition-all duration-200 cursor-pointer"
                >
                  BROWSE ALL {products.length} DROPS
                </button>
              </div>

              {/* Free Shipping pill */}
              <div className="pt-2 flex items-center gap-2 text-xs text-neutral-400">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Pan-India express delivery • Free on orders over ₹1,999</span>
              </div>
            </div>

            {/* Right Column: Hero Showcase Card */}
            <div className="lg:col-span-5">
              <div className="relative group">
                {/* Glow backdrop */}
                <div className="absolute -inset-1 bg-gradient-to-r from-[#6C3CE9]/40 to-[#FF8A00]/30 rounded-3xl blur-xl opacity-70 group-hover:opacity-100 transition-opacity"></div>
                
                <div className="relative bg-neutral-900 border border-neutral-700/80 rounded-2xl overflow-hidden shadow-2xl">
                  {/* Hero Image */}
                  <div className="relative aspect-[4/5] overflow-hidden bg-neutral-950">
                    <img
                      src={heroProduct.image}
                      alt={heroProduct.name}
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700"
                    />

                    {/* Editorial Badge */}
                    <div className="absolute top-4 left-4 bg-black/80 backdrop-blur-md text-white text-[10px] font-mono uppercase px-3 py-1.5 rounded-full border border-white/20 tracking-wider">
                      FLAGSHIP PIECE // 01
                    </div>

                    <button
                      onClick={() => toggleWishlist(heroProduct.id)}
                      className="absolute top-4 right-4 p-2.5 rounded-full bg-black/70 backdrop-blur-md text-white hover:text-[#6C3CE9] border border-white/20 transition-colors cursor-pointer"
                      title="Wishlist"
                    >
                      <Heart className={`w-4 h-4 ${isInWishlist(heroProduct.id) ? 'text-[#6C3CE9] fill-[#6C3CE9]' : ''}`} />
                    </button>

                    <div className="absolute bottom-4 left-4 right-4 bg-black/85 backdrop-blur-md p-4 rounded-xl border border-white/15">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-[10px] font-mono text-[#FF8A00] uppercase tracking-wider">
                            {heroProduct.discountPercent}% DISCOUNT // {heroProduct.categoryLabel.split('//')[0].trim()}
                          </p>
                          <h3 className="font-syne font-bold text-base text-white truncate">
                            {heroProduct.name}
                          </h3>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-syne font-black text-white">
                            ₹{heroProduct.price.toLocaleString('en-IN')}
                          </p>
                          <p className="text-xs text-neutral-400 line-through">
                            ₹{heroProduct.originalPrice.toLocaleString('en-IN')}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between">
                        <span className="text-[11px] text-neutral-400 font-mono">
                          STATUS: {heroProduct.stock} PIECES LEFT
                        </span>
                        <button
                          onClick={() => addToCart(heroProduct)}
                          className="px-3.5 py-1.5 bg-[#6C3CE9] hover:bg-[#582bc7] text-white text-xs font-syne font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" /> QUICK ADD
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* Ticker bar */}
        <div className="bg-black/90 py-3 border-t border-neutral-800 text-neutral-400 text-xs font-mono tracking-widest uppercase overflow-hidden whitespace-nowrap">
          <div className="flex gap-10 items-center animate-none justify-around">
            <span className="flex items-center gap-2"><Zap className="w-3.5 h-3.5 text-[#FF8A00]" />SURGICAL 316L STEEL</span>
            <span className="flex items-center gap-2"><Layers className="w-3.5 h-3.5 text-[#6C3CE9]" />420 GSM WATERPROOF NYLON</span>
            <span className="flex items-center gap-2"><ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />HALLMARKED 925 STERLING</span>
            <span className="flex items-center gap-2"><TrendingUp className="w-3.5 h-3.5 text-[#FF8A00]" />BENGALURU STUDIO DESIGN</span>
          </div>
        </div>
      </section>

      {/* 2. CATEGORY ARCHIVE SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-widest text-neutral-500 mb-1 flex items-center gap-1.5">
              <span>EXPLORE BY DISCIPLINE</span>
            </div>
            <h2 className="font-syne font-extrabold text-2xl sm:text-3xl text-neutral-900 tracking-tight">
              ARCHIVE DEPARTMENTS
            </h2>
          </div>
          <button
            onClick={() => {
              setSelectedCategory('all');
              setCurrentView('shop');
            }}
            className="text-xs font-syne font-bold uppercase tracking-wider text-neutral-900 hover:text-[#6C3CE9] flex items-center gap-1.5 group cursor-pointer"
          >
            <span>VIEW COMPLETE CATALOG</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {categories.map((cat) => (
            <div
              key={cat.id}
              onClick={() => {
                setSelectedCategory(cat.id);
                setCurrentView('shop');
              }}
              className="group relative bg-white rounded-2xl overflow-hidden border border-[#E7E7EB] hover:border-black shadow-sm hover:shadow-md cursor-pointer transition-all duration-300"
            >
              <div className="aspect-[4/5] overflow-hidden bg-neutral-100 relative">
                <img
                  src={cat.image}
                  alt={cat.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
                
                <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-md text-white text-[10px] font-mono px-2.5 py-1 rounded-full border border-white/20">
                  {cat.count}
                </div>

                <div className="absolute bottom-4 left-4 right-4 text-white">
                  <h3 className="font-syne font-bold text-base leading-tight mb-1 group-hover:text-[#FF8A00] transition-colors">
                    {cat.title}
                  </h3>
                  <p className="text-[11px] text-neutral-300 line-clamp-1 font-normal">
                    {cat.subtitle}
                  </p>
                  <div className="mt-2.5 flex items-center gap-1 text-[11px] font-mono text-white/80 group-hover:text-white">
                    <span>EXPLORE DROP</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. FEATURED PRODUCTS GRID - Stitch Screen 1 Core Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4 border-b border-[#E7E7EB] pb-4">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-widest text-[#6C3CE9] font-bold mb-1">
              CURATED SELECTION
            </div>
            <h2 className="font-syne font-extrabold text-2xl sm:text-3xl text-neutral-900 tracking-tight">
              FEATURED ARCHIVE DROPS
            </h2>
          </div>
          
          {/* Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {['all', 'clothing', 'watches', 'jewelry', 'accessories'].map((categoryKey) => (
              <button
                key={categoryKey}
                onClick={() => {
                  setSelectedCategory(categoryKey);
                  setCurrentView('shop');
                }}
                className="text-xs uppercase font-syne font-bold px-3 py-1.5 rounded-full border border-[#E7E7EB] bg-white hover:bg-black hover:text-white transition-colors cursor-pointer shrink-0"
              >
                {categoryKey === 'all' ? 'All Pieces' : categoryKey}
              </button>
            ))}
          </div>
        </div>

        {/* Product Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featuredProducts.map((product) => (
            <div
              key={product.id}
              className="group bg-white rounded-2xl overflow-hidden border border-[#E7E7EB] hover:border-black shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col"
            >
              {/* Product Thumbnail */}
              <div 
                onClick={() => navigateToProduct(product.slug)}
                className="relative aspect-square overflow-hidden bg-neutral-100 cursor-pointer"
              >
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />

                {/* Badge */}
                {product.badge && (
                  <div className={`absolute top-3 left-3 text-[10px] font-mono uppercase font-bold px-2.5 py-1 rounded-md tracking-wider shadow-sm ${
                    product.badgeType === 'orange'
                      ? 'bg-[#FF8A00] text-black'
                      : product.badgeType === 'primary'
                      ? 'bg-[#6C3CE9] text-white'
                      : 'bg-black text-white'
                  }`}>
                    {product.badge}
                  </div>
                )}

                {/* Wishlist toggle */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleWishlist(product.id);
                  }}
                  className="absolute top-3 right-3 p-2 rounded-full bg-white/90 backdrop-blur-sm text-neutral-700 hover:text-[#6C3CE9] hover:bg-white shadow-sm transition-colors cursor-pointer"
                  title="Add to Wishlist"
                  aria-label="Wishlist"
                >
                  <Heart className={`w-4 h-4 ${isInWishlist(product.id) ? 'text-[#6C3CE9] fill-[#6C3CE9]' : ''}`} />
                </button>

                {/* Quick Add Overlay on Hover */}
                <div className="absolute inset-x-3 bottom-3 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      addToCart(product);
                    }}
                    className="w-full py-2 bg-black/90 hover:bg-[#6C3CE9] text-white text-xs font-syne font-bold uppercase rounded-xl tracking-wider backdrop-blur-md transition-colors flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>QUICK ADD TO BAG</span>
                  </button>
                </div>
              </div>

              {/* Product Meta */}
              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-neutral-500 mb-1">
                    <span>{product.categoryLabel.split('//')[0].trim()}</span>
                    <span>★ {product.rating}</span>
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
                </div>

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

        <div className="mt-10 text-center">
          <button
            onClick={() => {
              setSelectedCategory('all');
              setCurrentView('shop');
            }}
            className="px-8 py-3.5 bg-black hover:bg-[#6C3CE9] text-white text-xs sm:text-sm font-syne font-bold uppercase tracking-wider rounded-full transition-colors cursor-pointer shadow-md inline-flex items-center gap-2"
          >
            <span>DISCOVER ALL {products.length} ARCHIVE PIECES</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* 4. EDITORIAL CRAFT STORY BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="bg-[#18181b] rounded-3xl overflow-hidden text-white border border-neutral-800">
          <div className="grid grid-cols-1 lg:grid-cols-2">
            <div className="p-8 sm:p-12 lg:p-16 flex flex-col justify-center space-y-5">
              <span className="text-[11px] font-mono uppercase tracking-widest text-[#FF8A00]">
                MATERIAL DISCIPLINE // BENGALURU STUDIO
              </span>

              <h2 className="font-syne font-extrabold text-3xl sm:text-4xl text-white tracking-tight leading-tight">
                ZERO COMPROMISE. <br />
                PRECISION CRAFTED.
              </h2>

              <p className="text-sm text-neutral-300 leading-relaxed font-normal">
                SK Store exists at the intersection of technical garment engineering and democratic Indian pricing. We bypass traditional distribution markups to deliver surgical 316L steel, hallmarked sterling jewelry, and military-spec fabrics directly from master ateliers.
              </p>

              <div className="pt-2 grid grid-cols-2 gap-4 border-t border-neutral-800">
                <div>
                  <h4 className="font-syne font-bold text-sm text-white">420 GSM Tri-Laminate</h4>
                  <p className="text-xs text-neutral-400 mt-0.5">Breathable waterproof matrix</p>
                </div>
                <div>
                  <h4 className="font-syne font-bold text-sm text-white">316L Surgical Steel</h4>
                  <p className="text-xs text-neutral-400 mt-0.5">Hypoallergenic monolithic casing</p>
                </div>
              </div>

              <div className="pt-4">
                <button
                  onClick={() => setIsMemberModalOpen(true)}
                  className="px-6 py-3 bg-[#6C3CE9] hover:bg-[#572bbd] text-white text-xs font-syne font-bold uppercase tracking-wider rounded-full transition-colors cursor-pointer inline-flex items-center gap-2"
                >
                  <span>JOIN THE ARCHIVE CLUB</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="relative min-h-[320px] lg:min-h-full bg-neutral-900">
              <img
                src={heroProduct.additionalImages[0]?.url || heroProduct.image}
                alt="Craft & Material"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-[#18181b] via-transparent to-transparent"></div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. BESTSELLERS SPOTLIGHT */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex items-center justify-between mb-8">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-widest text-neutral-500 mb-1">
              HIGH-DEMAND SILHOUETTES
            </div>
            <h2 className="font-syne font-extrabold text-2xl sm:text-3xl text-neutral-900 tracking-tight">
              METRO BESTSELLERS
            </h2>
          </div>
          <button
            onClick={() => {
              setSelectedCategory('all');
              setCurrentView('shop');
            }}
            className="text-xs font-syne font-bold uppercase text-[#6C3CE9] hover:underline cursor-pointer"
          >
            VIEW ALL
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {bestsellers.map((item) => (
            <div
              key={item.id}
              onClick={() => navigateToProduct(item.slug)}
              className="bg-white rounded-2xl p-3 border border-[#E7E7EB] hover:border-black cursor-pointer group transition-all"
            >
              <div className="aspect-[3/4] rounded-xl overflow-hidden bg-neutral-100 relative mb-3">
                <img
                  src={item.image}
                  alt={item.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute bottom-2 left-2 bg-black/80 backdrop-blur-sm text-white text-[10px] font-mono px-2 py-0.5 rounded">
                  ★ {item.rating} ({item.reviewsCount})
                </div>
              </div>
              <p className="text-[10px] font-mono text-neutral-400 uppercase">{item.department}</p>
              <h4 className="font-syne font-bold text-sm text-neutral-900 truncate group-hover:text-[#6C3CE9] transition-colors">
                {item.name}
              </h4>
              <div className="mt-2 flex items-center justify-between">
                <span className="font-syne font-bold text-sm text-neutral-900">
                  ₹{item.price.toLocaleString('en-IN')}
                </span>
                <span className="text-[10px] font-mono text-emerald-600 font-bold">
                  {item.discountPercent}% OFF
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

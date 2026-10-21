import React, { useState, useEffect, useRef } from 'react';
import { useShop } from '../context/ShopContext';
import { Search, X, ArrowUpRight, Sparkles } from 'lucide-react';

export const SearchModal: React.FC = () => {
  const {
    products,
    isSearchModalOpen,
    setIsSearchModalOpen,
    navigateToProduct,
    searchQuery,
    setSearchQuery,
    setCurrentView,
    setSelectedCategory,
  } = useShop();

  const [inputVal, setInputVal] = useState(searchQuery);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isSearchModalOpen) {
      setInputVal(searchQuery);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    }
  }, [isSearchModalOpen, searchQuery]);

  // Keyboard shortcut cmd+k / ctrl+k
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchModalOpen(true);
      } else if (e.key === 'Escape' && isSearchModalOpen) {
        setIsSearchModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSearchModalOpen, setIsSearchModalOpen]);

  if (!isSearchModalOpen) return null;

  const query = inputVal.trim().toLowerCase();
  const filteredProducts = query
    ? products.filter(
        (p) =>
          p.name.toLowerCase().includes(query) ||
          p.category.toLowerCase().includes(query) ||
          p.categoryLabel.toLowerCase().includes(query) ||
          p.description.toLowerCase().includes(query) ||
          p.sku.toLowerCase().includes(query) ||
          p.tags.some((t) => t.toLowerCase().includes(query))
      )
    : products.slice(0, 6);

  const handleSelectProduct = (slug: string) => {
    navigateToProduct(slug);
    setIsSearchModalOpen(false);
  };

  const handleSelectTag = (tag: string) => {
    setInputVal(tag);
    setSearchQuery(tag);
  };

  const handleViewAllResults = () => {
    setSearchQuery(inputVal);
    setSelectedCategory('all');
    setCurrentView('shop');
    setIsSearchModalOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-start justify-center pt-14 sm:pt-20 px-4 pb-6 animate-in fade-in duration-150">
      <div 
        className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-neutral-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="p-4 sm:p-5 border-b border-[#E7E7EB] flex items-center gap-3">
          <Search className="w-5 h-5 text-neutral-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={inputVal}
            onChange={(e) => {
              setInputVal(e.target.value);
              setSearchQuery(e.target.value);
            }}
            placeholder="Search products, materials (e.g. 316L, Ripstop), categories..."
            className="w-full text-base sm:text-lg font-medium text-neutral-900 placeholder:text-neutral-400 focus:outline-none bg-transparent"
          />
          {inputVal && (
            <button
              onClick={() => {
                setInputVal('');
                setSearchQuery('');
                inputRef.current?.focus();
              }}
              className="p-1 text-neutral-400 hover:text-neutral-700"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={() => setIsSearchModalOpen(false)}
            className="text-xs uppercase font-mono tracking-wider text-neutral-500 hover:text-neutral-900 bg-neutral-100 hover:bg-neutral-200 px-2.5 py-1.5 rounded-md"
          >
            ESC
          </button>
        </div>

        {/* Popular searches suggestions */}
        <div className="px-5 py-3 bg-[#F6F6F8] border-b border-[#E7E7EB] flex items-center gap-2 overflow-x-auto no-scrollbar">
          <span className="text-[11px] font-mono text-neutral-500 uppercase shrink-0">TRENDING:</span>
          {['Matrix Shell', '316L Steel', '925 Chain', 'Hoodie', 'Tote', 'Techwear'].map((tag) => (
            <button
              key={tag}
              onClick={() => handleSelectTag(tag)}
              className="text-xs px-2.5 py-1 bg-white hover:bg-neutral-900 hover:text-white border border-[#E7E7EB] rounded-full text-neutral-700 shrink-0 transition-colors"
            >
              {tag}
            </button>
          ))}
        </div>

        {/* Results List */}
        <div className="max-h-[60vh] overflow-y-auto p-4 sm:p-5 divide-y divide-[#E7E7EB]/60">
          <div className="text-[11px] font-mono uppercase text-neutral-400 tracking-wider pb-3 flex justify-between items-center">
            <span>{query ? `MATCHING RESULTS (${filteredProducts.length})` : 'FEATURED ARCHIVE ITEMS'}</span>
            {query && (
              <button 
                onClick={handleViewAllResults}
                className="text-[#6C3CE9] hover:underline font-bold flex items-center gap-1 cursor-pointer"
              >
                VIEW IN SHOP <ArrowUpRight className="w-3 h-3" />
              </button>
            )}
          </div>

          {filteredProducts.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-neutral-600 font-medium mb-1">No products found for "{inputVal}"</p>
              <p className="text-xs text-neutral-400 mb-4">Try searching for jacket, chain, steel watch, or hoodie</p>
              <button
                onClick={() => {
                  setInputVal('');
                  setSearchQuery('');
                  setSelectedCategory('all');
                  setCurrentView('shop');
                  setIsSearchModalOpen(false);
                }}
                className="text-xs uppercase font-syne font-bold px-4 py-2 bg-black text-white rounded-full hover:bg-[#6C3CE9] transition-colors"
              >
                BROWSE FULL ARCHIVE
              </button>
            </div>
          ) : (
            <div className="space-y-2 pt-2">
              {filteredProducts.map((p) => (
                <div
                  key={p.id}
                  onClick={() => handleSelectProduct(p.slug)}
                  className="group flex items-center gap-4 p-2.5 rounded-xl hover:bg-[#F6F6F8] cursor-pointer transition-colors"
                >
                  <img
                    src={p.image}
                    alt={p.name}
                    className="w-14 h-14 sm:w-16 sm:h-16 object-cover rounded-lg bg-neutral-100 shrink-0 border border-[#E7E7EB] group-hover:scale-105 transition-transform"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono uppercase text-neutral-500">
                        {p.category}
                      </span>
                      {p.badge && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-bold uppercase">
                          {p.badge}
                        </span>
                      )}
                    </div>
                    <h4 className="font-syne font-bold text-sm text-neutral-900 group-hover:text-[#6C3CE9] truncate transition-colors">
                      {p.name}
                    </h4>
                    <p className="text-xs text-neutral-500 truncate mt-0.5">
                      {p.description}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-syne font-bold text-sm text-neutral-900">
                      ₹{p.price.toLocaleString('en-IN')}
                    </div>
                    {p.originalPrice > p.price && (
                      <div className="text-[11px] text-neutral-400 line-through">
                        ₹{p.originalPrice.toLocaleString('en-IN')}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="px-5 py-3 bg-[#F6F6F8] border-t border-[#E7E7EB] flex items-center justify-between text-xs text-neutral-500">
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#FF8A00]" />
            Exclusive monochrome streetwear drops
          </span>
          <button 
            onClick={handleViewAllResults}
            className="font-semibold text-black hover:text-[#6C3CE9] flex items-center gap-1 cursor-pointer"
          >
            Explore All 18 Drops <ArrowUpRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
};

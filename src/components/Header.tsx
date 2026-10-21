import React, { useState } from 'react';
import { useShop } from '../context/ShopContext';
import { 
  ShoppingBag, 
  Heart, 
  Search, 
  User, 
  Menu, 
  X, 
  ArrowRight,
  ShieldCheck,
  Sparkles
} from 'lucide-react';

export const Header: React.FC = () => {
  const {
    currentView,
    setCurrentView,
    cartCount,
    wishlist,
    setSelectedCategory,
    setIsMemberModalOpen,
    setIsSearchModalOpen,
    searchQuery,
    setSearchQuery,
  } = useShop();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleCategoryNav = (cat: string) => {
    setSelectedCategory(cat);
    setCurrentView('shop');
    setMobileMenuOpen(false);
  };

  return (
    <>
      {/* Top Announcement Bar - Inspired by Stitch Screen 1 */}
      <div className="bg-[#111111] text-neutral-300 text-[11px] sm:text-xs py-2 px-4 border-b border-neutral-800 tracking-wider">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-[#FF8A00] animate-pulse"></span>
            <span className="font-medium text-white">WINTER ARCHIVE 05 ACTIVE</span>
            <span className="hidden sm:inline text-neutral-500">//</span>
            <span className="hidden sm:inline text-neutral-400">USE VOUCHER CODE <strong className="text-[#FF8A00] tracking-wider">SKFIRST10</strong> FOR 10% OFF</span>
          </div>

          <div className="flex items-center gap-5 text-[11px]">
            <span className="hidden md:inline-flex items-center gap-1.5 text-neutral-400">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              FREE EXPRESS DISPATCH OVER ₹1,999
            </span>
            <button 
              onClick={() => setIsMemberModalOpen(true)}
              className="text-neutral-300 hover:text-white underline underline-offset-2 transition-colors cursor-pointer"
            >
              ARCHIVE CLUB ACCESS
            </button>
          </div>
        </div>
      </div>

      {/* Main Sticky Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E7E7EB] transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-18 sm:h-20 gap-4">
            
            {/* Mobile Menu Button & Brand Logo */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 -ml-2 text-neutral-800 hover:text-black lg:hidden focus:outline-none"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>

              {/* Logo - Bold Editorial Aesthetic from Stitch */}
              <button
                onClick={() => {
                  setSelectedCategory('all');
                  setCurrentView('home');
                }}
                className="flex items-center gap-2.5 text-left group cursor-pointer focus:outline-none"
              >
                <div className="w-9 h-9 sm:w-10 sm:h-10 bg-black text-white flex items-center justify-center font-black tracking-tighter text-lg font-syne group-hover:bg-[#6C3CE9] transition-colors rounded-sm shadow-sm">
                  SK
                </div>
                <div className="flex flex-col">
                  <span className="font-syne font-extrabold text-xl sm:text-2xl tracking-tighter leading-none text-black">
                    SK STORE
                  </span>
                  <span className="text-[9px] font-mono tracking-widest text-neutral-500 uppercase -mt-0.5">
                    ARCHIVE EDITION
                  </span>
                </div>
              </button>
            </div>

            {/* Desktop Navigation Links */}
            <nav className="hidden lg:flex items-center space-x-7">
              <button
                onClick={() => setCurrentView('home')}
                className={`text-xs uppercase tracking-wider font-semibold transition-colors py-1 cursor-pointer relative ${
                  currentView === 'home' ? 'text-black' : 'text-neutral-600 hover:text-black'
                }`}
              >
                EDITORIAL HOME
                {currentView === 'home' && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#6C3CE9]"></span>
                )}
              </button>

              <button
                onClick={() => handleCategoryNav('all')}
                className={`text-xs uppercase tracking-wider font-semibold transition-colors py-1 cursor-pointer relative ${
                  currentView === 'shop' ? 'text-black' : 'text-neutral-600 hover:text-black'
                }`}
              >
                ALL DROPS
                {currentView === 'shop' && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#6C3CE9]"></span>
                )}
              </button>

              <button
                onClick={() => handleCategoryNav('clothing')}
                className="text-xs uppercase tracking-wider font-semibold text-neutral-600 hover:text-black transition-colors py-1 cursor-pointer"
              >
                OUTERWEAR & CLOTHING
              </button>

              <button
                onClick={() => handleCategoryNav('watches')}
                className="text-xs uppercase tracking-wider font-semibold text-neutral-600 hover:text-black transition-colors py-1 cursor-pointer"
              >
                316L WATCHES
              </button>

              <button
                onClick={() => handleCategoryNav('jewelry')}
                className="text-xs uppercase tracking-wider font-semibold text-neutral-600 hover:text-black transition-colors py-1 cursor-pointer"
              >
                925 JEWELRY
              </button>

              <button
                onClick={() => handleCategoryNav('accessories')}
                className="text-xs uppercase tracking-wider font-semibold text-neutral-600 hover:text-black transition-colors py-1 cursor-pointer"
              >
                ACCESSORIES
              </button>
            </nav>

            {/* Actions: Search, Wishlist, Member, Cart */}
            <div className="flex items-center gap-1.5 sm:gap-3">
              {/* Desktop quick search bar */}
              <div 
                onClick={() => setIsSearchModalOpen(true)}
                className="hidden md:flex items-center bg-[#F6F6F8] hover:bg-neutral-200/70 border border-[#E7E7EB] rounded-full px-3.5 py-1.5 text-xs text-neutral-500 cursor-pointer transition-all w-44 lg:w-56"
              >
                <Search className="w-3.5 h-3.5 mr-2 text-neutral-400" />
                <span className="truncate">{searchQuery ? searchQuery : 'Search drops, fabrics, SKU...'}</span>
                <span className="ml-auto text-[10px] bg-white border border-[#E7E7EB] text-neutral-400 px-1.5 py-0.5 rounded font-mono">⌘K</span>
              </div>

              {/* Mobile Search icon button */}
              <button
                onClick={() => setIsSearchModalOpen(true)}
                className="p-2 text-neutral-700 hover:text-black md:hidden hover:bg-neutral-100 rounded-full transition-colors"
                aria-label="Search"
              >
                <Search className="w-5 h-5" />
              </button>

              {/* Wishlist Button */}
              <button
                onClick={() => {
                  setSelectedCategory('all');
                  setCurrentView('shop');
                }}
                className="relative p-2 text-neutral-700 hover:text-black hover:bg-neutral-100 rounded-full transition-colors cursor-pointer group"
                title="Wishlist"
                aria-label="Wishlist"
              >
                <Heart className={`w-5 h-5 transition-transform group-hover:scale-110 ${wishlist.length > 0 ? 'text-[#6C3CE9] fill-[#6C3CE9]' : ''}`} />
                {wishlist.length > 0 && (
                  <span className="absolute top-1 right-1 bg-[#6C3CE9] text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center ring-2 ring-white">
                    {wishlist.length}
                  </span>
                )}
              </button>

              {/* Member / Account portal trigger */}
              <button
                onClick={() => setIsMemberModalOpen(true)}
                className="p-2 text-neutral-700 hover:text-black hover:bg-neutral-100 rounded-full transition-colors cursor-pointer"
                title="SK Archive Member"
                aria-label="SK Archive Member"
              >
                <User className="w-5 h-5" />
              </button>

              {/* Cart Drawer Trigger */}
              <button
                onClick={() => setCurrentView('cart')}
                className="flex items-center gap-2 bg-black hover:bg-[#6C3CE9] text-white px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-full text-xs font-semibold tracking-wide transition-all duration-200 cursor-pointer shadow-sm group"
                aria-label="Shopping Bag"
              >
                <div className="relative">
                  <ShoppingBag className="w-4 h-4 transition-transform group-hover:scale-110" />
                  {cartCount > 0 && (
                    <span className="absolute -top-1.5 -right-2 bg-[#FF8A00] text-black font-extrabold text-[9px] w-4 h-4 rounded-full flex items-center justify-center">
                      {cartCount}
                    </span>
                  )}
                </div>
                <span className="hidden sm:inline font-syne font-bold uppercase tracking-wider text-[11px]">
                  BAG {cartCount > 0 && `(${cartCount})`}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Slide-down navigation */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-b border-[#E7E7EB] px-6 py-6 animate-in slide-in-from-top-2 duration-200 shadow-xl">
            <div className="flex flex-col space-y-4">
              <div className="pb-3 border-b border-[#E7E7EB]">
                <p className="text-[10px] font-mono tracking-widest text-neutral-400 uppercase mb-2">
                  EXPLORE ARCHIVE
                </p>
                <button
                  onClick={() => {
                    setCurrentView('home');
                    setMobileMenuOpen(false);
                  }}
                  className="flex items-center justify-between w-full text-left font-syne font-bold text-base py-1.5 text-black hover:text-[#6C3CE9]"
                >
                  <span>EDITORIAL HOMEPAGE</span>
                  <ArrowRight className="w-4 h-4 text-neutral-400" />
                </button>
                <button
                  onClick={() => handleCategoryNav('all')}
                  className="flex items-center justify-between w-full text-left font-syne font-bold text-base py-1.5 text-black hover:text-[#6C3CE9]"
                >
                  <span>SHOP ALL DROPS</span>
                  <ArrowRight className="w-4 h-4 text-neutral-400" />
                </button>
              </div>

              <div className="pb-3 border-b border-[#E7E7EB] space-y-2">
                <p className="text-[10px] font-mono tracking-widest text-neutral-400 uppercase">
                  DEPARTMENTS
                </p>
                <button
                  onClick={() => handleCategoryNav('clothing')}
                  className="block w-full text-left text-sm font-medium text-neutral-700 hover:text-black py-1"
                >
                  Outerwear & Tailored Clothing
                </button>
                <button
                  onClick={() => handleCategoryNav('watches')}
                  className="block w-full text-left text-sm font-medium text-neutral-700 hover:text-black py-1"
                >
                  316L Surgical Steel Watches
                </button>
                <button
                  onClick={() => handleCategoryNav('jewelry')}
                  className="block w-full text-left text-sm font-medium text-neutral-700 hover:text-black py-1"
                >
                  Solid 925 Sterling Jewelry
                </button>
                <button
                  onClick={() => handleCategoryNav('accessories')}
                  className="block w-full text-left text-sm font-medium text-neutral-700 hover:text-black py-1"
                >
                  Bags & Hardware Accessories
                </button>
              </div>

              <div className="pt-2 flex items-center justify-between">
                <button
                  onClick={() => {
                    setIsMemberModalOpen(true);
                    setMobileMenuOpen(false);
                  }}
                  className="flex items-center gap-2 text-xs font-semibold text-black hover:text-[#6C3CE9]"
                >
                  <Sparkles className="w-4 h-4 text-[#FF8A00]" />
                  <span>JOIN SK ARCHIVE CLUB</span>
                </button>
                <span className="text-[11px] text-neutral-500 font-mono">BENGALURU // IN</span>
              </div>
            </div>
          </div>
        )}
      </header>
    </>
  );
};

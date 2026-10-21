import React from 'react';
import { useShop } from '../context/ShopContext';
import { 
  ShieldCheck, 
  RotateCcw, 
  Truck, 
  CreditCard, 
  ArrowRight,
  Instagram,
  Twitter
} from 'lucide-react';

export const Footer: React.FC = () => {
  const { setCurrentView, setSelectedCategory, setIsMemberModalOpen, addToast } = useShop();

  const handleCategoryNav = (cat: string) => {
    setSelectedCategory(cat);
    setCurrentView('shop');
  };

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    addToast('success', 'Subscribed to Archive Telegram & Email alerts!');
  };

  return (
    <footer className="bg-[#111111] text-white border-t border-neutral-800 pt-16 pb-12 transition-colors">
      {/* 4 Pillars of Trust Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 mb-12 border-b border-neutral-800">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-lg bg-white/5 border border-white/10 text-white shrink-0">
              <Truck className="w-5 h-5 text-[#FF8A00]" />
            </div>
            <div>
              <h4 className="font-syne font-bold text-xs uppercase tracking-wider text-white">
                EXPRESS INDIA DISPATCH
              </h4>
              <p className="text-[11px] text-neutral-400 mt-1 leading-snug">
                Fast air courier via Blue Dart & Delhivery. Free on orders above ₹1,999.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-lg bg-white/5 border border-white/10 text-white shrink-0">
              <RotateCcw className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h4 className="font-syne font-bold text-xs uppercase tracking-wider text-white">
                7-DAY EASY EXCHANGE
              </h4>
              <p className="text-[11px] text-neutral-400 mt-1 leading-snug">
                Hassle-free doorstep pickup for sizing adjustments across all pin codes.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-lg bg-white/5 border border-white/10 text-white shrink-0">
              <ShieldCheck className="w-5 h-5 text-[#6C3CE9]" />
            </div>
            <div>
              <h4 className="font-syne font-bold text-xs uppercase tracking-wider text-white">
                MATERIAL ASSURANCE
              </h4>
              <p className="text-[11px] text-neutral-400 mt-1 leading-snug">
                Hallmarked 925 sterling silver, surgical 316L steel, and 420 GSM nylon.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-lg bg-white/5 border border-white/10 text-white shrink-0">
              <CreditCard className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <h4 className="font-syne font-bold text-xs uppercase tracking-wider text-white">
                SECURE PAYMENTS
              </h4>
              <p className="text-[11px] text-neutral-400 mt-1 leading-snug">
                End-to-end encrypted UPI, RuPay, cards & verified NetBanking.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-10">
          
          {/* Brand info */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 bg-white text-black flex items-center justify-center font-black tracking-tighter text-sm font-syne rounded-sm">
                SK
              </div>
              <span className="font-syne font-extrabold text-xl tracking-tight text-white">
                SK STORE
              </span>
            </div>
            <p className="text-xs text-neutral-400 max-w-sm leading-relaxed">
              Affordable, multi-category Indian streetwear editorial and technical lifestyle brand. Engineered with precision tailoring, surgical steel hardware, and authentic materials in Bengaluru.
            </p>
            <div className="pt-2 flex items-center gap-3">
              <a 
                href="#instagram" 
                onClick={(e) => { e.preventDefault(); addToast('info', 'Opening @skstore.in Instagram archive'); }}
                className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-neutral-300 hover:text-white hover:bg-white/10 transition-colors"
                aria-label="Instagram"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a 
                href="#twitter" 
                onClick={(e) => { e.preventDefault(); addToast('info', 'Opening @skstore_official Twitter channel'); }}
                className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-neutral-300 hover:text-white hover:bg-white/10 transition-colors"
                aria-label="Twitter"
              >
                <Twitter className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Categories */}
          <div>
            <h5 className="font-syne font-bold text-xs uppercase tracking-widest text-neutral-300 mb-4">
              COLLECTIONS
            </h5>
            <ul className="space-y-2.5 text-xs text-neutral-400">
              <li>
                <button onClick={() => handleCategoryNav('clothing')} className="hover:text-white transition-colors cursor-pointer">
                  Outerwear & Techwear
                </button>
              </li>
              <li>
                <button onClick={() => handleCategoryNav('watches')} className="hover:text-white transition-colors cursor-pointer">
                  316L Surgical Steel Watches
                </button>
              </li>
              <li>
                <button onClick={() => handleCategoryNav('jewelry')} className="hover:text-white transition-colors cursor-pointer">
                  Solid 925 Silver Chains & Rings
                </button>
              </li>
              <li>
                <button onClick={() => handleCategoryNav('accessories')} className="hover:text-white transition-colors cursor-pointer">
                  Bags, Caps & Everyday Carry
                </button>
              </li>
              <li>
                <button onClick={() => handleCategoryNav('all')} className="hover:text-[#FF8A00] transition-colors cursor-pointer font-medium">
                  Winter Archive 05 (Full Drop)
                </button>
              </li>
            </ul>
          </div>

          {/* Customer Care */}
          <div>
            <h5 className="font-syne font-bold text-xs uppercase tracking-widest text-neutral-300 mb-4">
              HELP & ARCHIVE
            </h5>
            <ul className="space-y-2.5 text-xs text-neutral-400">
              <li>
                <button onClick={() => setIsMemberModalOpen(true)} className="hover:text-white transition-colors cursor-pointer">
                  Member Portal & Perks
                </button>
              </li>
              <li>
                <button onClick={() => setCurrentView('cart')} className="hover:text-white transition-colors cursor-pointer">
                  Shopping Bag & Estimates
                </button>
              </li>
              <li>
                <span className="cursor-pointer hover:text-white" onClick={() => addToast('info', 'Track Shipments', 'Orders are tracked via Delhivery or Blue Dart AWB numbers.')}>
                  Order Tracking India
                </span>
              </li>
              <li>
                <span className="cursor-pointer hover:text-white" onClick={() => addToast('info', 'Size Chart', 'Check product page detailed millimeter and chest measurements.')}>
                  Size & Fit Guide
                </span>
              </li>
              <li>
                <span className="cursor-pointer hover:text-white" onClick={() => addToast('info', 'Customer Support', 'Contact care@skstore.in (Mon-Sat, 10 AM - 7 PM IST)')}>
                  Contact Bengaluru Studio
                </span>
              </li>
            </ul>
          </div>

          {/* Newsletter Box */}
          <div>
            <h5 className="font-syne font-bold text-xs uppercase tracking-widest text-neutral-300 mb-4">
              DISPATCH NEWSLETTER
            </h5>
            <p className="text-xs text-neutral-400 mb-3 leading-relaxed">
              Sign up for drop announcements and use code <strong className="text-[#FF8A00]">SKFIRST10</strong> for 10% off.
            </p>
            <form onSubmit={handleNewsletter} className="space-y-2">
              <div className="relative">
                <input
                  type="email"
                  required
                  placeholder="name@domain.com"
                  className="w-full text-xs bg-neutral-900 border border-neutral-700 rounded-lg py-2.5 pl-3 pr-10 text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#6C3CE9]"
                />
                <button
                  type="submit"
                  className="absolute right-1 top-1 bottom-1 px-2.5 bg-white text-black hover:bg-[#6C3CE9] hover:text-white rounded-md transition-colors flex items-center justify-center cursor-pointer"
                  aria-label="Subscribe"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-[10px] text-neutral-500 font-mono">
                No spam. Unsubscribe anytime.
              </p>
            </form>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 pt-8 border-t border-neutral-800/80 flex flex-col sm:flex-row items-center justify-between text-[11px] text-neutral-500 gap-4">
          <div className="flex items-center gap-4">
            <span>© 2026 SK STORE. ALL RIGHTS RESERVED.</span>
            <span className="hidden sm:inline">•</span>
            <span>BENGALURU, KARNATAKA, INDIA</span>
          </div>

          <div className="flex items-center gap-3 font-mono">
            <span>UPI</span>
            <span>RUPAY</span>
            <span>VISA</span>
            <span>MASTERCARD</span>
            <span>NETBANKING</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

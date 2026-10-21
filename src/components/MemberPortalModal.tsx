import React, { useState } from 'react';
import { useShop } from '../context/ShopContext';
import { 
  X, 
  Crown, 
  ShieldCheck, 
  Sparkles, 
  Heart, 
  ShoppingBag, 
  CheckCircle2, 
  Mail, 
  Copy, 
  ExternalLink,
  Lock,
  User as UserIcon,
  LogOut,
  Package,
  Layers
} from 'lucide-react';

export const MemberPortalModal: React.FC = () => {
  const {
    isMemberModalOpen,
    setIsMemberModalOpen,
    wishlist,
    cart,
    setCurrentView,
    addToast,
    lastOrder,
    orders,
    user,
    signIn,
    signUp,
    signOut,
    isAdmin,
  } = useShop();

  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  if (!isMemberModalOpen) return null;

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (!email.trim() || !email.includes('@')) {
      setAuthError('Please enter a valid email address.');
      return;
    }
    if (!password || password.length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }

    setAuthLoading(true);

    if (authMode === 'signin') {
      const { error } = await signIn(email, password);
      if (error) {
        setAuthError(error);
      } else {
        setAuthError(null);
      }
    } else {
      const { error, message } = await signUp(email, password, fullName);
      if (error) {
        setAuthError(error);
      } else {
        setAuthError(message || 'Account created!');
      }
    }

    setAuthLoading(false);
  };

  const copyVoucher = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    addToast('info', 'Code Copied', `${code} copied to clipboard`);
    setTimeout(() => setCopiedCode(null), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div 
        className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-neutral-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Dark Editorial Theme */}
        <div className="bg-[#111111] text-white p-6 relative">
          <button
            onClick={() => setIsMemberModalOpen(false)}
            className="absolute top-5 right-5 text-neutral-400 hover:text-white p-1 rounded-full hover:bg-neutral-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2 mb-2">
            <span className="w-2 h-2 rounded-full bg-[#FF8A00] animate-pulse"></span>
            <span className="text-[10px] font-mono tracking-widest text-neutral-400 uppercase">
              SK ARCHIVE MEMBERSHIP PORTAL
            </span>
          </div>

          <h3 className="font-syne font-extrabold text-2xl tracking-tight text-white flex items-center gap-2">
            ARCHIVE PASSPORT <Crown className="w-5 h-5 text-[#FF8A00]" />
          </h3>
          <p className="text-xs text-neutral-400 mt-1 leading-relaxed">
            Direct access to limited production runs, monochrome apparel, and architectural accessories engineered in Bengaluru.
          </p>

          <div className="mt-4 pt-4 border-t border-neutral-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-[#6C3CE9] text-white flex items-center justify-center font-bold text-xs">
                {user ? (user.email ? user.email.slice(0, 2).toUpperCase() : 'SK') : 'SK'}
              </div>
              <div>
                <p className="text-xs font-bold text-neutral-200">
                  {user ? (user.user_metadata?.full_name || user.email) : 'GUEST / VIP ARCHIVE'}
                </p>
                <p className="text-[10px] text-neutral-400 font-mono">
                  {user ? `UID: ${user.id.slice(0, 8)}...` : 'STATUS: UNRESTRICTED'}
                </p>
              </div>
            </div>
            {user ? (
              <button
                onClick={() => signOut()}
                className="text-[11px] font-mono px-2.5 py-1 bg-red-950/60 hover:bg-red-900/80 rounded-full text-red-300 border border-red-500/30 flex items-center gap-1 transition-colors cursor-pointer"
              >
                <LogOut className="w-3 h-3" /> SIGN OUT
              </button>
            ) : (
              <span className="text-[11px] font-mono px-2.5 py-1 bg-white/10 rounded-full text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> VERIFIED
              </span>
            )}
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
          {/* Quick stats */}
          <div className="grid grid-cols-2 gap-3">
            <div 
              onClick={() => {
                setIsMemberModalOpen(false);
                setCurrentView('cart');
              }}
              className="p-3.5 bg-[#F6F6F8] rounded-xl border border-[#E7E7EB] hover:border-black cursor-pointer transition-colors"
            >
              <div className="flex items-center justify-between text-neutral-500 mb-1">
                <span className="text-[11px] font-mono uppercase">Bag Items</span>
                <ShoppingBag className="w-4 h-4 text-neutral-700" />
              </div>
              <div className="text-xl font-syne font-bold text-neutral-900">
                {cart.reduce((t, i) => t + i.quantity, 0)} Items
              </div>
              <p className="text-[10px] text-[#6C3CE9] font-medium mt-0.5">Click to view bag</p>
            </div>

            <div 
              onClick={() => {
                setIsMemberModalOpen(false);
                setCurrentView('shop');
              }}
              className="p-3.5 bg-[#F6F6F8] rounded-xl border border-[#E7E7EB] hover:border-black cursor-pointer transition-colors"
            >
              <div className="flex items-center justify-between text-neutral-500 mb-1">
                <span className="text-[11px] font-mono uppercase">Wishlist</span>
                <Heart className="w-4 h-4 text-[#6C3CE9] fill-[#6C3CE9]" />
              </div>
              <div className="text-xl font-syne font-bold text-neutral-900">
                {wishlist.length} Saved
              </div>
              <p className="text-[10px] text-[#6C3CE9] font-medium mt-0.5">View saved drops</p>
            </div>
          </div>

          {/* User Auth Section or User Details */}
          {!user ? (
            <div className="p-4 bg-gradient-to-br from-neutral-900 to-black text-white rounded-xl">
              <div className="flex items-center justify-between mb-3 border-b border-neutral-800 pb-2">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#FF8A00]" />
                  <h4 className="font-syne font-bold text-xs uppercase tracking-wider text-white">
                    {authMode === 'signin' ? 'MEMBER SIGN IN' : 'CREATE ARCHIVE PASSPORT'}
                  </h4>
                </div>
                <div className="flex gap-1 text-[11px] font-mono">
                  <button
                    type="button"
                    onClick={() => { setAuthMode('signin'); setAuthError(null); }}
                    className={`px-2 py-0.5 rounded cursor-pointer transition-colors ${authMode === 'signin' ? 'bg-[#6C3CE9] text-white font-bold' : 'text-neutral-400 hover:text-white'}`}
                  >
                    SIGN IN
                  </button>
                  <button
                    type="button"
                    onClick={() => { setAuthMode('signup'); setAuthError(null); }}
                    className={`px-2 py-0.5 rounded cursor-pointer transition-colors ${authMode === 'signup' ? 'bg-[#6C3CE9] text-white font-bold' : 'text-neutral-400 hover:text-white'}`}
                  >
                    SIGN UP
                  </button>
                </div>
              </div>

              <form onSubmit={handleAuthSubmit} className="space-y-2.5">
                {authMode === 'signup' && (
                  <div>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Full Name (e.g. Sujith Kowshal)"
                      className="w-full text-xs bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#6C3CE9]"
                    />
                  </div>
                )}
                <div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email address..."
                    className="w-full text-xs bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#6C3CE9]"
                  />
                </div>
                <div>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password (min 6 characters)..."
                    className="w-full text-xs bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#6C3CE9]"
                  />
                </div>

                {authError && (
                  <p className="text-[11px] font-mono text-amber-400 bg-amber-950/40 p-2 rounded border border-amber-800/40">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-2 bg-[#6C3CE9] hover:bg-[#592ec4] disabled:opacity-50 text-white text-xs font-bold font-syne uppercase rounded-lg tracking-wider transition-colors cursor-pointer"
                >
                  {authLoading ? 'AUTHENTICATING...' : (authMode === 'signin' ? 'SECURE SIGN IN' : 'ACTIVATE PASSPORT')}
                </button>
              </form>
            </div>
          ) : (
            <div className="p-4 bg-neutral-900 text-white rounded-xl space-y-2 border border-neutral-800">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono text-[#FF8A00] uppercase tracking-wider">
                  ACTIVE PASSPORT SESSION
                </span>
                <span className="text-[10px] font-mono text-emerald-400">SUPABASE AUTH CONNECTED</span>
              </div>
              <p className="text-xs font-semibold text-neutral-100 flex items-center gap-1.5">
                <UserIcon className="w-3.5 h-3.5 text-[#6C3CE9]" /> {user.email}
              </p>
              <p className="text-[11px] text-neutral-400">
                All future orders placed on SK Store are secured and tied to your account.
              </p>
            </div>
          )}

          {/* Admin tools are shown only when the signed-in profile is marked as admin. */}
          {isAdmin && (
          <div className="p-3 bg-neutral-50 border border-neutral-200 rounded-xl flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-neutral-600" />
              <div>
                <p className="font-semibold text-neutral-900">Admin Management Portal</p>
                <p className="text-[10px] text-neutral-500">Manage orders, stock & AI catalog</p>
              </div>
            </div>
            <button
              onClick={() => {
                setIsMemberModalOpen(false);
                setCurrentView('admin');
              }}
              className="px-2.5 py-1 text-xs font-bold bg-neutral-900 hover:bg-black text-white rounded-lg transition-colors cursor-pointer"
            >
              OPEN ADMIN
            </button>
          </div>
          )}

          {/* Active Promo Codes for Members */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-mono uppercase text-neutral-500 font-bold">
                MEMBER VOUCHER VAULT
              </span>
              <span className="text-[10px] text-emerald-600 font-medium">READY TO APPLY</span>
            </div>

            <div className="space-y-2">
              <div className="p-3 bg-neutral-50 border border-dashed border-neutral-300 rounded-xl flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-xs text-neutral-900 tracking-wider bg-white px-2 py-0.5 border border-[#E7E7EB] rounded">
                      SKFIRST10
                    </span>
                    <span className="text-[11px] text-[#FF8A00] font-bold">10% OFF</span>
                  </div>
                  <p className="text-[11px] text-neutral-500 mt-1">
                    First-time archive order discount on entire cart
                  </p>
                </div>
                <button
                  onClick={() => copyVoucher('SKFIRST10')}
                  className="px-2.5 py-1.5 text-xs font-semibold bg-black text-white hover:bg-[#6C3CE9] rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                >
                  {copiedCode === 'SKFIRST10' ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> COPIED
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> COPY
                    </>
                  )}
                </button>
              </div>

              <div className="p-3 bg-neutral-50 border border-dashed border-neutral-300 rounded-xl flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-xs text-neutral-900 tracking-wider bg-white px-2 py-0.5 border border-[#E7E7EB] rounded">
                      STITCH20
                    </span>
                    <span className="text-[11px] text-[#6C3CE9] font-bold">20% VIP</span>
                  </div>
                  <p className="text-[11px] text-neutral-500 mt-1">
                    Stitch VIP editorial patron special rebate
                  </p>
                </div>
                <button
                  onClick={() => copyVoucher('STITCH20')}
                  className="px-2.5 py-1.5 text-xs font-semibold bg-black text-white hover:bg-[#6C3CE9] rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                >
                  {copiedCode === 'STITCH20' ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> COPIED
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> COPY
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Orders History */}
          {(orders.length > 0 || lastOrder) && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase text-neutral-500 font-bold flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5 text-neutral-700" /> ORDER ARCHIVE ({orders.length || 1})
                </span>
                <span className="text-[10px] text-neutral-400 font-mono">LIVE TRACKING</span>
              </div>

              {(orders.length > 0 ? orders : lastOrder ? [lastOrder] : []).map((ord) => (
                <div key={ord.orderId} className="p-3.5 bg-neutral-100 rounded-xl border border-neutral-200">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-mono text-neutral-600 font-bold">#{ord.orderId}</span>
                    <span className="font-bold text-neutral-900">₹{ord.total.toLocaleString('en-IN')}</span>
                  </div>
                  <p className="text-[11px] text-neutral-600 mt-1">
                    {ord.items.length} items • Placed on {ord.orderDate}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-[11px]">
                    <span className="text-emerald-700 font-medium">
                      Status: {ord.orderStatus || 'Confirmed'} ({ord.paymentMethod})
                    </span>
                    <button
                      onClick={() => {
                        setIsMemberModalOpen(false);
                        setCurrentView('checkout');
                      }}
                      className="text-[#6C3CE9] hover:underline font-bold flex items-center gap-1 cursor-pointer"
                    >
                      Receipt <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#F6F6F8] border-t border-[#E7E7EB] flex items-center justify-between text-xs text-neutral-500">
          <span className="flex items-center gap-1 font-mono text-[11px]">
            <Mail className="w-3.5 h-3.5" /> care@skstore.in
          </span>
          <button
            onClick={() => setIsMemberModalOpen(false)}
            className="text-xs font-bold text-neutral-800 hover:text-black uppercase tracking-wider cursor-pointer"
          >
            CLOSE
          </button>
        </div>
      </div>
    </div>
  );
};

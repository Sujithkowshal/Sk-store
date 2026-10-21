import React, { useState } from 'react';
import { useShop } from '../context/ShopContext';
import { 
  ShoppingBag, 
  Trash2, 
  Plus, 
  Minus, 
  ArrowRight, 
  ArrowLeft, 
  Tag, 
  ShieldCheck, 
  Truck, 
  RotateCcw,
  Sparkles,
  Check
} from 'lucide-react';

export const CartView: React.FC = () => {
  const {
    cart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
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
    setCurrentView,
    navigateToProduct,
  } = useShop();

  const [promoInput, setPromoInput] = useState('');
  const FREE_SHIPPING_THRESHOLD = 1999;
  const amountNeededForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - cartSubtotal);
  const freeShippingProgress = Math.min(100, (cartSubtotal / FREE_SHIPPING_THRESHOLD) * 100);

  const handleApplyVoucher = (e: React.FormEvent) => {
    e.preventDefault();
    if (applyPromoCode(promoInput)) {
      setPromoInput('');
    }
  };

  if (cart.length === 0) {
    return (
      <div className="min-h-screen bg-[#F6F6F8] py-16 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
        <div className="bg-white max-w-lg w-full rounded-3xl p-8 sm:p-12 text-center border border-[#E7E7EB] shadow-sm space-y-6">
          <div className="w-20 h-20 bg-neutral-100 text-neutral-400 rounded-full flex items-center justify-center mx-auto">
            <ShoppingBag className="w-10 h-10 stroke-[1.5]" />
          </div>

          <div className="space-y-2">
            <span className="text-[11px] font-mono uppercase tracking-widest text-neutral-400">
              BAG STATUS: EMPTY
            </span>
            <h2 className="font-syne font-extrabold text-2xl sm:text-3xl text-neutral-900 tracking-tight">
              YOUR ARCHIVE BAG IS EMPTY
            </h2>
            <p className="text-xs sm:text-sm text-neutral-500 leading-relaxed max-w-sm mx-auto">
              Explore our current Autumn/Winter drops featuring 420 GSM outerwear, 316L monolithic watches, and solid 925 sterling pieces.
            </p>
          </div>

          <div className="pt-2">
            <button
              onClick={() => setCurrentView('shop')}
              className="px-8 py-3.5 bg-black hover:bg-[#6C3CE9] text-white font-syne font-bold text-xs uppercase tracking-wider rounded-full transition-colors cursor-pointer shadow-md inline-flex items-center gap-2"
            >
              <span>EXPLORE ALL DROPS</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F6F8] pb-24">
      {/* Header bar */}
      <div className="bg-white border-b border-[#E7E7EB] py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-400">
              STEP 1 OF 2 // CART REVIEW
            </span>
            <h1 className="font-syne font-extrabold text-2xl sm:text-3xl text-neutral-900 tracking-tight">
              SHOPPING BAG ({cart.reduce((t, i) => t + i.quantity, 0)})
            </h1>
          </div>

          <button
            onClick={() => setCurrentView('shop')}
            className="flex items-center gap-1.5 text-xs font-syne font-bold uppercase tracking-wider text-neutral-700 hover:text-black cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">CONTINUE BROWSING</span>
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        
        {/* Free Shipping Meter Banner */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E7E7EB] shadow-sm mb-8">
          <div className="flex items-center justify-between text-xs font-mono mb-2">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#FF8A00]" />
              {amountNeededForFreeShipping > 0 ? (
                <span>
                  ADD <strong className="text-black">₹{amountNeededForFreeShipping.toLocaleString('en-IN')}</strong> MORE FOR <strong>FREE EXPRESS DISPATCH</strong>
                </span>
              ) : (
                <span className="text-emerald-700 font-bold flex items-center gap-1">
                  <Check className="w-4 h-4" /> UNLOCKED: FREE PAN-INDIA EXPRESS AIR DELIVERY
                </span>
              )}
            </div>
            <span className="text-neutral-500 font-bold">{Math.round(freeShippingProgress)}%</span>
          </div>

          {/* Progress bar */}
          <div className="w-full bg-neutral-100 rounded-full h-2 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                amountNeededForFreeShipping === 0 ? 'bg-emerald-500' : 'bg-[#FF8A00]'
              }`}
              style={{ width: `${freeShippingProgress}%` }}
            ></div>
          </div>
        </div>

        {/* 2-Column Layout: Cart Items & Sticky Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          
          {/* LEFT: Items List */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between pb-2 text-xs font-mono text-neutral-400 uppercase">
              <span>PRODUCT SPECIFICATION</span>
              <span>SUBTOTAL</span>
            </div>

            <div className="divide-y divide-[#E7E7EB] bg-white rounded-2xl border border-[#E7E7EB] overflow-hidden shadow-sm">
              {cart.map((item) => (
                <div key={item.cartItemId} className="p-4 sm:p-5 flex gap-4 sm:gap-6">
                  {/* Thumbnail */}
                  <div 
                    onClick={() => navigateToProduct(item.slug)}
                    className="w-20 h-24 sm:w-24 sm:h-28 bg-neutral-100 rounded-xl overflow-hidden shrink-0 border border-[#E7E7EB] cursor-pointer group"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  </div>

                  {/* Details */}
                  <div className="flex-1 flex flex-col justify-between min-w-0">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[10px] font-mono text-neutral-400 uppercase tracking-wider">
                            SKU: {item.sku}
                          </p>
                          <h3 
                            onClick={() => navigateToProduct(item.slug)}
                            className="font-syne font-bold text-sm sm:text-base text-neutral-900 hover:text-[#6C3CE9] cursor-pointer truncate"
                          >
                            {item.name}
                          </h3>
                        </div>

                        {/* Line subtotal */}
                        <div className="text-right">
                          <p className="font-syne font-black text-sm sm:text-base text-neutral-900">
                            ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                          </p>
                          {item.originalPrice > item.price && (
                            <p className="text-[11px] text-neutral-400 line-through">
                              ₹{(item.originalPrice * item.quantity).toLocaleString('en-IN')}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Selected Variants */}
                      <div className="mt-1.5 flex items-center gap-2 flex-wrap text-xs">
                        <span className="font-mono text-[11px] bg-neutral-100 px-2 py-0.5 rounded text-neutral-700">
                          Size: <strong>{item.selectedSize}</strong>
                        </span>
                        <span className="font-mono text-[11px] bg-neutral-100 px-2 py-0.5 rounded text-neutral-700">
                          Colour: <strong>{item.selectedColour}</strong>
                        </span>
                      </div>
                    </div>

                    {/* Quantity controls and remove */}
                    <div className="mt-4 pt-3 border-t border-neutral-100 flex items-center justify-between">
                      <div className="flex items-center border border-[#E7E7EB] rounded-lg overflow-hidden bg-neutral-50">
                        <button
                          onClick={() => updateCartQuantity(item.cartItemId, item.quantity - 1)}
                          className="px-2.5 py-1 text-neutral-600 hover:text-black cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-3 py-1 text-xs font-mono font-bold text-neutral-900 min-w-6 text-center">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateCartQuantity(item.cartItemId, item.quantity + 1)}
                          className="px-2.5 py-1 text-neutral-600 hover:text-black cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <button
                        onClick={() => removeFromCart(item.cartItemId)}
                        className="text-xs text-neutral-400 hover:text-rose-600 flex items-center gap-1 font-mono transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">REMOVE</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Clear Cart Trigger */}
            <div className="flex justify-between items-center pt-2">
              <button
                onClick={() => clearCart()}
                className="text-xs text-neutral-400 hover:text-neutral-700 underline font-mono cursor-pointer"
              >
                Clear Entire Bag
              </button>
              <button
                onClick={() => setCurrentView('shop')}
                className="text-xs font-syne font-bold text-[#6C3CE9] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span>Add More Drops</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* RIGHT: Order Summary Card (Sticky) */}
          <div className="lg:col-span-5 sticky top-28">
            <div className="bg-white rounded-3xl p-6 sm:p-7 border border-[#E7E7EB] shadow-sm space-y-6">
              
              <h2 className="font-syne font-extrabold text-xl text-neutral-900 tracking-tight pb-3 border-b border-[#E7E7EB]">
                ORDER SUMMARY
              </h2>

              {/* Promo Code Input Box */}
              <div>
                <label className="block text-xs font-mono uppercase text-neutral-500 mb-2">
                  ARCHIVE VOUCHER CODE
                </label>
                
                {promoCode ? (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <Tag className="w-4 h-4 text-emerald-600" />
                      <div>
                        <span className="font-mono font-bold text-emerald-900">{promoCode}</span>
                        <span className="text-[11px] text-emerald-700 ml-1.5 font-medium">Applied</span>
                      </div>
                    </div>
                    <button
                      onClick={removePromoCode}
                      className="text-emerald-800 hover:text-emerald-950 font-bold underline font-mono"
                    >
                      REMOVE
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyVoucher} className="space-y-1.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value)}
                        placeholder="e.g. SKFIRST10 or STITCH20"
                        className="w-full bg-[#F6F6F8] border border-[#E7E7EB] rounded-xl px-3.5 py-2 text-xs font-mono text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-black uppercase"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 bg-black hover:bg-[#6C3CE9] text-white text-xs font-syne font-bold uppercase rounded-xl tracking-wider transition-colors shrink-0 cursor-pointer"
                      >
                        APPLY
                      </button>
                    </div>
                    {promoError && (
                      <p className="text-[11px] text-rose-600 font-medium">{promoError}</p>
                    )}
                    <div className="flex gap-2 pt-1 text-[11px] text-neutral-400">
                      <span>Suggestions:</span>
                      <button 
                        type="button" 
                        onClick={() => applyPromoCode('SKFIRST10')}
                        className="text-[#6C3CE9] hover:underline font-mono"
                      >
                        SKFIRST10 (10%)
                      </button>
                      <span>•</span>
                      <button 
                        type="button" 
                        onClick={() => applyPromoCode('STITCH20')}
                        className="text-[#6C3CE9] hover:underline font-mono"
                      >
                        STITCH20 (20%)
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Price Breakdown Calculation */}
              <div className="space-y-3 pt-3 border-t border-[#E7E7EB] text-xs">
                <div className="flex justify-between text-neutral-600">
                  <span>Bag Subtotal</span>
                  <span className="font-mono text-neutral-900 font-semibold">
                    ₹{cartSubtotal.toLocaleString('en-IN')}
                  </span>
                </div>

                {cartSavings > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Retail Savings</span>
                    <span className="font-mono font-semibold">
                      -₹{cartSavings.toLocaleString('en-IN')}
                    </span>
                  </div>
                )}

                {discountAmount > 0 && (
                  <div className="flex justify-between text-[#6C3CE9]">
                    <span>Voucher Discount ({promoCode})</span>
                    <span className="font-mono font-semibold">
                      -₹{discountAmount.toLocaleString('en-IN')}
                    </span>
                  </div>
                )}

                <div className="flex justify-between text-neutral-600">
                  <span className="flex items-center gap-1">
                    Pan-India Delivery
                    {shippingFee === 0 && (
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded font-mono font-bold">
                        FREE
                      </span>
                    )}
                  </span>
                  <span className="font-mono text-neutral-900 font-semibold">
                    {shippingFee === 0 ? '₹0' : `₹${shippingFee.toLocaleString('en-IN')}`}
                  </span>
                </div>

                <div className="flex justify-between text-neutral-400 text-[11px]">
                  <span>Estimated GST & Local Taxes</span>
                  <span className="font-mono">Included</span>
                </div>

                {/* Final Total */}
                <div className="pt-3 border-t border-[#E7E7EB] flex justify-between items-baseline">
                  <div>
                    <span className="font-syne font-extrabold text-base text-neutral-900">
                      ORDER TOTAL
                    </span>
                    <span className="block text-[10px] text-neutral-400 font-mono">
                      FINAL CHARGE IN INR
                    </span>
                  </div>
                  <span className="font-syne font-black text-2xl text-neutral-900">
                    ₹{cartTotal.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {/* Proceed to Checkout Button */}
              <button
                onClick={() => setCurrentView('checkout')}
                className="w-full py-4 bg-black hover:bg-[#6C3CE9] text-white rounded-2xl font-syne font-bold text-xs sm:text-sm uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-2 shadow-lg cursor-pointer group"
              >
                <span>PROCEED TO CHECKOUT</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </button>

              {/* Trust Assurance */}
              <div className="pt-2 text-center space-y-2 border-t border-neutral-100">
                <div className="flex items-center justify-center gap-2 text-neutral-500 text-[11px]">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>256-Bit SSL Encrypted Checkout</span>
                </div>
                <p className="text-[10px] text-neutral-400 font-mono">
                  Guaranteed safe checkout via UPI, RuPay, Cards & NetBanking
                </p>
              </div>

            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

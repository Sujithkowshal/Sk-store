import React, { useState } from 'react';
import { useShop } from '../context/ShopContext';
import { 
  Lock, 
  ShieldCheck, 
  Truck, 
  CheckCircle2, 
  ArrowLeft, 
  Banknote, 
  Clock,
  Sparkles,
  Printer
} from 'lucide-react';
import {
  verifyRazorpayPayment,
  loadRazorpayScript,
} from '../lib/razorpay';
import { serverApi } from '../lib/serverApi';

const INDIAN_STATES = [
  'Karnataka',
  'Maharashtra',
  'Delhi NCR',
  'Tamil Nadu',
  'Telangana',
  'Gujarat',
  'West Bengal',
  'Kerala',
  'Uttar Pradesh',
  'Rajasthan',
  'Punjab',
  'Haryana',
  'Madhya Pradesh',
  'Bihar',
  'Goa',
  'Assam',
];

export const CheckoutView: React.FC = () => {
  const {
    cart,
    cartSubtotal,
    discountAmount,
    promoCode,
    shippingFee,
    cartTotal,
    clearCart,
    setCurrentView,
    lastOrder,
    addOrder,
    activeDeliverySpeed,
    setActiveDeliverySpeed,
    addToast,
  } = useShop();

  // Form State
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: 'Karnataka',
    pincode: '',
  });

  const [paymentMethod, setPaymentMethod] = useState<'razorpay' | 'cod'>('razorpay');
  const [paymentDetails, setPaymentDetails] = useState<{ paymentId?: string; orderId?: string } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[name];
        return copy;
      });
    }
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!formData.fullName.trim()) errs.fullName = 'Full name is required';
    if (!formData.email.trim() || !formData.email.includes('@')) errs.email = 'Valid email is required';
    if (!formData.phone.trim() || formData.phone.length < 10) errs.phone = '10-digit mobile number required';
    if (!formData.addressLine1.trim()) errs.addressLine1 = 'Delivery address is required';
    if (!formData.city.trim()) errs.city = 'City is required';
    if (!formData.pincode.trim() || formData.pincode.length < 6) errs.pincode = '6-digit PIN code required';

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    if (cart.length === 0 && !orderSuccess) {
      addToast('warning', 'Shopping Bag Empty', 'Please add items before checking out.');
      setCurrentView('shop');
      return;
    }

    setIsSubmitting(true);

    const checkoutPayload = {
      items: cart.map((item) => ({
        slug: item.slug,
        quantity: item.quantity,
        selectedSize: item.selectedSize,
        selectedColour: item.selectedColour,
      })),
      customer: formData,
      promoCode,
      deliverySpeed: activeDeliverySpeed,
    };

    // Cash on Delivery
    if (paymentMethod === 'cod') {
      try {
        const { order: confirmedOrder } = await serverApi<{ recordId: string; order: NonNullable<typeof lastOrder> }>(
          '/api/checkout/create',
          { method: 'POST', body: JSON.stringify({ ...checkoutPayload, paymentMethod: 'cod' }) }
        );

        await addOrder(confirmedOrder);
        setIsSubmitting(false);
        setOrderSuccess(true);
        clearCart();
        addToast('success', 'Order Confirmed', `Order #${confirmedOrder.orderId} placed via COD.`);
      } catch (err: any) {
        setIsSubmitting(false);
        addToast('warning', 'Order Failed', err?.message || 'Could not place order');
      }
      return;
    }

    // Razorpay Standard Web Checkout Flow
    try {
      const isScriptLoaded = await loadRazorpayScript();
      if (!isScriptLoaded || typeof window === 'undefined' || !window.Razorpay) {
        setIsSubmitting(false);
        addToast('warning', 'Gateway Unavailable', 'Unable to load Razorpay checkout SDK. Check network.');
        return;
      }

      const razorpayKey = import.meta.env.VITE_RAZORPAY_KEY_ID;
      if (!razorpayKey) {
        setIsSubmitting(false);
        addToast('warning', 'Payment Not Configured', 'Add your Razorpay Key ID to the Vite environment before accepting payments.');
        return;
      }

      // STEP 1: Backend - Create Order (amount in paise, minimum 100 paise)
      const checkout = await serverApi<{
        recordId: string;
        order: NonNullable<typeof lastOrder>;
        razorpayOrder: { order_id: string; amount: number; currency: string };
      }>('/api/checkout/create', {
        method: 'POST',
        body: JSON.stringify({ ...checkoutPayload, paymentMethod: 'razorpay' }),
      });

      // STEP 2: Frontend - Open Razorpay Modal with order_id
      const options: RazorpayOptions = {
        key: razorpayKey,
        amount: checkout.razorpayOrder.amount,
        currency: checkout.razorpayOrder.currency || 'INR',
        name: 'SK Store',
        description: `Order #${checkout.order.orderId} • ${cart.length} item(s)`,
        image: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=200&auto=format&fit=crop&q=80',
        order_id: checkout.razorpayOrder.order_id,
        prefill: {
          name: formData.fullName,
          email: formData.email,
          contact: formData.phone,
        },
        notes: {
          store_order_id: checkout.recordId,
          destination: `${formData.city}, ${formData.state} - ${formData.pincode}`,
        },
        theme: {
          color: '#111111',
        },
        modal: {
          ondismiss: () => {
            setIsSubmitting(false);
            addToast('info', 'Checkout Cancelled', 'You dismissed the Razorpay checkout window.');
          },
        },
        handler: async (response: RazorpayPaymentResponse) => {
          // STEP 3: Backend - Verify Payment Signature
          try {
            const verifyResult = await verifyRazorpayPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              store_order_id: checkout.recordId,
            });

            if (!verifyResult.success) {
              setIsSubmitting(false);
              addToast('warning', 'Verification Failed', verifyResult.error || 'Payment signature mismatch.');
              return;
            }

            if (!verifyResult.order) throw new Error('Payment verified, but order details were not returned. Contact support.');
            const confirmedOrder = verifyResult.order;

            await addOrder(confirmedOrder);
            setPaymentDetails({
              paymentId: response.razorpay_payment_id,
              orderId: response.razorpay_order_id,
            });
            setIsSubmitting(false);
            setOrderSuccess(true);
            clearCart();
            if (confirmedOrder.paymentStatus === 'REFUNDED') {
              addToast('warning', 'Payment Refunded', 'Inventory changed during checkout, so the payment was refunded.');
            } else if (verifyResult.inventoryIssue) {
              addToast('info', 'Payment Received', 'Your order needs a stock review. We will contact you shortly.');
            } else {
              addToast('success', 'Payment Verified & Confirmed', `Order #${confirmedOrder.orderId}`);
            }
          } catch (verifyErr: any) {
            setIsSubmitting(false);
            addToast('warning', 'Payment Error', verifyErr?.message || 'Verification failed');
          }
        },
      };

      const rzpInstance = new window.Razorpay(options);

      // Handle payment.failed event
      rzpInstance.on('payment.failed', (failResponse: any) => {
        setIsSubmitting(false);
        const reason =
          failResponse.error?.description ||
          failResponse.error?.reason ||
          'Payment transaction could not be completed.';
        addToast('warning', 'Payment Failed', reason);
      });

      rzpInstance.open();
    } catch (err: any) {
      setIsSubmitting(false);
      addToast('warning', 'Gateway Error', err?.message || 'Failed to initiate Razorpay payment');
    }
  };

  // ORDER SUCCESS STATE - Comprehensive Receipt View
  if (orderSuccess && lastOrder) {
    const wasRefunded = lastOrder.paymentStatus === 'REFUNDED';
    return (
      <div className="min-h-screen bg-[#F6F6F8] py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto bg-white rounded-3xl border border-[#E7E7EB] shadow-lg overflow-hidden">
          {/* Header Banner */}
          <div className="bg-[#111111] text-white p-8 text-center relative">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 border ${wasRefunded ? 'bg-amber-500/20 text-amber-300 border-amber-500/30' : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'}`}>
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <span className="text-[11px] font-mono tracking-widest text-emerald-400 uppercase">
              {wasRefunded ? 'ORDER CANCELLED // REFUND REQUESTED' : 'ORDER CONFIRMED & QUEUED'}
            </span>
            <h1 className="font-syne font-extrabold text-2xl sm:text-3xl text-white mt-1">
              THANK YOU, {lastOrder.customer.fullName.toUpperCase()}!
            </h1>
            <p className="text-xs text-neutral-400 mt-2">
              {wasRefunded
                ? <>A refund request has been sent to the payment provider. We will contact <strong className="text-white">{lastOrder.customer.email}</strong>.</>
                : <>Order details are saved for <strong className="text-white">{lastOrder.customer.email}</strong>.</>}
            </p>
            <div className="mt-4 inline-block bg-white/10 px-4 py-1.5 rounded-full font-mono text-xs text-neutral-300 border border-white/15">
              ORDER REF: <strong className="text-white">{lastOrder.orderId}</strong>
            </div>
          </div>

          {/* Delivery & Tracking Callout */}
          <div className="p-6 sm:p-8 space-y-6">
            <div className="p-4 bg-neutral-50 rounded-2xl border border-[#E7E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Truck className="w-6 h-6 text-[#6C3CE9] shrink-0" />
                <div>
                  <p className="text-xs font-mono text-neutral-500 uppercase">ESTIMATED DELIVERY</p>
                  <p className="font-syne font-bold text-sm text-neutral-900">{lastOrder.estimatedDelivery}</p>
                </div>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-xs font-mono text-neutral-500 uppercase">AIR COURIER AWB</p>
                <p className="font-mono text-xs font-semibold text-neutral-800">{lastOrder.trackingNumber}</p>
              </div>
            </div>

            {/* Purchased Items List */}
            <div>
              <h3 className="font-syne font-bold text-xs uppercase tracking-wider text-neutral-500 mb-3">
                ITEMS ORDERED ({lastOrder.items.length})
              </h3>
              <div className="divide-y divide-[#E7E7EB] border border-[#E7E7EB] rounded-2xl overflow-hidden">
                {lastOrder.items.map((item, idx) => (
                  <div key={idx} className="p-3.5 flex items-center gap-4">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-14 h-14 object-cover rounded-xl bg-neutral-100 border border-[#E7E7EB] shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-syne font-bold text-sm text-neutral-900 truncate">{item.name}</h4>
                      <p className="text-[11px] text-neutral-500 font-mono">
                        {item.selectedSize} // {item.selectedColour} • Qty: {item.quantity}
                      </p>
                    </div>
                    <div className="text-right font-syne font-bold text-sm text-neutral-900">
                      ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Price Recap */}
            <div className="space-y-2 pt-2 text-xs">
              <div className="flex justify-between text-neutral-600">
                <span>Subtotal</span>
                <span className="font-mono">₹{lastOrder.subtotal.toLocaleString('en-IN')}</span>
              </div>
              {lastOrder.discount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Discount Applied</span>
                  <span className="font-mono">-₹{lastOrder.discount.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="flex justify-between text-neutral-600">
                <span>Shipping ({lastOrder.deliveryMethod})</span>
                <span className="font-mono">{lastOrder.shipping === 0 ? 'FREE' : `₹${lastOrder.shipping}`}</span>
              </div>
              <div className="pt-2 border-t border-[#E7E7EB] flex justify-between font-syne font-black text-base text-neutral-900">
                <span>Total Paid</span>
                <span>₹{lastOrder.total.toLocaleString('en-IN')}</span>
              </div>
            </div>

            {/* Razorpay Transaction Verification Details */}
            {paymentDetails?.paymentId && (
              <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 flex items-center justify-between text-xs">
                <div>
                  <div className="flex items-center gap-1.5 font-syne font-bold text-emerald-900">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>RAZORPAY PAYMENT VERIFIED</span>
                  </div>
                  <p className="font-mono text-[11px] text-emerald-700 mt-0.5">
                    Payment ID: {paymentDetails.paymentId}
                  </p>
                  {paymentDetails.orderId && (
                    <p className="font-mono text-[10px] text-emerald-600">
                      Razorpay Order: {paymentDetails.orderId}
                    </p>
                  )}
                </div>
                <span className="font-mono text-[10px] bg-emerald-200 text-emerald-900 font-bold px-2 py-0.5 rounded">
                  HMAC-SHA256 OK
                </span>
              </div>
            )}

            {/* Delivery Destination */}
            <div className="p-4 bg-neutral-50 rounded-2xl border border-[#E7E7EB] text-xs space-y-1">
              <p className="font-mono font-bold text-neutral-500 uppercase">DELIVERY ADDRESS</p>
              <p className="font-bold text-neutral-900">{lastOrder.customer.fullName} ({lastOrder.customer.phone})</p>
              <p className="text-neutral-600">{lastOrder.customer.address}, {lastOrder.customer.city}, {lastOrder.customer.state} - {lastOrder.customer.pincode}</p>
            </div>

            {/* Actions */}
            <div className="pt-4 flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => {
                  setOrderSuccess(false);
                  setCurrentView('shop');
                }}
                className="flex-1 py-3.5 bg-black hover:bg-[#6C3CE9] text-white rounded-2xl font-syne font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer text-center"
              >
                CONTINUE EXPLORING DROPS
              </button>

              <button
                onClick={() => window.print()}
                className="px-5 py-3.5 bg-white border border-[#E7E7EB] hover:bg-neutral-100 text-neutral-800 rounded-2xl font-syne font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                <Printer className="w-4 h-4" />
                <span>PRINT RECEIPT</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // STANDARD CHECKOUT FORM VIEW
  return (
    <div className="min-h-screen bg-[#F6F6F8] pb-24">
      {/* Header Bar */}
      <div className="bg-white border-b border-[#E7E7EB] py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-neutral-400">
              <Lock className="w-3 h-3 text-emerald-600" />
              <span>STEP 2 OF 2 // SECURE CHECKOUT</span>
            </div>
            <h1 className="font-syne font-extrabold text-2xl sm:text-3xl text-neutral-900 tracking-tight">
              DELIVERY & PAYMENT
            </h1>
          </div>

          <button
            onClick={() => setCurrentView('cart')}
            className="flex items-center gap-1.5 text-xs font-syne font-bold uppercase tracking-wider text-neutral-700 hover:text-black cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>RETURN TO BAG</span>
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <form onSubmit={handlePlaceOrder}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            
            {/* LEFT: Customer, Shipping & Payment forms */}
            <div className="lg:col-span-7 space-y-6">
              
              {/* 1. Contact Information */}
              <div className="bg-white rounded-3xl p-6 sm:p-7 border border-[#E7E7EB] shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-[#E7E7EB] pb-3">
                  <h2 className="font-syne font-extrabold text-lg text-neutral-900 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-black text-white text-xs flex items-center justify-center font-mono">1</span>
                    CONTACT DETAILS
                  </h2>
                  <span className="text-[11px] font-mono text-neutral-400">REQUIRED</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block font-mono text-neutral-500 uppercase mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      name="fullName"
                      value={formData.fullName}
                      onChange={handleInputChange}
                      placeholder="e.g. Sujith Kowshal"
                      className={`w-full bg-[#F6F6F8] border rounded-xl px-3.5 py-2.5 text-neutral-900 focus:outline-none focus:border-black ${
                        errors.fullName ? 'border-rose-500' : 'border-[#E7E7EB]'
                      }`}
                    />
                    {errors.fullName && <p className="text-[11px] text-rose-500 mt-1">{errors.fullName}</p>}
                  </div>

                  <div>
                    <label className="block font-mono text-neutral-500 uppercase mb-1">
                      Mobile Number (For Courier SMS) *
                    </label>
                    <div className="flex">
                      <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-[#E7E7EB] bg-neutral-100 text-neutral-600 font-mono text-xs">
                        +91
                      </span>
                      <input
                        type="tel"
                        name="phone"
                        maxLength={10}
                        value={formData.phone}
                        onChange={handleInputChange}
                        placeholder="10-digit mobile"
                        className={`w-full bg-[#F6F6F8] border rounded-r-xl px-3.5 py-2.5 text-neutral-900 focus:outline-none focus:border-black ${
                          errors.phone ? 'border-rose-500' : 'border-[#E7E7EB]'
                        }`}
                      />
                    </div>
                    {errors.phone && <p className="text-[11px] text-rose-500 mt-1">{errors.phone}</p>}
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-mono text-neutral-500 uppercase mb-1">
                      Email Address (For Tax Invoice & Receipt) *
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="your.email@domain.com"
                      className={`w-full bg-[#F6F6F8] border rounded-xl px-3.5 py-2.5 text-neutral-900 focus:outline-none focus:border-black ${
                        errors.email ? 'border-rose-500' : 'border-[#E7E7EB]'
                      }`}
                    />
                    {errors.email && <p className="text-[11px] text-rose-500 mt-1">{errors.email}</p>}
                  </div>
                </div>
              </div>

              {/* 2. Shipping Address */}
              <div className="bg-white rounded-3xl p-6 sm:p-7 border border-[#E7E7EB] shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-[#E7E7EB] pb-3">
                  <h2 className="font-syne font-extrabold text-lg text-neutral-900 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-black text-white text-xs flex items-center justify-center font-mono">2</span>
                    DELIVERY ADDRESS
                  </h2>
                  <span className="text-[11px] font-mono text-neutral-400">PAN-INDIA</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="sm:col-span-2">
                    <label className="block font-mono text-neutral-500 uppercase mb-1">
                      Street Address & Building *
                    </label>
                    <input
                      type="text"
                      name="addressLine1"
                      value={formData.addressLine1}
                      onChange={handleInputChange}
                      placeholder="Flat / House / Floor / Street"
                      className={`w-full bg-[#F6F6F8] border rounded-xl px-3.5 py-2.5 text-neutral-900 focus:outline-none focus:border-black ${
                        errors.addressLine1 ? 'border-rose-500' : 'border-[#E7E7EB]'
                      }`}
                    />
                    {errors.addressLine1 && <p className="text-[11px] text-rose-500 mt-1">{errors.addressLine1}</p>}
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-mono text-neutral-500 uppercase mb-1">
                      Landmark / Area (Optional)
                    </label>
                    <input
                      type="text"
                      name="addressLine2"
                      value={formData.addressLine2}
                      onChange={handleInputChange}
                      placeholder="Near landmark or cross road"
                      className="w-full bg-[#F6F6F8] border border-[#E7E7EB] rounded-xl px-3.5 py-2.5 text-neutral-900 focus:outline-none focus:border-black"
                    />
                  </div>

                  <div>
                    <label className="block font-mono text-neutral-500 uppercase mb-1">
                      City *
                    </label>
                    <input
                      type="text"
                      name="city"
                      value={formData.city}
                      onChange={handleInputChange}
                      placeholder="e.g. Bengaluru"
                      className={`w-full bg-[#F6F6F8] border rounded-xl px-3.5 py-2.5 text-neutral-900 focus:outline-none focus:border-black ${
                        errors.city ? 'border-rose-500' : 'border-[#E7E7EB]'
                      }`}
                    />
                    {errors.city && <p className="text-[11px] text-rose-500 mt-1">{errors.city}</p>}
                  </div>

                  <div>
                    <label className="block font-mono text-neutral-500 uppercase mb-1">
                      State *
                    </label>
                    <select
                      name="state"
                      value={formData.state}
                      onChange={handleInputChange}
                      className="w-full bg-[#F6F6F8] border border-[#E7E7EB] rounded-xl px-3.5 py-2.5 text-neutral-900 focus:outline-none focus:border-black cursor-pointer"
                    >
                      {INDIAN_STATES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-mono text-neutral-500 uppercase mb-1">
                      PIN Code (6 Digits) *
                    </label>
                    <input
                      type="text"
                      name="pincode"
                      maxLength={6}
                      value={formData.pincode}
                      onChange={handleInputChange}
                      placeholder="e.g. 560034"
                      className={`w-full bg-[#F6F6F8] border rounded-xl px-3.5 py-2.5 text-neutral-900 focus:outline-none focus:border-black font-mono ${
                        errors.pincode ? 'border-rose-500' : 'border-[#E7E7EB]'
                      }`}
                    />
                    {errors.pincode && <p className="text-[11px] text-rose-500 mt-1">{errors.pincode}</p>}
                  </div>

                  <div>
                    <label className="block font-mono text-neutral-500 uppercase mb-1">
                      Country
                    </label>
                    <input
                      type="text"
                      disabled
                      value="India (IN)"
                      className="w-full bg-neutral-100 border border-[#E7E7EB] rounded-xl px-3.5 py-2.5 text-neutral-500 font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* 3. Delivery Speed Choice */}
              <div className="bg-white rounded-3xl p-6 sm:p-7 border border-[#E7E7EB] shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-[#E7E7EB] pb-3">
                  <h2 className="font-syne font-extrabold text-lg text-neutral-900 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-black text-white text-xs flex items-center justify-center font-mono">3</span>
                    DISPATCH METHOD
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label
                    onClick={() => setActiveDeliverySpeed('standard')}
                    className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                      activeDeliverySpeed === 'standard'
                        ? 'border-black bg-neutral-50'
                        : 'border-[#E7E7EB] bg-white hover:border-neutral-300'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-syne font-bold text-sm text-neutral-900">Standard Surface</span>
                        <span className="font-mono text-xs font-bold text-emerald-600">FREE OVER ₹1,999</span>
                      </div>
                      <p className="text-[11px] text-neutral-500 mt-1">
                        Dispatched via Delhivery Surface. Delivery in 3-5 business days.
                      </p>
                    </div>
                  </label>

                  <label
                    onClick={() => setActiveDeliverySpeed('express')}
                    className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                      activeDeliverySpeed === 'express'
                        ? 'border-[#6C3CE9] bg-[#6C3CE9]/5'
                        : 'border-[#E7E7EB] bg-white hover:border-neutral-300'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-syne font-bold text-sm text-neutral-900">Express Air Priority</span>
                        <span className="font-mono text-xs font-bold text-[#6C3CE9]">+₹149</span>
                      </div>
                      <p className="text-[11px] text-neutral-500 mt-1">
                        Blue Dart Air Courier. Metro delivery in 24-48 hours with SMS tracking.
                      </p>
                    </div>
                  </label>
                </div>
              </div>

              {/* 4. Payment Selection */}
              <div className="bg-white rounded-3xl p-6 sm:p-7 border border-[#E7E7EB] shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-[#E7E7EB] pb-3">
                  <h2 className="font-syne font-extrabold text-lg text-neutral-900 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-black text-white text-xs flex items-center justify-center font-mono">4</span>
                    PAYMENT SELECTION
                  </h2>
                  <span className="text-[11px] font-mono text-emerald-600 font-bold flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> 100% SECURE
                  </span>
                </div>

                <div className="space-y-3">
                  {/* Razorpay Standard Web Checkout */}
                  <div
                    onClick={() => setPaymentMethod('razorpay')}
                    className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                      paymentMethod === 'razorpay'
                        ? 'border-[#6C3CE9] bg-[#6C3CE9]/5 shadow-sm'
                        : 'border-[#E7E7EB] bg-white hover:border-neutral-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-black text-white flex items-center justify-center font-syne font-black text-xs tracking-wider shrink-0">
                          RZP
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-syne font-bold text-sm text-neutral-900">
                              Razorpay Standard Checkout
                            </p>
                            <span className="text-[10px] bg-emerald-100 text-emerald-800 font-mono font-bold px-2 py-0.5 rounded">
                              INSTANT & SECURE
                            </span>
                          </div>
                          <p className="text-[11px] text-neutral-500 mt-0.5">
                            UPI (Google Pay, PhonePe, Paytm, BHIM), Cards (Visa, MC, RuPay), Netbanking & Wallets
                          </p>
                        </div>
                      </div>
                    </div>

                    {paymentMethod === 'razorpay' && (
                      <div className="mt-3 pt-3 border-t border-[#6C3CE9]/20 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="flex items-center gap-1.5 font-mono text-[#6C3CE9] font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Razorpay Modal with HMAC-SHA256 Verification
                        </span>
                        <span className="font-mono text-emerald-600 font-semibold flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5" /> 100% Protected
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Cash on Delivery */}
                  <div
                    onClick={() => setPaymentMethod('cod')}
                    className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                      paymentMethod === 'cod'
                        ? 'border-black bg-neutral-50 shadow-sm'
                        : 'border-[#E7E7EB] bg-white hover:border-neutral-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Banknote className="w-5 h-5 text-emerald-600 shrink-0" />
                        <div>
                          <p className="font-syne font-bold text-sm text-neutral-900">Cash on Delivery (COD)</p>
                          <p className="text-[11px] text-neutral-500">Pay cash or UPI at doorstep upon parcel arrival</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

            </div>

            {/* RIGHT: Order Summary & Place Order CTA (Sticky) */}
            <div className="lg:col-span-5 sticky top-28 space-y-6">
              <div className="bg-white rounded-3xl p-6 sm:p-7 border border-[#E7E7EB] shadow-sm space-y-6">
                
                <h2 className="font-syne font-extrabold text-xl text-neutral-900 tracking-tight pb-3 border-b border-[#E7E7EB]">
                  ORDER REVIEW ({cart.length} ITEMS)
                </h2>

                {/* Items preview list */}
                <div className="max-h-56 overflow-y-auto space-y-3 pr-1">
                  {cart.map((item) => (
                    <div key={item.cartItemId} className="flex items-center gap-3 text-xs">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-12 h-12 object-cover rounded-lg border border-[#E7E7EB] shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-syne font-bold text-neutral-900 truncate">{item.name}</p>
                        <p className="text-[11px] text-neutral-500 font-mono">
                          {item.selectedSize} // {item.selectedColour} • x{item.quantity}
                        </p>
                      </div>
                      <div className="font-syne font-bold text-neutral-900">
                        ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Breakdown */}
                <div className="space-y-2.5 pt-3 border-t border-[#E7E7EB] text-xs">
                  <div className="flex justify-between text-neutral-600">
                    <span>Subtotal</span>
                    <span className="font-mono text-neutral-900 font-semibold">₹{cartSubtotal.toLocaleString('en-IN')}</span>
                  </div>

                  {discountAmount > 0 && (
                    <div className="flex justify-between text-[#6C3CE9]">
                      <span>Voucher Discount ({promoCode})</span>
                      <span className="font-mono font-semibold">-₹{discountAmount.toLocaleString('en-IN')}</span>
                    </div>
                  )}

                  <div className="flex justify-between text-neutral-600">
                    <span>Delivery ({activeDeliverySpeed === 'express' ? 'Air Express' : 'Surface'})</span>
                    <span className="font-mono text-neutral-900 font-semibold">
                      {shippingFee === 0 ? 'FREE' : `₹${shippingFee.toLocaleString('en-IN')}`}
                    </span>
                  </div>

                  <div className="pt-3 border-t border-[#E7E7EB] flex justify-between items-baseline">
                    <span className="font-syne font-extrabold text-base text-neutral-900">
                      TOTAL ESTIMATE
                    </span>
                    <span className="font-syne font-black text-2xl text-neutral-900">
                      ₹{cartTotal.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                {/* Place Order CTA */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-4 bg-black hover:bg-[#6C3CE9] disabled:bg-neutral-400 text-white rounded-2xl font-syne font-bold text-xs sm:text-sm uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-2 shadow-xl cursor-pointer"
                >
                  {isSubmitting ? (
                    <span>PROCESSING {paymentMethod === 'razorpay' ? 'RAZORPAY...' : 'ORDER...'}</span>
                  ) : paymentMethod === 'razorpay' ? (
                    <>
                      <Lock className="w-4 h-4" />
                      <span>PAY VIA RAZORPAY (₹{cartTotal.toLocaleString('en-IN')})</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>PLACE COD ORDER (₹{cartTotal.toLocaleString('en-IN')})</span>
                    </>
                  )}
                </button>

                {/* 4 Trust Assurances */}
                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-neutral-100 text-[11px] text-neutral-500">
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>SSL Encrypted</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#FF8A00]" />
                    <span>Same-Day Dispatch</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Live SMS Tracking</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#6C3CE9]" />
                    <span>7-Day Exchange</span>
                  </div>
                </div>

              </div>
            </div>

          </div>
        </form>
      </div>
    </div>
  );
};

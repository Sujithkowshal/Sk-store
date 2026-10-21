import { serverApi } from './serverApi';

export interface VerifyPaymentPayload {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export interface VerifyPaymentResponse {
  success: boolean;
  message?: string;
  error?: string;
  order_id?: string;
  payment_id?: string;
  order?: import('../types').OrderDetails;
  inventoryIssue?: boolean;
}

/**
 * Dynamically ensures the Razorpay Standard Checkout script is loaded
 */
export function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve(false);
      return;
    }

    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );

    if (existingScript) {
      existingScript.addEventListener('load', () => resolve(true));
      existingScript.addEventListener('error', () => resolve(false));
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export async function verifyRazorpayPayment(
  payload: VerifyPaymentPayload & { store_order_id: string }
): Promise<VerifyPaymentResponse> {
  try {
    return await serverApi<VerifyPaymentResponse>('/api/verify-payment', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Payment verification failed' };
  }
}

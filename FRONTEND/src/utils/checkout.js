import { openRazorpayCheckout } from './razorpayCheckout';

// Resolves with { razorpay_order_id, razorpay_payment_id, razorpay_signature }; rejects if cancelled
export function collectPayment({ order, name, email, phone, description }) {
  if (order.keyId === 'stub') {
    // local testing without Razorpay
    return new Promise((resolve, reject) => {
      if (window.confirm(`[TEST MODE] Pay ${(order.amount / 100).toFixed(2)} ${order.currency}?`)) {
        resolve({
          razorpay_order_id: order.orderId,
          razorpay_payment_id: 'pay_stub_' + Date.now(),
          razorpay_signature: 'stub_signature',
        });
      } else reject(new Error('Payment cancelled'));
    });
  }
  return openRazorpayCheckout({ order, name, email, phone, description });
}
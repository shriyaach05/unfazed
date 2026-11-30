const name = process.env.PAYMENT_PROVIDER;
let provider;

if (name === 'razorpay') provider = require('./razorpayService'); // 🔌 Groq writes this
else if (name === 'stub') provider = require('./stubPaymentService'); // local testing only
else {
  // Not configured: paid bookings fail safely, free ones still work
  provider = {
    createOrder: async () => {
      const err = new Error('Payments are not configured yet');
      err.status = 503;
      throw err;
    },
    verifyPaymentSignature: () => false,
    verifyWebhookSignature: () => false,
    parseWebhookEvent: () => null,
  };
}

module.exports = provider;
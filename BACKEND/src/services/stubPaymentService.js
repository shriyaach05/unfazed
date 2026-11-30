const crypto = require('crypto');

exports.createOrder = async ({ amount, currency }) => ({
  orderId: 'order_stub_' + crypto.randomBytes(6).toString('hex'),
  amount,
  currency,
  keyId: 'stub',
});

exports.verifyPaymentSignature = ({ orderId, signature }) =>
  typeof orderId === 'string' && orderId.startsWith('order_stub_') && signature === 'stub_signature';

exports.verifyWebhookSignature = (rawBody, signature) => signature === 'stub_webhook';

// Stub webhook body: { "type": "paid", "orderId": "...", "paymentId": "..." }
exports.parseWebhookEvent = (rawBody) => {
  try {
    const e = JSON.parse(rawBody.toString());
    return e.orderId && e.paymentId && ['paid', 'failed'].includes(e.type) ? e : null;
  } catch {
    return null;
  }
};
// Runs against the built code with the database and Razorpay replaced.
process.env.JWT_SECRET = 'a';
process.env.ADMIN_JWT_SECRET = 'b';
process.env.RAZORPAY_KEY_SECRET = 'test-key';
const { test, beforeEach } = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');

let order, stock;
const prisma = {
  order: {
    updateMany: async ({ where }) => {
      const hit = where.id === order.id && where.userId === order.userId && where.paymentStatus === order.paymentStatus;
      if (hit) order.paymentStatus = 'PAID';
      return { count: hit ? 1 : 0 };
    },
    findUniqueOrThrow: async () => ({ ...order, items: [{ variantId: 1, quantity: 2 }] }),
  },
  productVariant: { update: async () => ({ id: 1, productId: 1, stock: (stock -= 2) }) },
  cart: { update: async () => ({}), findUnique: async () => ({ id: 1 }) },
};
const razorpay = { orders: { fetch: async (id) => ({ receipt: id === 'rzp_7' ? 'order_7' : 'order_99' }) } };
const stub = (path, value) => {
  const id = require.resolve(path);
  require.cache[id] = { id, filename: id, loaded: true, exports: { __esModule: true, default: value } };
};
stub('../dist/lib/prisma', prisma);
stub('../dist/config/razorpay', razorpay);
const { verifyPayment } = require('../dist/controllers/orderController');
const { addToCart } = require('../dist/controllers/cartController');

const call = async (handler, body, userId = 1) => {
  const res = { code: 200, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } };
  await handler({ body, user: { userId }, params: {} }, res);
  return res;
};
const payment = (razorpayOrderId, orderId = 7) => ({
  orderId, razorpayOrderId, razorpayPaymentId: 'pay_1',
  razorpaySignature: crypto.createHmac('sha256', 'test-key').update(`${razorpayOrderId}|pay_1`).digest('hex'),
});

beforeEach(() => { order = { id: 7, userId: 1, paymentStatus: 'PENDING' }; stock = 10; });

test('a payment marks its own order as paid, once', async () => {
  assert.equal((await call(verifyPayment, payment('rzp_7'))).code, 200);
  assert.equal((await call(verifyPayment, payment('rzp_7'))).code, 409);
  assert.equal(stock, 8);
});

test("a payment for another order can't be reused", async () => {
  assert.equal((await call(verifyPayment, payment('rzp_cheap'))).code, 400);
  assert.equal(order.paymentStatus, 'PENDING');
});

test("someone else's order can't be paid", async () => {
  assert.equal((await call(verifyPayment, payment('rzp_7'), 2)).code, 409);
});

test('quantities must be positive whole numbers', async () => {
  for (const quantity of [-1, 0, 1.5, 'x']) {
    assert.equal((await call(addToCart, { variantId: 1, quantity })).code, 400);
  }
});

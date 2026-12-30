// Runs the real API against a real, seeded database (npm run setup). Skipped without DATABASE_URL.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const speakeasy = require('speakeasy');

const skip = !process.env.DATABASE_URL && 'DATABASE_URL is not set';
let httpServer, io, prisma, security, url, admin, products;
const stamp = Date.now();
const PASSWORD = 'only-for-this-test';

const call = async (path, { method = 'GET', body, cookie } = {}) => {
  const res = await fetch(url + path, {
    method, body: body && JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...(cookie && { cookie }) },
  });
  return { status: res.status, body: await res.json(), cookie: res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ') };
};
const post = (path, body, cookie) => call(path, { method: 'POST', body, cookie });

before(async () => {
  if (skip) return;
  process.env.JWT_SECRET ||= 'customer-test';
  process.env.ADMIN_JWT_SECRET ||= 'admin-test';
  ({ httpServer, io } = require('../dist/app'));
  prisma = require('../dist/lib/prisma').default;
  security = require('../dist/utils/security');
  await new Promise((done) => httpServer.listen(0, '127.0.0.1', done));
  url = `http://127.0.0.1:${httpServer.address().port}`;
  admin = await prisma.user.create({
    data: { name: 'Test admin', email: `admin-${stamp}@test.invalid`, role: 'ADMIN', passwordHash: await security.hashPassword(PASSWORD) },
  });
  products = (await call('/products')).body;
});

after(async () => {
  if (skip) return;
  const mine = { user: { email: { endsWith: `-${stamp}@test.invalid` } } };
  await prisma.cartItem.deleteMany({ where: { cart: mine } });
  await prisma.cart.deleteMany({ where: mine });
  await prisma.adminLoginLog.deleteMany({ where: mine });
  await prisma.user.deleteMany({ where: mine.user });
  await prisma.$disconnect();
  io.close();
});

test('products can be filtered, searched and sorted by price', { skip }, async () => {
  assert.ok(products.length >= 8);
  const men = (await call('/products?gender=men')).body;
  assert.ok(men.length > 0 && men.every((p) => p.gender === 'Men'));
  assert.deepEqual((await call('/products?search=oxford')).body.map((p) => p.name), ['Harbour Oxford Shirt']);
  const prices = (await call('/products?sort=price_asc')).body.map((p) => Number(p.variants[0].price));
  assert.deepEqual(prices, [...prices].sort((a, b) => a - b));
});

test('a customer can sign up and fill a cart, up to what is in stock', { skip }, async () => {
  const signUp = (over) => post('/auth/register', { name: 'Asha', email: `asha-${stamp}@test.invalid`, password: PASSWORD, ...over });
  assert.equal((await signUp({ password: 'short' })).status, 400);
  assert.equal((await signUp({ email: { contains: '@' } })).status, 400);
  const { status, cookie } = await signUp();
  assert.equal(status, 201);

  const variants = products.find((p) => p.name === 'Harbour Oxford Shirt').variants;
  const few = variants.find((v) => v.stock === 3);
  assert.equal((await post('/cart/add', { variantId: few.id, quantity: 2 }, cookie)).status, 200);
  assert.equal((await post('/cart/add', { variantId: few.id, quantity: 2 }, cookie)).status, 409);
  assert.equal((await post('/cart/add', { variantId: 999999, quantity: 1 }, cookie)).status, 404);

  const { items } = (await call('/cart', { cookie })).body;
  assert.equal(items.length, 1);
  assert.equal(items[0].quantity, 2);
  assert.ok(items[0].variant.product.images[0].imageUrl);
  assert.equal((await call('/admin/stats', { cookie })).status, 401);
});

test('admin access needs the password first, then the code', { skip }, async () => {
  const code = (secret) => speakeasy.totp({ secret, encoding: 'base32' });

  // Knowing an admin's id must not be enough
  assert.equal((await post('/auth/admin-2fa-setup', { userId: admin.id })).status, 401);
  assert.equal((await post('/auth/admin-verify', { userId: admin.id, token: '000000' })).status, 401);
  assert.equal((await post('/auth/admin-login', { email: admin.email, password: 'wrong' })).status, 401);

  const { loginToken, step } = (await post('/auth/admin-login', { email: admin.email, password: PASSWORD })).body;
  assert.equal(step, '2fa_setup_needed');
  assert.equal((await call('/admin/stats', { cookie: `adminToken=${loginToken}` })).status, 401);

  const { secret } = (await post('/auth/admin-2fa-setup', { loginToken })).body;
  const signedIn = await post('/auth/admin-verify', { loginToken, token: code(secret) });
  assert.equal(signedIn.status, 200);
  assert.equal((await call('/admin/stats', { cookie: signedIn.cookie })).status, 200);
  assert.ok((await call('/admin/products', { cookie: signedIn.cookie })).body.length >= 8);

  // The shop now belongs to the admin, not to whoever used this browser before
  assert.deepEqual((await call('/cart', { cookie: signedIn.cookie })).body.items, []);

  // Once set up, the code can't be replaced, and guessing stops after five tries
  assert.equal((await post('/auth/admin-2fa-setup', { loginToken })).status, 403);
  for (let i = 0; i < 5; i++) assert.equal((await post('/auth/admin-verify', { loginToken, token: 'wrong' })).status, 401);
  assert.equal((await post('/auth/admin-verify', { loginToken, token: code(secret) })).status, 429);
});

test('hidden products are not sold', { skip }, async () => {
  const { id, variants } = products[0];
  const { cookie } = await post('/auth/register', { name: 'Ravi', email: `ravi-${stamp}@test.invalid`, password: PASSWORD });
  await prisma.product.update({ where: { id }, data: { status: 'INACTIVE' } });
  try {
    assert.equal((await call(`/products/${id}`)).status, 404);
    assert.equal((await post('/cart/add', { variantId: variants[0].id, quantity: 1 }, cookie)).status, 404);
  } finally {
    await prisma.product.update({ where: { id }, data: { status: 'ACTIVE' } });
  }
});

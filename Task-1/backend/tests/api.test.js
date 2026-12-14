const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

process.env.MONGO_URI = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/shopease_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'shopease_test_jwt_secret';

const connectDB = require('../config/db');
const createApp = require('../app');
const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const { SAMPLE_PRODUCTS } = require('../seed/seedProducts');

test('ShopEase Full-Stack REST API & Frontend Serving Suite', async (t) => {
  await connectDB(process.env.MONGO_URI);
  await Promise.all([User.deleteMany({}), Product.deleteMany({}), Order.deleteMany({})]);

  const seededProducts = await Product.insertMany(SAMPLE_PRODUCTS);
  await User.create({
    name: 'Admin User',
    email: 'admin-test@shopease.com',
    password: 'password123',
    role: 'admin'
  });

  const app = createApp();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
  });

  // 1. Verify all 9 frontend pages & assets load cleanly
  for (const page of [
    '/',
    '/index.html',
    '/products.html',
    '/product-details.html',
    '/cart.html',
    '/login.html',
    '/register.html',
    '/checkout.html',
    '/my-orders.html',
    '/order-success.html',
    '/css/styles.css',
    '/js/common.js',
    '/assets/products/headphones.svg'
  ]) {
    const res = await fetch(`${baseUrl}${page}`);
    assert.equal(res.status, 200, `Expected 200 for ${page}`);
  }

  // 2. Product listing, search, and category filter
  const allRes = await fetch(`${baseUrl}/api/products`);
  assert.equal(allRes.status, 200);
  const allData = await allRes.json();
  assert.equal(allData.products.length, 12);
  assert.deepEqual(allData.categories, ['Accessories', 'Clothing', 'Electronics', 'Home & Living']);

  const filterRes = await fetch(`${baseUrl}/api/products?category=Electronics&search=Headphones`);
  const filterData = await filterRes.json();
  assert.equal(filterData.products.length, 1);
  const targetProduct = filterData.products[0];

  // 3. Product details & invalid ID handling
  const detailRes = await fetch(`${baseUrl}/api/products/${targetProduct._id}`);
  assert.equal(detailRes.status, 200);
  const detailData = await detailRes.json();
  assert.equal(detailData.product.name, targetProduct.name);
  assert.ok(detailData.related.length >= 1);

  const badIdRes = await fetch(`${baseUrl}/api/products/not-a-valid-id`);
  assert.equal(badIdRes.status, 400);

  // 4. User registration, duplicate check, login, and /me
  const regRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Jordan Lee',
      email: 'jordan@shopease.com',
      password: 'secret123'
    })
  });
  assert.equal(regRes.status, 201);
  const regData = await regRes.json();
  assert.ok(regData.token);
  assert.equal(regData.user.email, 'jordan@shopease.com');

  const dupRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Jordan Dup',
      email: 'jordan@shopease.com',
      password: 'secret123'
    })
  });
  assert.equal(dupRes.status, 409);

  const badLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'jordan@shopease.com', password: 'wrong' })
  });
  assert.equal(badLoginRes.status, 401);

  const meRes = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Authorization: `Bearer ${regData.token}` }
  });
  assert.equal(meRes.status, 200);
  const meData = await meRes.json();
  assert.equal(meData.user.name, 'Jordan Lee');

  // 5. Protected admin product CRUD authorization
  const nonAdminCreate = await fetch(`${baseUrl}/api/products`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${regData.token}`
    },
    body: JSON.stringify({ name: 'Blocked' })
  });
  assert.equal(nonAdminCreate.status, 403);

  const adminLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin-test@shopease.com', password: 'password123' })
  });
  const adminData = await adminLoginRes.json();

  const adminCreateRes = await fetch(`${baseUrl}/api/products`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminData.token}`
    },
    body: JSON.stringify({
      name: 'Test Desk Mat',
      description: 'Felt desk pad for testing admin CRUD.',
      price: 29.99,
      image: '/assets/products/blanket.svg',
      category: 'Accessories',
      stock: 10,
      rating: 4.5
    })
  });
  assert.equal(adminCreateRes.status, 201);
  const createdProduct = (await adminCreateRes.json()).product;

  const adminUpdateRes = await fetch(`${baseUrl}/api/products/${createdProduct._id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminData.token}`
    },
    body: JSON.stringify({ price: 24.99 })
  });
  assert.equal(adminUpdateRes.status, 200);
  assert.equal((await adminUpdateRes.json()).product.price, 24.99);

  const adminDelRes = await fetch(`${baseUrl}/api/products/${createdProduct._id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminData.token}` }
  });
  assert.equal(adminDelRes.status, 200);

  // 6. Order processing: reject unauthenticated, empty cart, insufficient stock; accept valid COD order
  const unauthOrderRes = await fetch(`${baseUrl}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ customerName: 'Test', phone: '1234567', shippingAddress: '123 Main Street', products: [] })
  });
  assert.equal(unauthOrderRes.status, 401);

  const emptyOrderRes = await fetch(`${baseUrl}/api/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${regData.token}`
    },
    body: JSON.stringify({
      customerName: 'Jordan Lee',
      phone: '+1 555 222 3333',
      shippingAddress: '123 Main Street, Suite 4',
      products: []
    })
  });
  assert.equal(emptyOrderRes.status, 400);

  const overStockRes = await fetch(`${baseUrl}/api/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${regData.token}`
    },
    body: JSON.stringify({
      customerName: 'Jordan Lee',
      phone: '+1 555 222 3333',
      shippingAddress: '123 Main Street, Suite 4',
      products: [{ productId: targetProduct._id, quantity: targetProduct.stock + 5 }]
    })
  });
  assert.equal(overStockRes.status, 400);

  const validOrderRes = await fetch(`${baseUrl}/api/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${regData.token}`
    },
    body: JSON.stringify({
      customerName: 'Jordan Lee',
      phone: '+1 555 222 3333',
      shippingAddress: '123 Main Street, Suite 4, Austin TX',
      products: [
        { productId: targetProduct._id, quantity: 2 },
        { productId: seededProducts[3]._id, quantity: 1 }
      ]
    })
  });
  assert.equal(validOrderRes.status, 201);
  const orderData = await validOrderRes.json();
  assert.ok(orderData.order.orderId.startsWith('SE-'));
  assert.equal(orderData.order.paymentMethod, 'COD');
  assert.equal(orderData.order.orderStatus, 'Pending');

  // Verify stock decremented
  const afterProduct = await (await fetch(`${baseUrl}/api/products/${targetProduct._id}`)).json();
  assert.equal(afterProduct.product.stock, targetProduct.stock - 2);

  // Verify My Orders & single order lookup
  const myOrdersRes = await fetch(`${baseUrl}/api/orders/my-orders`, {
    headers: { Authorization: `Bearer ${regData.token}` }
  });
  assert.equal(myOrdersRes.status, 200);
  const myOrdersData = await myOrdersRes.json();
  assert.equal(myOrdersData.orders.length, 1);
  assert.equal(myOrdersData.orders[0].orderId, orderData.order.orderId);

  const singleOrderRes = await fetch(`${baseUrl}/api/orders/${orderData.order.orderId}`, {
    headers: { Authorization: `Bearer ${regData.token}` }
  });
  assert.equal(singleOrderRes.status, 200);
});

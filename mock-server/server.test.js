const { after, before, test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { app } = require('./server');

let server;
let baseUrl;

before(async () => {
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
});

async function request(path, { token, ...options } = {}) {
  const headers = new Headers(options.headers);
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (options.body) {
    headers.set('Content-Type', 'application/json');
  }
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers,
  });
  return {
    status: response.status,
    body: await response.json(),
  };
}

async function login(email, password) {
  const response = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  assert.equal(response.status, 200);
  return response.body.token;
}

test('login returns a signed token and rejects invalid credentials', async () => {
  const token = await login('demo@example.com', 'password123');
  assert.equal(typeof token, 'string');

  const invalid = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'demo@example.com', password: 'wrong' }),
  });
  assert.equal(invalid.status, 401);
});

test('booking reads require authentication and are scoped to the signed-in user', async () => {
  const playerToken = await login('demo@example.com', 'password123');
  const missingToken = await request('/bookings');
  const playerBookings = await request('/bookings', { token: playerToken });
  const ownBooking = await request('/bookings/7', { token: playerToken });
  const otherBooking = await request('/bookings/1', { token: playerToken });

  assert.equal(missingToken.status, 401);
  assert.equal(playerBookings.status, 200);
  assert.ok(playerBookings.body.length > 0);
  assert.ok(
    playerBookings.body.every(
      (booking) => booking.customerEmail === 'demo@example.com',
    ),
  );
  assert.equal(ownBooking.status, 200);
  assert.equal(otherBooking.status, 404);
});

test('players cannot manage courts or mark their bookings completed', async () => {
  const playerToken = await login('demo@example.com', 'password123');
  const courtMutation = await request('/courts', {
    token: playerToken,
    method: 'POST',
    body: JSON.stringify({ name: 'Restricted court', sport: 'Tennis' }),
  });
  const completion = await request('/bookings/7/status', {
    token: playerToken,
    method: 'PATCH',
    body: JSON.stringify({ status: 'completed' }),
  });

  assert.equal(courtMutation.status, 403);
  assert.equal(completion.status, 403);
});

test('players cannot transfer bookings by changing court or customer email', async () => {
  const playerToken = await login('demo@example.com', 'password123');
  const update = await request('/bookings/7', {
    token: playerToken,
    method: 'PUT',
    body: JSON.stringify({
      courtId: 1,
      customerEmail: 'someone@example.com',
    }),
  });

  assert.equal(update.status, 200);
  assert.equal(update.body.courtId, 3);
  assert.equal(update.body.customerEmail, 'demo@example.com');
});

test('admins can see all bookings while public court discovery stays open', async () => {
  const adminToken = await login('admin@example.com', 'admin123');
  const allBookings = await request('/bookings', { token: adminToken });
  const courts = await request('/courts');

  assert.equal(allBookings.status, 200);
  assert.ok(allBookings.body.length > 2);
  assert.equal(courts.status, 200);
});

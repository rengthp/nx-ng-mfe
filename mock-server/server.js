const express = require('express');
const cors = require('cors');
const crypto = require('node:crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const TOKEN_SECRET =
  process.env.MOCK_JWT_SECRET || 'playo-local-mock-secret-change-me';
const TOKEN_TTL_SECONDS = 60 * 60;

app.use(cors());
app.use(express.json());

const demoAccounts = [
  {
    id: 1,
    name: 'Playo Admin',
    email: 'admin@example.com',
    password: 'admin123',
    role: 'admin',
  },
  {
    id: 2,
    name: 'Demo Player',
    email: 'demo@example.com',
    password: 'password123',
    role: 'user',
  },
];

const encodeTokenPart = (value) =>
  Buffer.from(JSON.stringify(value)).toString('base64url');

const signToken = (claims) => {
  const header = encodeTokenPart({ alg: 'HS256', typ: 'JWT' });
  const payload = encodeTokenPart(claims);
  const signature = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(`${header}.${payload}`)
    .digest('base64url');
  return `${header}.${payload}.${signature}`;
};

const verifyToken = (token) => {
  const [headerPart, payloadPart, signaturePart, extraPart] = token.split('.');
  if (!headerPart || !payloadPart || !signaturePart || extraPart) {
    return null;
  }

  const unsignedToken = `${headerPart}.${payloadPart}`;
  const expectedSignature = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(unsignedToken)
    .digest();
  const suppliedSignature = Buffer.from(signaturePart, 'base64url');
  if (
    suppliedSignature.length !== expectedSignature.length ||
    !crypto.timingSafeEqual(suppliedSignature, expectedSignature)
  ) {
    return null;
  }

  try {
    const header = JSON.parse(
      Buffer.from(headerPart, 'base64url').toString('utf8'),
    );
    const claims = JSON.parse(
      Buffer.from(payloadPart, 'base64url').toString('utf8'),
    );
    if (
      header.alg !== 'HS256' ||
      typeof claims.email !== 'string' ||
      !['admin', 'user'].includes(claims.role) ||
      !Number.isFinite(claims.exp) ||
      claims.exp <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return claims;
  } catch {
    return null;
  }
};

const authenticate = (req, res, next) => {
  const authorization = req.get('authorization') || '';
  const match = authorization.match(/^Bearer ([^\s]+)$/i);
  const claims = match && verifyToken(match[1]);
  if (!claims) {
    return res.status(401).json({ error: 'A valid bearer token is required' });
  }
  req.auth = claims;
  next();
};

const requireAdmin = (req, res, next) => {
  if (req.auth?.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access is required' });
  }
  next();
};

const isUpcomingBooking = (booking) => {
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const currentTime = `${String(now.getUTCHours()).padStart(2, '0')}:${String(
    now.getUTCMinutes(),
  ).padStart(2, '0')}`;
  return (
    booking.date > today ||
    (booking.date === today && booking.startTime > currentTime)
  );
};

const isBookingOwner = (req, booking) =>
  req.auth?.role === 'admin' ||
  booking.customerEmail?.toLowerCase() === req.auth?.email?.toLowerCase();

app.post('/api/auth/login', (req, res) => {
  const email = String(req.body?.email || '')
    .trim()
    .toLowerCase();
  const account = demoAccounts.find(
    (candidate) =>
      candidate.email === email && candidate.password === req.body?.password,
  );
  if (!account) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const issuedAt = Math.floor(Date.now() / 1000);
  const token = signToken({
    sub: String(account.id),
    email: account.email,
    name: account.name,
    role: account.role,
    iat: issuedAt,
    exp: issuedAt + TOKEN_TTL_SECONDS,
  });
  res.json({
    token,
    user: {
      id: account.id,
      name: account.name,
      email: account.email,
      role: account.role,
    },
  });
});

// In-memory "database"
let users = [
  { id: 1, name: 'John Doe', email: 'john@example.com' },
  { id: 2, name: 'Jane Smith', email: 'jane@example.com' },
];

// GET all users
app.get('/api/users', authenticate, requireAdmin, (req, res) => {
  res.json(users);
});

// GET a single user
app.get('/api/users/:id', authenticate, requireAdmin, (req, res) => {
  const user = users.find((u) => u.id === Number(req.params.id));
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

// CREATE a user
app.post('/api/users', authenticate, requireAdmin, (req, res) => {
  const { name, email } = req.body;
  if (!name || !email) {
    return res.status(400).json({ error: 'name and email are required' });
  }
  const newUser = { id: users.length + 1, name, email };
  users.push(newUser);
  res.status(201).json(newUser);
});

// UPDATE a user
app.put('/api/users/:id', authenticate, requireAdmin, (req, res) => {
  const user = users.find((u) => u.id === Number(req.params.id));
  if (!user) return res.status(404).json({ error: 'User not found' });
  Object.assign(user, req.body);
  res.json(user);
});

// DELETE a user
app.delete('/api/users/:id', authenticate, requireAdmin, (req, res) => {
  const index = users.findIndex((u) => u.id === Number(req.params.id));
  if (index === -1) return res.status(404).json({ error: 'User not found' });
  const [deleted] = users.splice(index, 1);
  res.json(deleted);
});

// Simulate a slow or failing endpoint
app.get('/api/flaky', (req, res) => {
  if (Math.random() < 0.3) {
    return res.status(500).json({ error: 'Simulated server error' });
  }
  res.json({ message: 'It worked this time' });
});

/* ============================================================
   COURT BOOKING MANAGEMENT
   ============================================================ */

// In-memory data
let courts = [
  {
    id: 1,
    name: 'Court A',
    sport: 'Tennis',
    surface: 'Hard',
    hourlyRate: 25,
    active: true,
  },
  {
    id: 2,
    name: 'Court B',
    sport: 'Basketball',
    surface: 'Indoor',
    hourlyRate: 40,
    active: true,
  },
  {
    id: 3,
    name: 'Shuttle Arena - Court 1',
    sport: 'Badminton',
    surface: 'Synthetic',
    hourlyRate: 450,
    active: true,
  },
];

const dateAfterDays = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

let bookings = [
  {
    id: 1,
    courtId: 1,
    customerName: 'John Doe',
    customerEmail: 'john@example.com',
    date: dateAfterDays(1),
    startTime: '09:00',
    endTime: '10:00',
    status: 'confirmed',
    createdAt: new Date().toISOString(),
  },
  {
    id: 2,
    courtId: 2,
    customerName: 'Maya Chen',
    customerEmail: 'maya@example.com',
    date: dateAfterDays(1),
    startTime: '10:30',
    endTime: '12:00',
    status: 'confirmed',
    createdAt: new Date().toISOString(),
  },
  {
    id: 3,
    courtId: 1,
    customerName: 'Alex Morgan',
    customerEmail: 'alex@example.com',
    date: dateAfterDays(1),
    startTime: '14:00',
    endTime: '15:30',
    status: 'confirmed',
    createdAt: new Date().toISOString(),
  },
  {
    id: 4,
    courtId: 2,
    customerName: 'Sam Rivera',
    customerEmail: 'sam@example.com',
    date: dateAfterDays(1),
    startTime: '17:00',
    endTime: '18:00',
    status: 'cancelled',
    createdAt: new Date().toISOString(),
  },
  {
    id: 5,
    courtId: 1,
    customerName: 'Taylor Kim',
    customerEmail: 'taylor@example.com',
    date: dateAfterDays(2),
    startTime: '11:00',
    endTime: '12:00',
    status: 'confirmed',
    createdAt: new Date().toISOString(),
  },
  {
    id: 6,
    courtId: 2,
    customerName: 'Jordan Lee',
    customerEmail: 'jordan@example.com',
    date: dateAfterDays(2),
    startTime: '16:00',
    endTime: '17:30',
    status: 'confirmed',
    createdAt: new Date().toISOString(),
  },
  {
    id: 7,
    courtId: 3,
    customerName: 'Demo Player',
    customerEmail: 'demo@example.com',
    customerPhone: null,
    date: dateAfterDays(1),
    startTime: '10:00',
    endTime: '11:00',
    status: 'confirmed',
    createdAt: new Date().toISOString(),
  },
  {
    id: 8,
    courtId: 3,
    customerName: 'Demo Player',
    customerEmail: 'demo@example.com',
    customerPhone: null,
    date: dateAfterDays(5),
    startTime: '10:00',
    endTime: '11:00',
    status: 'confirmed',
    createdAt: new Date().toISOString(),
  },
];

let nextCourtId = 4;
let nextBookingId = 9;

// Helpers
const timeToMinutes = (time) => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

const isValidTime = (time) => /^([01]\d|2[0-3]):[0-5]\d$/.test(time);

const isValidDate = (date) => /^\d{4}-\d{2}-\d{2}$/.test(date);

const findCourt = (id) => courts.find((court) => court.id === Number(id));

const hasBookingConflict = (
  courtId,
  date,
  startTime,
  endTime,
  ignoreBookingId = null,
) => {
  return bookings.some((booking) => {
    if (booking.id === ignoreBookingId) return false;
    if (booking.courtId !== Number(courtId)) return false;
    if (booking.date !== date) return false;
    if (booking.status === 'cancelled') return false;

    // Overlap check: existing start < new end AND existing end > new start
    return (
      timeToMinutes(booking.startTime) < timeToMinutes(endTime) &&
      timeToMinutes(booking.endTime) > timeToMinutes(startTime)
    );
  });
};

/* ---------------- COURT ROUTES ---------------- */

// GET all courts
app.get('/api/courts', (req, res) => {
  res.json(courts);
});

// GET a single court
app.get('/api/courts/:id', (req, res) => {
  const court = findCourt(req.params.id);
  if (!court) return res.status(404).json({ error: 'Court not found' });
  res.json(court);
});

// CREATE a court
app.post('/api/courts', authenticate, requireAdmin, (req, res) => {
  const { name, sport, surface, hourlyRate } = req.body;

  if (!name || !sport) {
    return res.status(400).json({ error: 'name and sport are required' });
  }

  const court = {
    id: nextCourtId++,
    name,
    sport,
    surface: surface || 'Unknown',
    hourlyRate: Number(hourlyRate) || 0,
    active: true,
  };

  courts.push(court);
  res.status(201).json(court);
});

// UPDATE a court
app.put('/api/courts/:id', authenticate, requireAdmin, (req, res) => {
  const court = findCourt(req.params.id);
  if (!court) return res.status(404).json({ error: 'Court not found' });

  Object.assign(court, req.body, { id: court.id });
  res.json(court);
});

// DELETE a court
app.delete('/api/courts/:id', authenticate, requireAdmin, (req, res) => {
  const index = courts.findIndex((court) => court.id === Number(req.params.id));
  if (index === -1) return res.status(404).json({ error: 'Court not found' });

  const hasActiveBookings = bookings.some(
    (booking) =>
      booking.courtId === Number(req.params.id) &&
      booking.status === 'confirmed',
  );

  if (hasActiveBookings) {
    return res.status(409).json({
      error: 'Cannot delete a court with confirmed bookings',
    });
  }

  const [deleted] = courts.splice(index, 1);
  res.json(deleted);
});

// GET availability for a court on a given date
// Example: /api/courts/1/availability?date=2026-12-15
app.get('/api/courts/:id/availability', (req, res) => {
  const court = findCourt(req.params.id);
  if (!court) return res.status(404).json({ error: 'Court not found' });

  const { date } = req.query;
  if (!date || !isValidDate(date)) {
    return res
      .status(400)
      .json({ error: 'A valid date (YYYY-MM-DD) is required' });
  }

  const openHour = 8;
  const closeHour = 22;

  const slots = [];
  for (let hour = openHour; hour < closeHour; hour++) {
    const startTime = `${String(hour).padStart(2, '0')}:00`;
    const endTime = `${String(hour + 1).padStart(2, '0')}:00`;

    const booked = hasBookingConflict(court.id, date, startTime, endTime);

    slots.push({
      startTime,
      endTime,
      available: !booked,
    });
  }

  res.json({ courtId: court.id, date, slots });
});

/* ---------------- BOOKING ROUTES ---------------- */

// GET bookings, optionally filtered
// Example: /api/bookings?date=2026-12-15&courtId=1&status=confirmed
app.get('/api/bookings', authenticate, (req, res) => {
  let result =
    req.auth.role === 'admin'
      ? [...bookings]
      : bookings.filter((booking) => isBookingOwner(req, booking));

  if (req.query.date) {
    result = result.filter((booking) => booking.date === req.query.date);
  }

  if (req.query.courtId) {
    result = result.filter(
      (booking) => booking.courtId === Number(req.query.courtId),
    );
  }

  if (req.query.status) {
    result = result.filter((booking) => booking.status === req.query.status);
  }

  res.json(result);
});

// GET a single booking
app.get('/api/bookings/:id', authenticate, (req, res) => {
  const booking = bookings.find((item) => item.id === Number(req.params.id));
  if (!booking || !isBookingOwner(req, booking)) {
    return res.status(404).json({ error: 'Booking not found' });
  }
  res.json(booking);
});

// CREATE a booking
app.post('/api/bookings', (req, res) => {
  const {
    courtId,
    customerName,
    customerPhone,
    customerEmail,
    date,
    startTime,
    endTime,
  } = req.body;

  if (!courtId || !customerName || !date || !startTime || !endTime) {
    return res.status(400).json({
      error: 'courtId, customerName, date, startTime, and endTime are required',
    });
  }

  if (!findCourt(courtId)) {
    return res.status(404).json({ error: 'Court not found' });
  }

  if (!isValidDate(date)) {
    return res.status(400).json({ error: 'date must be in YYYY-MM-DD format' });
  }

  if (!isValidTime(startTime) || !isValidTime(endTime)) {
    return res.status(400).json({ error: 'Times must be in HH:MM format' });
  }

  if (timeToMinutes(startTime) >= timeToMinutes(endTime)) {
    return res.status(400).json({ error: 'startTime must be before endTime' });
  }

  if (hasBookingConflict(courtId, date, startTime, endTime)) {
    return res.status(409).json({
      error: 'This court is already booked during that time',
    });
  }

  const booking = {
    id: nextBookingId++,
    courtId: Number(courtId),
    customerName,
    customerPhone: customerPhone || null,
    customerEmail: customerEmail || null,
    date,
    startTime,
    endTime,
    status: 'confirmed',
    createdAt: new Date().toISOString(),
  };

  bookings.push(booking);
  res.status(201).json(booking);
});

// UPDATE or reschedule a booking
app.put('/api/bookings/:id', authenticate, (req, res) => {
  const booking = bookings.find((item) => item.id === Number(req.params.id));
  if (!booking || !isBookingOwner(req, booking)) {
    return res.status(404).json({ error: 'Booking not found' });
  }

  if (
    req.auth.role !== 'admin' &&
    (booking.status !== 'confirmed' || !isUpcomingBooking(booking))
  ) {
    return res.status(403).json({ error: 'This booking cannot be edited' });
  }

  const nextCourtId =
    req.auth.role === 'admin'
      ? (req.body.courtId ?? booking.courtId)
      : booking.courtId;
  const nextDate = req.body.date ?? booking.date;
  const nextStart = req.body.startTime ?? booking.startTime;
  const nextEnd = req.body.endTime ?? booking.endTime;

  if (!findCourt(nextCourtId)) {
    return res.status(404).json({ error: 'Court not found' });
  }

  if (!isValidDate(nextDate)) {
    return res.status(400).json({ error: 'date must be in YYYY-MM-DD format' });
  }

  if (!isValidTime(nextStart) || !isValidTime(nextEnd)) {
    return res.status(400).json({ error: 'Times must be in HH:MM format' });
  }

  if (timeToMinutes(nextStart) >= timeToMinutes(nextEnd)) {
    return res.status(400).json({ error: 'startTime must be before endTime' });
  }

  if (
    req.auth.role !== 'admin' &&
    !isUpcomingBooking({ date: nextDate, startTime: nextStart })
  ) {
    return res.status(400).json({ error: 'Booking must remain in the future' });
  }

  if (
    hasBookingConflict(nextCourtId, nextDate, nextStart, nextEnd, booking.id)
  ) {
    return res.status(409).json({
      error: 'This court is already booked during that time',
    });
  }

  const updates =
    req.auth.role === 'admin'
      ? req.body
      : Object.fromEntries(
          ['customerName', 'customerPhone', 'date', 'startTime', 'endTime']
            .filter((key) => Object.hasOwn(req.body, key))
            .map((key) => [key, req.body[key]]),
        );
  Object.assign(booking, updates, {
    id: booking.id,
    courtId: Number(nextCourtId),
    date: nextDate,
    startTime: nextStart,
    endTime: nextEnd,
  });

  res.json(booking);
});

// UPDATE booking status
// Allowed values: confirmed, cancelled, completed
app.patch('/api/bookings/:id/status', authenticate, (req, res) => {
  const booking = bookings.find((item) => item.id === Number(req.params.id));
  if (!booking || !isBookingOwner(req, booking)) {
    return res.status(404).json({ error: 'Booking not found' });
  }

  const { status } = req.body;
  const allowedStatuses = ['confirmed', 'cancelled', 'completed'];

  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({
      error: `status must be one of: ${allowedStatuses.join(', ')}`,
    });
  }

  if (
    req.auth.role !== 'admin' &&
    (status !== 'cancelled' ||
      booking.status !== 'confirmed' ||
      !isUpcomingBooking(booking))
  ) {
    return res.status(403).json({ error: 'This booking status cannot be set' });
  }

  booking.status = status;
  res.json(booking);
});

// DELETE a booking
app.delete('/api/bookings/:id', authenticate, requireAdmin, (req, res) => {
  const index = bookings.findIndex((item) => item.id === Number(req.params.id));
  if (index === -1) return res.status(404).json({ error: 'Booking not found' });

  const [deleted] = bookings.splice(index, 1);
  res.json(deleted);
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Mock server running at http://localhost:${PORT}`);
  });
}

module.exports = { app, signToken, verifyToken };

const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// In-memory "database"
let users = [
  { id: 1, name: 'John Doe', email: 'john@example.com' },
  { id: 2, name: 'Jane Smith', email: 'jane@example.com' }
];

// GET all users
app.get('/api/users', (req, res) => {
  res.json(users);
});

// GET a single user
app.get('/api/users/:id', (req, res) => {
  const user = users.find(u => u.id === Number(req.params.id));
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

// CREATE a user
app.post('/api/users', (req, res) => {
  const { name, email } = req.body;
  if (!name || !email) {
    return res.status(400).json({ error: 'name and email are required' });
  }
  const newUser = { id: users.length + 1, name, email };
  users.push(newUser);
  res.status(201).json(newUser);
});

// UPDATE a user
app.put('/api/users/:id', (req, res) => {
  const user = users.find(u => u.id === Number(req.params.id));
  if (!user) return res.status(404).json({ error: 'User not found' });
  Object.assign(user, req.body);
  res.json(user);
});

// DELETE a user
app.delete('/api/users/:id', (req, res) => {
  const index = users.findIndex(u => u.id === Number(req.params.id));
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
  { id: 1, name: 'Court A', sport: 'Tennis', surface: 'Hard', hourlyRate: 25, active: true },
  { id: 2, name: 'Court B', sport: 'Basketball', surface: 'Indoor', hourlyRate: 40, active: true },
  { id: 3, name: 'Shuttle Arena - Court 1', sport: 'Badminton', surface: 'Synthetic', hourlyRate: 450, active: true }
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

const isValidDate = (date) =>
  /^\d{4}-\d{2}-\d{2}$/.test(date);

const findCourt = (id) =>
  courts.find((court) => court.id === Number(id));

const hasBookingConflict = (courtId, date, startTime, endTime, ignoreBookingId = null) => {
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
app.post('/api/courts', (req, res) => {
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
    active: true
  };

  courts.push(court);
  res.status(201).json(court);
});

// UPDATE a court
app.put('/api/courts/:id', (req, res) => {
  const court = findCourt(req.params.id);
  if (!court) return res.status(404).json({ error: 'Court not found' });

  Object.assign(court, req.body, { id: court.id });
  res.json(court);
});

// DELETE a court
app.delete('/api/courts/:id', (req, res) => {
  const index = courts.findIndex((court) => court.id === Number(req.params.id));
  if (index === -1) return res.status(404).json({ error: 'Court not found' });

  const hasActiveBookings = bookings.some(
    (booking) =>
      booking.courtId === Number(req.params.id) &&
      booking.status === 'confirmed'
  );

  if (hasActiveBookings) {
    return res.status(409).json({
      error: 'Cannot delete a court with confirmed bookings'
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
    return res.status(400).json({ error: 'A valid date (YYYY-MM-DD) is required' });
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
      available: !booked
    });
  }

  res.json({ courtId: court.id, date, slots });
});

/* ---------------- BOOKING ROUTES ---------------- */

// GET bookings, optionally filtered
// Example: /api/bookings?date=2026-12-15&courtId=1&status=confirmed
app.get('/api/bookings', (req, res) => {
  let result = [...bookings];

  if (req.query.date) {
    result = result.filter((booking) => booking.date === req.query.date);
  }

  if (req.query.courtId) {
    result = result.filter(
      (booking) => booking.courtId === Number(req.query.courtId)
    );
  }

  if (req.query.status) {
    result = result.filter((booking) => booking.status === req.query.status);
  }

  res.json(result);
});

// GET a single booking
app.get('/api/bookings/:id', (req, res) => {
  const booking = bookings.find((item) => item.id === Number(req.params.id));
  if (!booking) return res.status(404).json({ error: 'Booking not found' });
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
    endTime
  } = req.body;

  if (!courtId || !customerName || !date || !startTime || !endTime) {
    return res.status(400).json({
      error: 'courtId, customerName, date, startTime, and endTime are required'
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
      error: 'This court is already booked during that time'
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
    createdAt: new Date().toISOString()
  };

  bookings.push(booking);
  res.status(201).json(booking);
});

// UPDATE or reschedule a booking
app.put('/api/bookings/:id', (req, res) => {
  const booking = bookings.find((item) => item.id === Number(req.params.id));
  if (!booking) return res.status(404).json({ error: 'Booking not found' });

  const nextCourtId = req.body.courtId ?? booking.courtId;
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

  if (hasBookingConflict(nextCourtId, nextDate, nextStart, nextEnd, booking.id)) {
    return res.status(409).json({
      error: 'This court is already booked during that time'
    });
  }

  Object.assign(booking, req.body, {
    id: booking.id,
    courtId: Number(nextCourtId),
    date: nextDate,
    startTime: nextStart,
    endTime: nextEnd
  });

  res.json(booking);
});

// UPDATE booking status
// Allowed values: confirmed, cancelled, completed
app.patch('/api/bookings/:id/status', (req, res) => {
  const booking = bookings.find((item) => item.id === Number(req.params.id));
  if (!booking) return res.status(404).json({ error: 'Booking not found' });

  const { status } = req.body;
  const allowedStatuses = ['confirmed', 'cancelled', 'completed'];

  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({
      error: `status must be one of: ${allowedStatuses.join(', ')}`
    });
  }

  booking.status = status;
  res.json(booking);
});

// DELETE a booking
app.delete('/api/bookings/:id', (req, res) => {
  const index = bookings.findIndex((item) => item.id === Number(req.params.id));
  if (index === -1) return res.status(404).json({ error: 'Booking not found' });

  const [deleted] = bookings.splice(index, 1);
  res.json(deleted);
});

app.listen(PORT, () => {
  console.log(`Mock server running at http://localhost:${PORT}`);
});
// Punyakoti Holidays, Mysuru — website + admin panel
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const session = require('express-session');
const multer = require('multer');
const bcrypt = require('bcryptjs');
const { db, getSettings, uniqueSlug } = require('./db');
const resources = require('./resources');
const ICONS = require('./icons');

const app = express();
const PORT = process.env.PORT || 3000;
const UPLOAD_DIR = process.env.VERCEL ? '/tmp/punyakoti-uploads' : path.join(__dirname, 'public', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'SAMEORIGIN', 'Referrer-Policy': 'strict-origin-when-cross-origin' });
  next();
});
app.use(express.static(path.join(__dirname, 'public'), { maxAge: '7d' }));
if (process.env.VERCEL) app.use('/uploads', express.static(UPLOAD_DIR));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use(session({
  name: 'punyakoti.sid',
  secret: process.env.SESSION_SECRET || getOrCreateSecret(),
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 1000 * 60 * 60 * 8 },
}));

function getOrCreateSecret() {
  const row = db.prepare("SELECT value FROM settings WHERE key='_session_secret'").get();
  if (row) return row.value;
  const s = crypto.randomBytes(32).toString('hex');
  db.prepare("INSERT INTO settings (key, value) VALUES ('_session_secret', ?)").run(s);
  return s;
}

const digitsOnly = (p) => String(p || '').replace(/\D/g, '');
const waNumber = (p) => { const d = digitsOnly(p); return d.length === 10 ? '91' + d : d; };
const waLink = (num, text) => `https://wa.me/${digitsOnly(num)}${text ? '?text=' + encodeURIComponent(text) : ''}`;
const parseList = (j) => { try { const a = JSON.parse(j || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } };
const todayIST = () => new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
const fmtDate = (d) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '')) return d || '';
  const dt = new Date(d + 'T00:00:00Z');
  const p = (o) => dt.toLocaleDateString('en-IN', { timeZone: 'UTC', ...o });
  return `${p({ weekday: 'short' })}, ${p({ day: 'numeric' })} ${p({ month: 'short' })} ${p({ year: 'numeric' })}`;
};
const fmtTime = (t) => {
  if (!/^\d{2}:\d{2}$/.test(t || '')) return t || '';
  const [h, m] = t.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};
const lines = (t) => String(t || '').split(/\n+/).map((x) => x.trim()).filter(Boolean);
// "Morning: Chamundi Hills" → { when: 'Morning', what: 'Chamundi Hills' }
const step = (l) => { const m = /^([^:]{2,22}):\s*(.+)$/.exec(l); return m ? { when: m[1], what: m[2] } : { when: '', what: l }; };

app.use((req, res, next) => {
  const s = getSettings();
  res.locals.s = s;
  res.locals.path = req.path;
  res.locals.wa = (text) => waLink(s.whatsapp, text);
  res.locals.lines = lines;
  res.locals.step = step;
  res.locals.navServices = db.prepare('SELECT title, slug FROM services WHERE active=1 ORDER BY sort, id').all();
  res.locals.navTours = db.prepare('SELECT title, slug FROM tours WHERE active=1 ORDER BY sort, id').all();
  res.locals.year = new Date().getFullYear();
  res.locals.icon = (n) => ICONS[n] || ICONS.car;
  res.locals.isVideo = (f) => /\.(mp4|webm|mov)$/i.test(f || '');
  res.locals.isSvg = (f) => /\.svg$/i.test(f || '');
  res.locals.initial = (n) => String(n || '?').trim().charAt(0).toUpperCase();
  res.locals.parseList = parseList;
  res.locals.tel = (p) => String(p || '').replace(/[^\d+]/g, '');
  res.locals.mapsUrl = s.map_link || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.address || '')}`;
  res.locals.fmtDate = fmtDate;
  res.locals.fmtTime = fmtTime;
  res.locals.ist = (d) => d ? new Date(d.replace(' ', 'T') + 'Z').toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
  next();
});

// ---------- public site ----------
const TRIP_TYPES = ['Mysuru sightseeing', 'Tour package', 'Group / college / corporate trip', 'Vehicle hire (hourly / daily)',
  'Railway / airport transfer', 'Wedding / event'];
const MULTI_DAY = ['Tour package', 'Group / college / corporate trip', 'Vehicle hire (hourly / daily)', 'Wedding / event'];
const vehiclesActive = () => db.prepare('SELECT * FROM vehicles WHERE active=1 ORDER BY sort, id').all();
const toursActive = () => db.prepare('SELECT * FROM tours WHERE active=1 ORDER BY sort, id').all();
const reviewsActive = (n = 20) => db.prepare('SELECT * FROM reviews WHERE active=1 ORDER BY sort, id LIMIT ?').all(n);
const galleryActive = (featured) => db.prepare(`SELECT * FROM gallery WHERE active=1 AND image!='' ${featured ? 'AND is_featured=1' : ''} ORDER BY sort, id`).all();

app.get('/', (req, res) => {
  res.render('site/home', {
    title: null, TRIP_TYPES, today: todayIST(),
    vehicles: db.prepare('SELECT * FROM vehicles WHERE active=1 AND is_featured=1 ORDER BY sort, id').all(),
    allVehicles: vehiclesActive(), allTours: toursActive(),
    services: db.prepare('SELECT * FROM services WHERE active=1 ORDER BY sort, id').all(),
    tours: db.prepare('SELECT * FROM tours WHERE active=1 AND is_featured=1 ORDER BY sort, id LIMIT 6').all(),
    places: db.prepare('SELECT * FROM places WHERE active=1 AND is_featured=1 ORDER BY sort, id LIMIT 8').all(),
    gallery: galleryActive(true).slice(0, 5),
    reviews: reviewsActive(),
  });
});

app.get('/about', (req, res) => res.render('site/about', {
  title: 'About Us', reviews: reviewsActive(3), vehicles: vehiclesActive(), gallery: galleryActive(false).slice(0, 4),
}));

app.get('/fleet', (req, res) => {
  const vehicles = vehiclesActive();
  const types = [...new Set(vehicles.map((v) => v.type).filter(Boolean))];
  res.render('site/fleet', { title: 'Our Fleet', vehicles, types, current: types.includes(req.query.t) ? req.query.t : '' });
});
app.get('/fleet/:slug', (req, res, next) => {
  const v = db.prepare('SELECT * FROM vehicles WHERE slug=? AND active=1').get(req.params.slug);
  if (!v) return next();
  res.render('site/vehicle', {
    title: v.name, v, images: [v.image, ...parseList(v.images)].filter(Boolean), ogImage: v.image, metaDesc: v.description,
    others: db.prepare('SELECT * FROM vehicles WHERE active=1 AND id!=? ORDER BY sort, id LIMIT 3').all(v.id),
  });
});

app.get('/tours', (req, res) => res.render('site/tours', { title: 'Mysuru Tour Packages', tours: toursActive() }));
app.get('/tours/:slug', (req, res, next) => {
  const t = db.prepare('SELECT * FROM tours WHERE slug=? AND active=1').get(req.params.slug);
  if (!t) return next();
  res.render('site/tour', {
    title: t.title, t, vehicles: vehiclesActive(), metaDesc: t.summary, ogImage: t.image || undefined,
    more: db.prepare('SELECT * FROM tours WHERE active=1 AND id!=? ORDER BY sort, id LIMIT 3').all(t.id),
  });
});

app.get('/explore-mysuru', (req, res) => {
  const places = db.prepare('SELECT * FROM places WHERE active=1 ORDER BY sort, id').all();
  res.render('site/explore', {
    title: 'Explore Mysuru — Places to Visit', places, cats: [...new Set(places.map((p) => p.category).filter(Boolean))],
    tours: toursActive().slice(0, 3),
    metaDesc: 'Places to visit in and around Mysuru — Mysuru Palace, Chamundi Hills, Brindavan Gardens, Srirangapatna and more — with tips from Punyakoti Holidays.',
  });
});

app.get('/services', (req, res) => res.render('site/services', {
  title: 'Services', services: db.prepare('SELECT * FROM services WHERE active=1 ORDER BY sort, id').all(), vehicles: vehiclesActive(),
}));
app.get('/services/:slug', (req, res, next) => {
  const svc = db.prepare('SELECT * FROM services WHERE slug=? AND active=1').get(req.params.slug);
  if (!svc) return next();
  res.render('site/service', {
    title: svc.title, svc, metaDesc: svc.summary,
    others: db.prepare('SELECT * FROM services WHERE active=1 AND id!=? ORDER BY sort, id').all(svc.id),
    vehicles: vehiclesActive().slice(0, 3),
  });
});

app.get('/gallery', (req, res) => res.render('site/gallery', { title: 'Gallery', photos: galleryActive(false) }));

const bookLocals = (form, extra = {}) => ({
  title: 'Book a Trip', TRIP_TYPES, MULTI_DAY, today: todayIST(), vehicles: vehiclesActive(), tours: toursActive(), sent: null, error: null, form, ...extra,
});
app.get(['/book', '/contact'], (req, res) => {
  const q = req.query; const form = { kind: q.kind === 'enquiry' ? 'enquiry' : 'booking' };
  if (q.vehicle) { const v = db.prepare('SELECT name FROM vehicles WHERE slug=?').get(String(q.vehicle)); if (v) form.vehicle_pref = v.name; }
  if (q.tour) {
    const t = db.prepare('SELECT title FROM tours WHERE slug=?').get(String(q.tour));
    if (t) { form.tour_pref = t.title; form.trip_type = 'Tour package'; }
  }
  if (q.trip && TRIP_TYPES.includes(q.trip)) form.trip_type = q.trip;
  const sent = /^\d+$/.test(q.sent || '') ? q.sent : null;
  res.render('site/book', bookLocals(form, { sent }));
});

const hits = new Map();
const clean = (v, n) => String(v || '').trim().slice(0, n);
function readBookingForm(f) {
  const tour = clean(f.tour_pref, 160);
  return {
    kind: f.kind === 'enquiry' ? 'enquiry' : 'booking',
    name: clean(f.name, 100), phone: clean(f.phone, 20), email: clean(f.email, 120),
    trip_type: TRIP_TYPES.includes(f.trip_type) ? f.trip_type : (tour ? 'Tour package' : ''),
    tour_pref: tour,
    pickup: clean(f.pickup, 160), drop_loc: clean(f.drop_loc, 160),
    travel_date: /^\d{4}-\d{2}-\d{2}$/.test(f.travel_date || '') ? f.travel_date : '',
    travel_time: /^\d{2}:\d{2}$/.test(f.travel_time || '') ? f.travel_time : '',
    return_date: /^\d{4}-\d{2}-\d{2}$/.test(f.return_date || '') ? f.return_date : '',
    passengers: clean(f.passengers, 10).replace(/[^\d]/g, ''), vehicle_pref: clean(f.vehicle_pref, 120), message: clean(f.message, 2000),
  };
}
function validateBooking(form, { allowPast = false } = {}) {
  if (!form.name || !/^[+\d\s-]{7,20}$/.test(form.phone)) return 'Please enter your name and a valid phone number.';
  if (form.kind === 'booking') {
    if (!form.travel_date) return 'Please choose your travel date.';
    if (!allowPast && form.travel_date < todayIST()) return 'The travel date cannot be in the past.';
    if (form.return_date && form.return_date < form.travel_date) return 'The return date must be on or after the travel date.';
  }
  return null;
}
const insertBooking = db.prepare(`INSERT INTO bookings (kind, source, name, phone, email, trip_type, tour_pref, pickup, drop_loc, travel_date, travel_time, return_date, passengers, vehicle_pref, message)
  VALUES (@kind, @source, @name, @phone, @email, @trip_type, @tour_pref, @pickup, @drop_loc, @travel_date, @travel_time, @return_date, @passengers, @vehicle_pref, @message)`);

app.post(['/book', '/contact'], (req, res) => {
  const ip = req.ip; const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  const f = req.body || {};
  const form = readBookingForm(f);
  if (f.website) return res.redirect('/book?sent=0'); // honeypot
  let error = validateBooking(form);
  if (!error && recent.length >= 5) error = 'Too many requests. Please try again later or message us on WhatsApp.';
  if (error) return res.status(400).render('site/book', bookLocals(form, { error }));
  recent.push(now); hits.set(ip, recent);
  const id = insertBooking.run({ ...form, source: 'website' }).lastInsertRowid;
  res.redirect(`/book?sent=${id}#form`);
});

// ---------- admin ----------
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => cb(null, `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: 50 * 1024 * 1024, files: 40 },
  fileFilter: (req, file, cb) => {
    const ok = /^image\/(jpeg|png|webp|gif|avif)$/.test(file.mimetype) && /\.(jpe?g|png|webp|gif|avif)$/i.test(file.originalname);
    cb(ok ? null : new Error('Only photos (jpg, png, webp) are allowed.'), ok);
  },
});

const admin = express.Router();
admin.use((req, res, next) => {
  if (!req.session.csrf) req.session.csrf = crypto.randomBytes(24).toString('hex');
  res.locals.csrf = req.session.csrf;
  res.locals.user = req.session.user;
  res.locals.path = req.path;
  res.locals.flash = req.session.flash; delete req.session.flash;
  res.locals.resources = resources;
  res.locals.newCount = db.prepare("SELECT COUNT(*) c FROM bookings WHERE status='new'").get().c;
  next();
});
const back = (req) => {
  try { const u = new URL(req.get('Referer') || ''); if (u.host === req.get('host')) return u.pathname + u.search; } catch {}
  return '/admin';
};
const flash = (req, type, msg) => { req.session.flash = { type, msg }; };
const checkCsrf = (req, res, next) => {
  if (req.method === 'POST' && (req.body || {})._csrf !== req.session.csrf) return res.status(403).send('Invalid form token. Go back, refresh and try again.');
  next();
};
const requireAuth = (req, res, next) => (req.session.user ? next() : res.redirect('/admin/login'));

admin.get('/login', (req, res) => res.render('admin/login', { error: null }));
const loginFails = new Map();
admin.post('/login', checkCsrf, (req, res) => {
  const key = req.ip; const fails = (loginFails.get(key) || []).filter((t) => Date.now() - t < 15 * 60 * 1000);
  if (fails.length >= 8) return res.status(429).render('admin/login', { error: 'Too many attempts. Try again in 15 minutes.' });
  const u = db.prepare('SELECT * FROM users WHERE username=?').get(String(req.body.username || '').trim());
  if (!u || !bcrypt.compareSync(String(req.body.password || ''), u.password_hash)) {
    fails.push(Date.now()); loginFails.set(key, fails);
    return res.status(401).render('admin/login', { error: 'Incorrect username or password.' });
  }
  req.session.regenerate(() => { req.session.user = { id: u.id, username: u.username }; res.redirect('/admin'); });
});
admin.post('/logout', checkCsrf, (req, res) => req.session.destroy(() => res.redirect('/admin/login')));

admin.use(requireAuth);
admin.use((req, res, next) => {
  if (req.method !== 'POST') return next();
  if (req.is('multipart/form-data')) {
    return upload.any()(req, res, (err) => {
      if (err) { flash(req, 'error', err.message); return res.redirect(back(req)); }
      checkCsrf(req, res, next);
    });
  }
  checkCsrf(req, res, next);
});

const STATUSES = ['new', 'quoted', 'confirmed', 'completed', 'cancelled'];
const KINDS = { booking: 'Booking', enquiry: 'Enquiry' };
const bookingSql = 'SELECT b.*, v.name vehicle_name FROM bookings b LEFT JOIN vehicles v ON v.id=b.vehicle_id';
const tripLabel = (b) => b.tour_pref || [b.pickup, b.drop_loc].filter(Boolean).join(' → ') || b.trip_type || '—';

admin.get('/', (req, res) => {
  const t = todayIST();
  const count = (w, ...a) => db.prepare(`SELECT COUNT(*) c FROM bookings WHERE ${w}`).get(...a).c;
  const pipeline = Object.fromEntries(STATUSES.map((st) => [st, count('status=?', st)]));
  res.render('admin/dashboard', {
    stats: {
      newReq: pipeline.new,
      upcoming: count("status='confirmed' AND travel_date >= ?", t),
      unassigned: count("status='confirmed' AND travel_date >= ? AND driver_name=''", t),
      today: count("status='confirmed' AND travel_date = ?", t),
      month: count("created_at >= date('now','start of month')"),
      total: count('1=1'),
    },
    pipeline, STATUSES, KINDS, t, tripLabel,
    upcoming: db.prepare(`${bookingSql} WHERE b.status='confirmed' AND b.travel_date >= ? ORDER BY b.travel_date, b.travel_time LIMIT 8`).all(t),
    recent: db.prepare(`${bookingSql} ORDER BY b.id DESC LIMIT 8`).all(),
  });
});

admin.get('/bookings', (req, res) => {
  const { status = '', when = '', q = '' } = req.query; const t = todayIST();
  let sql = `${bookingSql} WHERE 1=1`; const a = [];
  if (STATUSES.includes(status)) { sql += ' AND b.status=?'; a.push(status); }
  if (when === 'upcoming') { sql += ' AND b.travel_date >= ?'; a.push(t); }
  if (when === 'today') { sql += ' AND b.travel_date = ?'; a.push(t); }
  if (when === 'past') { sql += " AND b.travel_date != '' AND b.travel_date < ?"; a.push(t); }
  if (when === 'enquiry') sql += " AND b.kind='enquiry'";
  if (q) { sql += ' AND (b.name LIKE ? OR b.phone LIKE ? OR b.pickup LIKE ? OR b.drop_loc LIKE ? OR b.tour_pref LIKE ? OR b.driver_name LIKE ? OR b.vehicle_number LIKE ?)'; a.push(...Array(7).fill(`%${q}%`)); }
  sql += when === 'upcoming' || when === 'today' ? ' ORDER BY b.travel_date, b.travel_time' : ' ORDER BY b.id DESC';
  res.render('admin/bookings', { rows: db.prepare(sql + ' LIMIT 500').all(...a), STATUSES, KINDS, f: { status, when, q }, t, tripLabel });
});
admin.get('/bookings.csv', (req, res) => {
  const rows = db.prepare(`${bookingSql} ORDER BY b.id DESC`).all();
  const cols = ['id', 'created_at', 'kind', 'source', 'status', 'name', 'phone', 'email', 'trip_type', 'tour_pref', 'pickup', 'drop_loc', 'travel_date', 'travel_time', 'return_date',
    'passengers', 'vehicle_pref', 'vehicle_name', 'vehicle_number', 'driver_name', 'driver_phone', 'fare_quoted', 'message', 'notes'];
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""').replace(/^[=+\-@]/, "'$&")}"`;
  res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="punyakoti-bookings.csv"' });
  res.send('﻿' + [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n'));
});

const tripForm = (res, form, extra = {}) => res.render('admin/booking-form', { form, TRIP_TYPES, vehicles: vehiclesActive(), tours: toursActive(), error: null, ...extra });
admin.get('/bookings/new', (req, res) => tripForm(res, { kind: 'booking' }));
admin.post('/bookings/new', (req, res) => {
  const form = readBookingForm(req.body);
  const error = validateBooking(form, { allowPast: true });
  if (error) return tripForm(res, form, { error });
  const id = insertBooking.run({ ...form, source: 'phone / walk-in' }).lastInsertRowid;
  flash(req, 'ok', `Booking #${id} created. Now set the fare, vehicle and driver.`);
  res.redirect(`/admin/bookings/${id}`);
});

function bookingMessages(b, s) {
  const trip = b.tour_pref || [b.trip_type, b.pickup && `from ${b.pickup}`, b.drop_loc && `to ${b.drop_loc}`].filter(Boolean).join(' ');
  const when = [fmtDate(b.travel_date), fmtTime(b.travel_time)].filter(Boolean).join(', ');
  const vehicle = [b.vehicle_name || b.vehicle_pref, b.vehicle_number].filter(Boolean).join(' – ');
  const L = (k, v) => (v ? `${k}: ${v}` : null);
  return {
    reply: `Hi ${b.name}, thank you for contacting ${s.business_name}!`,
    quote: [`Hi ${b.name}, thank you for your trip request with ${s.business_name}.`, '',
      L('Trip', trip), L('Pickup', b.tour_pref ? b.pickup : null), L('Date', when), L('Return', fmtDate(b.return_date)), L('Passengers', b.passengers),
      L('Vehicle', vehicle), L('Fare', b.fare_quoted), '',
      'Please reply YES to confirm your booking.'].filter((x) => x !== null).join('\n'),
    confirm: [`Booking confirmed ✅ — ${s.business_name}`, `Booking #${b.id}`, '',
      L('Trip', trip), L('Pickup', b.tour_pref ? b.pickup : null), L('Date', when), L('Return', fmtDate(b.return_date)), L('Vehicle', vehicle),
      L('Driver', [b.driver_name, b.driver_phone].filter(Boolean).join(' – ')), L('Fare', b.fare_quoted), '',
      `For any help call ${s.phone}. Have a happy journey!`].filter((x) => x !== null).join('\n'),
    driver: [`New trip — Booking #${b.id}`, L('Date', when), L('Return', fmtDate(b.return_date)), L('Tour', b.tour_pref), L('Pickup', b.pickup), L('Drop', b.drop_loc),
      L('Trip type', b.trip_type), L('Customer', `${b.name} – ${b.phone}`), L('Passengers', b.passengers), L('Vehicle', vehicle), L('Notes', b.message)]
      .filter((x) => x !== null).join('\n'),
  };
}

admin.get('/bookings/:id', (req, res, next) => {
  const b = db.prepare(`${bookingSql} WHERE b.id=?`).get(req.params.id);
  if (!b) return next();
  const m = bookingMessages(b, res.locals.s);
  res.render('admin/booking', {
    b, STATUSES, KINDS, vehicles: db.prepare('SELECT id, name FROM vehicles ORDER BY sort, id').all(), today: todayIST(),
    wa: { reply: waLink(waNumber(b.phone), m.reply), quote: waLink(waNumber(b.phone), m.quote), confirm: waLink(waNumber(b.phone), m.confirm),
      driver: b.driver_phone ? waLink(waNumber(b.driver_phone), m.driver) : null },
  });
});
admin.post('/bookings/:id', (req, res) => {
  const f = req.body;
  const status = STATUSES.includes(f.status) ? f.status : 'new';
  const vid = Number(f.vehicle_id) || null;
  const vehicleId = vid && db.prepare('SELECT 1 FROM vehicles WHERE id=?').get(vid) ? vid : null;
  db.prepare(`UPDATE bookings SET status=?, fare_quoted=?, vehicle_id=?, vehicle_number=?, driver_name=?, driver_phone=?, notes=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`)
    .run(status, clean(f.fare_quoted, 60), vehicleId, clean(f.vehicle_number, 30).toUpperCase(), clean(f.driver_name, 80), clean(f.driver_phone, 20), clean(f.notes, 5000), req.params.id);
  flash(req, 'ok', status === 'confirmed' ? 'Booking saved. Send the confirmation to the customer and trip details to the driver on WhatsApp.' : 'Booking saved.');
  res.redirect(`/admin/bookings/${req.params.id}`);
});
admin.get('/bookings/:id/edit', (req, res, next) => {
  const b = db.prepare('SELECT * FROM bookings WHERE id=?').get(req.params.id);
  if (!b) return next();
  tripForm(res, b, { id: b.id });
});
admin.post('/bookings/:id/edit', (req, res) => {
  const form = readBookingForm(req.body);
  const error = validateBooking(form, { allowPast: true });
  if (error) return tripForm(res, form, { error, id: req.params.id });
  db.prepare(`UPDATE bookings SET kind=@kind, name=@name, phone=@phone, email=@email, trip_type=@trip_type, tour_pref=@tour_pref, pickup=@pickup, drop_loc=@drop_loc,
    travel_date=@travel_date, travel_time=@travel_time, return_date=@return_date, passengers=@passengers, vehicle_pref=@vehicle_pref, message=@message,
    updated_at=CURRENT_TIMESTAMP WHERE id=@id`).run({ ...form, id: req.params.id });
  flash(req, 'ok', 'Trip details updated.');
  res.redirect(`/admin/bookings/${req.params.id}`);
});
admin.post('/bookings/:id/delete', (req, res) => {
  db.prepare('DELETE FROM bookings WHERE id=?').run(req.params.id);
  flash(req, 'ok', 'Booking deleted.');
  res.redirect('/admin/bookings');
});

const SETTINGS_GROUPS = require('./settings-schema');
admin.get('/settings', (req, res) => res.render('admin/settings', { groups: SETTINGS_GROUPS }));
admin.post('/settings', (req, res) => {
  const up = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value');
  const files = Object.fromEntries((req.files || []).map((f) => [f.fieldname, '/uploads/' + f.filename]));
  db.transaction(() => {
    for (const g of SETTINGS_GROUPS) for (const fld of g.fields) {
      if (files[fld.key]) up.run(fld.key, files[fld.key]);
      else if (req.body[`${fld.key}__clear`]) up.run(fld.key, '');
      else if (req.body[fld.key] !== undefined) up.run(fld.key, String(req.body[fld.key]).slice(0, 10000));
    }
  })();
  flash(req, 'ok', 'Website content saved.');
  res.redirect('/admin/settings');
});

admin.get('/password', (req, res) => res.render('admin/password', { error: null }));
admin.post('/password', (req, res) => {
  const u = db.prepare('SELECT * FROM users WHERE id=?').get(req.session.user.id);
  const { current, next: nw, confirm } = req.body;
  let error = null;
  if (!bcrypt.compareSync(String(current || ''), u.password_hash)) error = 'Current password is incorrect.';
  else if (String(nw || '').length < 8) error = 'New password must be at least 8 characters.';
  else if (nw !== confirm) error = 'New passwords do not match.';
  if (error) return res.render('admin/password', { error });
  db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(bcrypt.hashSync(nw, 10), u.id);
  flash(req, 'ok', 'Password changed.');
  res.redirect('/admin');
});

// generic CRUD
for (const [key, R] of Object.entries(resources)) {
  const optionsFor = () => {
    const o = {};
    for (const f of R.fields) if (f.type === 'select') o[f.name] = (f.options || []).map((x) => ({ value: x, label: x }));
    return o;
  };
  admin.get(`/${key}`, (req, res) => res.render('admin/list', { key, R, rows: db.prepare(R.listSql).all() }));
  admin.get(`/${key}/new`, (req, res) => res.render('admin/form', { key, R, row: { ...R.defaults }, options: optionsFor() }));
  admin.get(`/${key}/:id`, (req, res, next) => {
    const row = db.prepare(`SELECT * FROM ${R.table} WHERE id=?`).get(req.params.id);
    if (!row) return next();
    res.render('admin/form', { key, R, row, options: optionsFor() });
  });
  admin.post(`/${key}{/:id}`, (req, res) => {
    const id = req.params.id ? Number(req.params.id) : null;
    const existing = id ? db.prepare(`SELECT * FROM ${R.table} WHERE id=?`).get(id) : {};
    if (id && !existing) return res.redirect(`/admin/${key}`);
    const byField = {};
    for (const f of req.files || []) (byField[f.fieldname] ||= []).push(f);
    const asArray = (v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]);
    const data = {};
    for (const f of R.fields) {
      const v = req.body[f.name];
      if (f.type === 'checkbox') data[f.name] = v ? 1 : 0;
      else if (f.type === 'number') data[f.name] = Number(v) || 0;
      else if (f.type === 'select') data[f.name] = (f.options || []).includes(v) ? v : (f.options || [''])[0];
      else if (f.type === 'file') {
        if (byField[f.name]) data[f.name] = '/uploads/' + byField[f.name][0].filename;
        else if (req.body[`${f.name}__clear`]) data[f.name] = '';
        else data[f.name] = existing[f.name] ?? '';
      } else if (f.type === 'files') {
        const remove = new Set(asArray(req.body[`${f.name}__remove`]));
        const kept = parseList(existing[f.name]).filter((p) => !remove.has(p));
        data[f.name] = JSON.stringify([...kept, ...(byField[f.name] || []).map((x) => '/uploads/' + x.filename)]);
      } else data[f.name] = String(v ?? '').slice(0, 10000);
    }
    if (R.required) for (const r of R.required) if (!data[r]) {
      flash(req, 'error', `${R.fields.find((x) => x.name === r).label} is required.`);
      return res.redirect(back(req));
    }
    if (key === 'reviews') data.rating = Math.max(1, Math.min(5, data.rating || 5));
    if (R.slugFrom) data.slug = uniqueSlug(R.table, data[R.slugFrom], id);
    const cols = Object.keys(data);
    if (id) db.prepare(`UPDATE ${R.table} SET ${cols.map((c) => `${c}=@${c}`).join(', ')} WHERE id=@__id`).run({ ...data, __id: id });
    else db.prepare(`INSERT INTO ${R.table} (${cols.join(',')}) VALUES (${cols.map((c) => '@' + c).join(',')})`).run(data);
    flash(req, 'ok', `${R.singular} saved.`);
    res.redirect(`/admin/${key}`);
  });
  admin.post(`/${key}/:id/delete`, (req, res) => {
    db.prepare(`DELETE FROM ${R.table} WHERE id=?`).run(req.params.id);
    flash(req, 'ok', `${R.singular} deleted.`);
    res.redirect(`/admin/${key}`);
  });
  admin.post(`/${key}/:id/toggle`, (req, res) => {
    db.prepare(`UPDATE ${R.table} SET active = 1 - active WHERE id=?`).run(req.params.id);
    res.redirect(`/admin/${key}`);
  });
}

app.use('/admin', admin);
app.use((req, res) => res.status(404).render('site/404', { title: 'Page not found' }));
app.use((err, req, res, next) => { console.error(err); res.status(500).send('Something went wrong.'); });

if (!process.env.VERCEL) {
  app.listen(PORT, () => console.log(`Punyakoti Holidays running on http://localhost:${PORT}  (admin: /admin)`));
}
module.exports = app;

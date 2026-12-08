// SQLite database: schema + first-run seed data for Punyakoti Holidays, Mysuru.
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');

// Vercel's filesystem is read-only except /tmp (and /tmp is wiped between instances).
const DATA_DIR = process.env.DATA_DIR || (process.env.VERCEL ? '/tmp/punyakoti-data' : path.join(__dirname, 'data'));
fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new Database(path.join(DATA_DIR, 'punyakoti.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, username TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE IF NOT EXISTS vehicles (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, slug TEXT UNIQUE NOT NULL, type TEXT DEFAULT '',
  seats TEXT DEFAULT '', ac TEXT DEFAULT 'AC', models TEXT DEFAULT '', ideal_for TEXT DEFAULT '',
  description TEXT DEFAULT '', features TEXT DEFAULT '', rate_km TEXT DEFAULT '', rate_day TEXT DEFAULT '',
  image TEXT DEFAULT '', images TEXT DEFAULT '[]',
  is_featured INTEGER DEFAULT 1, active INTEGER DEFAULT 1, sort INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS services (
  id INTEGER PRIMARY KEY, title TEXT NOT NULL, slug TEXT UNIQUE NOT NULL, icon TEXT DEFAULT 'car', summary TEXT DEFAULT '',
  description TEXT DEFAULT '', points TEXT DEFAULT '', image TEXT DEFAULT '', starting_price TEXT DEFAULT '',
  sort INTEGER DEFAULT 0, active INTEGER DEFAULT 1
);
CREATE TABLE IF NOT EXISTS tours (
  id INTEGER PRIMARY KEY, title TEXT NOT NULL, slug TEXT UNIQUE NOT NULL, badge TEXT DEFAULT '',
  duration TEXT DEFAULT '', distance TEXT DEFAULT '', summary TEXT DEFAULT '', description TEXT DEFAULT '',
  places TEXT DEFAULT '', itinerary TEXT DEFAULT '', best_for TEXT DEFAULT '', price TEXT DEFAULT '',
  image TEXT DEFAULT '', is_featured INTEGER DEFAULT 1, active INTEGER DEFAULT 1, sort INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS places (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, slug TEXT UNIQUE NOT NULL, category TEXT DEFAULT 'Heritage',
  distance TEXT DEFAULT '', time_needed TEXT DEFAULT '', description TEXT DEFAULT '', tip TEXT DEFAULT '',
  image TEXT DEFAULT '', is_featured INTEGER DEFAULT 1, active INTEGER DEFAULT 1, sort INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS gallery (
  id INTEGER PRIMARY KEY, image TEXT NOT NULL DEFAULT '', caption TEXT DEFAULT '', is_featured INTEGER DEFAULT 1,
  active INTEGER DEFAULT 1, sort INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, rating INTEGER DEFAULT 5, text TEXT NOT NULL, active INTEGER DEFAULT 1, sort INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY, kind TEXT DEFAULT 'booking', source TEXT DEFAULT 'website',
  name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT DEFAULT '',
  trip_type TEXT DEFAULT '', tour_pref TEXT DEFAULT '', pickup TEXT DEFAULT '', drop_loc TEXT DEFAULT '',
  travel_date TEXT DEFAULT '', travel_time TEXT DEFAULT '', return_date TEXT DEFAULT '', passengers TEXT DEFAULT '',
  vehicle_pref TEXT DEFAULT '', message TEXT DEFAULT '',
  status TEXT DEFAULT 'new', fare_quoted TEXT DEFAULT '',
  vehicle_id INTEGER REFERENCES vehicles(id) ON DELETE SET NULL, vehicle_number TEXT DEFAULT '',
  driver_name TEXT DEFAULT '', driver_phone TEXT DEFAULT '', notes TEXT DEFAULT '',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
`);

const DEFAULT_SETTINGS = {
  business_name: 'Punyakoti Holidays',
  tagline: 'Mysuru Tours, Bus, Tempo Traveller & Car Hire',
  slogan: 'Travel Beyond Boundaries',
  hero_title: 'Explore Mysuru together. Travel Beyond Boundaries.',
  hero_subtitle: 'Mysuru sightseeing, temple trails and group holidays in our own luxury coach, tempo traveller and cars — clean vehicles and friendly, experienced drivers who make every trip easy.',
  hero_image: '/media/photos/bus-day.jpg',
  hero_image2: '/media/photos/traveller.jpg',
  hero_image3: '/media/photos/group-forest.jpg',
  about_title: 'A Mysuru travel company that treats you like family',
  about_text: 'Punyakoti Holidays is a Mysuru-based tour and travel company in Sriramapura, Ayodhya Nagar. We run our own Punyakoti-branded luxury coach, tempo traveller and cars, so every trip is planned, driven and looked after by our own team.\n\nFrom a one-day Mysuru city tour to temple trails, college trips, corporate outings and family holidays, we plan the route with you, suggest the right vehicle for your group and share a clear fare before you travel. Our travellers remember the clean vehicles, the punctual, cooperative drivers and a journey that simply felt easy.',
  phone: '+91 70269 96674',
  phone2: '',
  whatsapp: '917026996674',
  email: '',
  address: '21, Shatrugna Maarga, Sriramapura 2nd Stage, Ayodhya Nagar, Mysuru, Karnataka 570034',
  hours: '',
  map_link: 'https://www.google.com/maps/place/Punyakoti+Holidays/@12.2694586,76.6269964,17z/data=!3m1!4b1!4m6!3m5!1s0x3baf659d18915775:0xf6c3325f0075610d!8m2!3d12.2694586!4d76.6295767!16s%2Fg%2F11zfbbsmh1',
  map_embed: '12.2694586,76.6295767',
  google_rating: '',
  google_reviews: '',
  instagram: '',
  facebook: '',
  youtube: '',
  announcement: 'Planning a Mysuru trip or a group tour? Get a quick fare on WhatsApp.',
};

function seed() {
  const ins = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
  for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) ins.run(k, v);

  if (!db.prepare('SELECT 1 FROM users').get()) {
    db.prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)')
      .run(process.env.ADMIN_USER || 'admin', bcrypt.hashSync(process.env.ADMIN_PASSWORD || 'punyakoti@123', 10));
  }
  if (db.prepare('SELECT COUNT(*) c FROM vehicles').get().c) return;

  const P = (n) => `/media/photos/${n}.jpg`;
  // Seat counts are estimates from the photos — confirm with the client.
  const vehicles = [
    ['Punyakoti Luxury Coach', 'Bus', '30+ seats', 'AC', 'Punyakoti-branded luxury coach', 'College & school trips, corporate outings, weddings, large family groups',
      'Our own Punyakoti luxury coach is built for big groups — the whole class, office team or wedding party travels together in comfort. Spacious seating, a big luggage hold and our signature lighting make even a long day of sightseeing feel like part of the holiday.',
      'Comfortable, roomy seating\nLarge luggage space\nMusic system & ambient lighting\nExperienced coach driver', P('bus-day'), [P('bus-night'), P('group-bus')]],
    ['Tempo Traveller', 'Tempo Traveller', '12–17 seats', 'AC', 'Force Traveller (Punyakoti)', 'Family tours, friends’ trips, pilgrimages, hill-station holidays',
      'Our tempo traveller is the favourite for families and friends — everyone stays together, there is room for luggage, and the high roof and big windows make it perfect for sightseeing around Mysuru and the hills.',
      'Push-back seats\nHigh roof & big windows\nRoom for luggage\nFriendly, experienced driver', P('traveller'), [P('group-forest')]],
    ['Cars (Sedan & SUV)', 'Car', '4–7 + driver', 'AC', 'Sedan or SUV, depending on availability', 'Couples, small families, railway & airport transfers',
      'Clean, air-conditioned cars with a professional driver — ideal for couples and small families exploring Mysuru, temple visits, and pickups or drops at the railway station and airport.',
      'Clean, well-kept cars\nSedan for up to 4, SUV for up to 7\nPunctual, experienced drivers\nLocal and outstation trips', '/img/vehicles/suv.svg', []],
  ];
  const vIns = db.prepare(`INSERT INTO vehicles (name, slug, type, seats, ac, models, ideal_for, description, features, image, images, sort)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`);
  vehicles.forEach((v, i) => vIns.run(v[0], slugify(v[0]), v[1], v[2], v[3], v[4], v[5], v[6], v[7], v[8], JSON.stringify(v[9]), i));

  const services = [
    ['Mysuru Sightseeing Tours', 'map', 'Palace, Chamundi Hills, Brindavan Gardens and more — planned the local way.',
      'See the best of Mysuru without the planning. Our drivers know the city well — the order to visit places so you wait less, the best time for the Palace and Brindavan Gardens, and good places to eat along the way. Choose a ready-made tour or tell us what you want to see.',
      'Full-day and half-day city tours\nSrirangapatna, KRS & Ranganathittu\nPickup from your hotel, home or the station\nCar, tempo traveller or coach for any group size'],
    ['Group & Family Tours', 'users', 'One vehicle, the whole group — family trips, reunions and friends’ getaways.',
      'Travelling as a big family or group of friends? Our tempo traveller and luxury coach keep everyone together, with space for luggage and a driver who makes the day easy for elders and children alike.',
      'Tempo traveller for 12–17 people\nLuxury coach for larger groups\nFlexible stops for meals and shopping\nSingle- and multi-day trips from Mysuru'],
    ['College & Corporate Trips', 'bus', 'Educational tours, industrial visits, team outings and offsites.',
      'We regularly move college groups and office teams. Share the plan and headcount, and we will suggest the right coach, a sensible timetable and a clear fare for the whole trip.',
      'Luxury coach for large groups\nOne point of contact for the organiser\nOn-time departures and returns\nDay trips and multi-day tours'],
    ['Wedding & Event Transport', 'heart', 'Guest pickups and venue shuttles for weddings and functions.',
      'Make your wedding or family function stress-free. We arrange guest pickups from the station and hotels, shuttles between venues and transport for the whole family on the big day.',
      'Coach, tempo traveller and cars together\nStation and hotel pickups for guests\nVenue-to-venue shuttles\nOne team managing every vehicle'],
    ['Vehicle Hire with Driver', 'car', 'Coach, tempo traveller or car — by the hour, day or trip.',
      'Need a vehicle for a few hours, a full day or several days? Hire our coach, tempo traveller or car with an experienced driver, for local use in Mysuru or for trips outside the city.',
      'Hourly, daily and trip-based hire\nLocal and outstation use\nClean, well-maintained vehicles\nClear fares before you travel'],
    ['Railway & Airport Transfers', 'plane', 'Mysuru Junction, Mysuru Airport and Bengaluru airport.',
      'Arriving in or leaving Mysuru? We pick you up from Mysuru Railway Station, Mysuru Airport or Kempegowda International Airport, Bengaluru, and drop you at your hotel or home — early-morning and late-night trips included.',
      'Mysuru Railway Station pickups\nMysuru & Bengaluru airport transfers\nGroup transfers in the tempo traveller\nEarly-morning and late-night trips'],
  ];
  const sIns = db.prepare('INSERT INTO services (title, slug, icon, summary, description, points, sort) VALUES (?,?,?,?,?,?,?)');
  services.forEach((s, i) => sIns.run(s[0], slugify(s[0]), s[1], s[2], s[3], s[4], i));

  // Distances and times are approximate road figures from Mysuru.
  const tours = [
    ['Mysuru City Sightseeing', 'Most popular', 'Full day', 'Approx. 60–80 km',
      'The best of Mysuru in one comfortable day — hills, palaces and the musical fountain.',
      'Chamundi Hills & Nandi statue\nMysuru Palace\nSt. Philomena’s Cathedral\nJaganmohan Palace Art Gallery\nMysuru Zoo\nBrindavan Gardens (evening)',
      'Morning: Chamundi Hills, Chamundeshwari Temple and the Nandi statue\nLate morning: Mysuru Palace\nAfternoon: St. Philomena’s Cathedral, the art gallery or the zoo\nEvening: Brindavan Gardens and the musical fountain at KRS',
      'First-time visitors, families'],
    ['Srirangapatna, Ranganathittu & KRS', '', 'Half day', 'Approx. 50 km round trip',
      'Island-town temples, Tipu Sultan’s history, river birds and the Brindavan fountains.',
      'Sri Ranganathaswamy Temple\nDaria Daulat Bagh (Tipu’s Summer Palace)\nRanganathittu Bird Sanctuary\nKRS Dam & Brindavan Gardens',
      'Afternoon: Srirangapatna — Ranganathaswamy Temple and Daria Daulat Bagh\nRanganathittu Bird Sanctuary — boat ride among the birds\nEvening: KRS Dam and the Brindavan Gardens fountain show',
      'Short stays, history lovers'],
    ['Mysuru Temple Trail', '', 'Full day', 'Approx. 150 km round trip',
      'Ancient temples around Mysuru — Hoysala carvings, sand-covered shrines and holy rivers.',
      'Chamundeshwari Temple\nNanjangud Srikanteshwara Temple\nTalakadu temples\nSomanathapura Chennakeshava Temple',
      'Early morning: Chamundeshwari Temple on Chamundi Hills\nNanjangud Srikanteshwara Temple on the Kapila river\nTalakadu — temples among the sand dunes by the Kaveri\nSomanathapura Chennakeshava Temple, a Hoysala masterpiece',
      'Pilgrims, elders, families'],
    ['Mysuru Heritage & Nature', 'Weekend', '2 days / 1 night', 'Approx. 130 km',
      'See Mysuru properly, without rushing — palaces and city sights on day one, river, birds and gardens on day two.',
      'Mysuru Palace\nChamundi Hills\nKaranji Lake & Mysuru Zoo\nDevaraja Market\nSrirangapatna\nRanganathittu Bird Sanctuary\nBrindavan Gardens',
      'Day 1: Chamundi Hills, Mysuru Palace, Karanji Lake, Mysuru Zoo and Devaraja Market (palace illumination on Sundays & holidays)\nDay 2: Srirangapatna, Ranganathittu Bird Sanctuary, KRS Dam and Brindavan Gardens',
      'Families, couples, weekend visitors'],
    ['Coorg from Mysuru', '', '1–2 days', 'Approx. 120 km each way',
      'Coffee estates, waterfalls and misty viewpoints — a favourite group getaway from Mysuru.',
      'Bylakuppe Golden Temple\nDubare Elephant Camp\nAbbey Falls\nRaja’s Seat\nCoffee plantations',
      'Morning: drive from Mysuru, stop at the Bylakuppe Golden Temple\nDubare Elephant Camp on the Kaveri\nAfternoon: Abbey Falls and Madikeri town\nEvening: sunset at Raja’s Seat (stay overnight for a 2-day trip)',
      'Friends, families, college groups'],
    ['Ooty via Bandipur', '', '2 days / 1 night', 'Approx. 125 km each way',
      'A forest drive through Bandipur and Mudumalai to the Nilgiris — tea gardens, lakes and cool air.',
      'Bandipur forest drive\nOoty Lake & Botanical Garden\nDoddabetta Peak\nTea gardens & tea factory\nPykara Lake & falls',
      'Day 1: Mysuru → Bandipur → Ooty; Botanical Garden and Ooty Lake\nDay 2: Doddabetta Peak, tea factory and Pykara; back in Mysuru by evening',
      'Groups, families, couples'],
  ];
  const tIns = db.prepare(`INSERT INTO tours (title, slug, badge, duration, distance, summary, places, itinerary, best_for, sort) VALUES (?,?,?,?,?,?,?,?,?,?)`);
  tours.forEach((t, i) => tIns.run(t[0], slugify(t[0]), t[1], t[2], t[3], t[4], t[5], t[6], t[7], i));

  // Explore Mysuru — places covered on our tours. Distances are approximate, from Mysuru city centre.
  const places = [
    ['Mysuru Palace', 'Heritage', 'City centre', '2–3 hours',
      'The magnificent Amba Vilas Palace, seat of the Wadiyar kings — carved doors, stained glass, the grand Durbar Hall and the golden throne shown during Dasara.',
      'The palace lights up with nearly a lakh bulbs on Sunday and public-holiday evenings.'],
    ['Chamundi Hills', 'Temple', 'Approx. 13 km', '1–2 hours',
      'Hilltop home of the Chamundeshwari Temple, with sweeping views over the city and the giant monolithic Nandi statue on the way up.',
      'Go early in the morning to avoid the queues and enjoy the cool breeze.'],
    ['Brindavan Gardens & KRS Dam', 'Nature', 'Approx. 20 km', '2–3 hours',
      'Terraced gardens below the Krishna Raja Sagara dam, famous for the colourful musical fountain show in the evening.',
      'Arrive by late afternoon and stay for the evening fountain show.'],
    ['Mysuru Zoo', 'Family', 'City', '2–3 hours',
      'Sri Chamarajendra Zoological Gardens — one of India’s oldest and best-kept zoos, loved by children and adults alike.',
      'The zoo is closed on Tuesdays.'],
    ['St. Philomena’s Cathedral', 'Heritage', 'City', '30–45 minutes',
      'A towering neo-Gothic cathedral with twin spires and beautiful stained-glass windows.', ''],
    ['Jaganmohan Palace Art Gallery', 'Heritage', 'City centre', '1 hour',
      'A royal palace turned art gallery, home to paintings by Raja Ravi Varma and a rich collection of royal artefacts.', ''],
    ['Karanji Lake', 'Nature', 'City', '1 hour',
      'A peaceful lake beside the zoo with a walk-through aviary, butterfly park and boating.', ''],
    ['Devaraja Market', 'Family', 'City centre', '1 hour',
      'Mysuru’s colourful old market — jasmine and flowers, fruits, kumkum, sandalwood and Mysore Pak.',
      'Best in the evening, when the market is at its liveliest.'],
    ['Srirangapatna', 'Heritage', 'Approx. 16 km', '2–3 hours',
      'Island town on the Kaveri with the Sri Ranganathaswamy Temple, Tipu Sultan’s Daria Daulat Bagh summer palace and old fort walls.', ''],
    ['Ranganathittu Bird Sanctuary', 'Nature', 'Approx. 19 km', '1–2 hours',
      'River islands full of painted storks, pelicans, egrets and basking crocodiles — best seen on a short boat ride.',
      'Mornings and late afternoons are best for birdwatching.'],
    ['Somanathapura Temple', 'Temple', 'Approx. 35 km', '1 hour',
      'The star-shaped Chennakeshava Temple, one of the finest examples of Hoysala stone carving.', ''],
    ['Talakadu', 'Temple', 'Approx. 45 km', '2 hours',
      'Temples half-buried in sand dunes on the banks of the Kaveri, full of legend.', ''],
    ['Nanjangud', 'Temple', 'Approx. 25 km', '1–2 hours',
      'The Srikanteshwara Temple on the Kapila river — one of Karnataka’s best-known temple towns.', ''],
  ];
  const plIns = db.prepare('INSERT INTO places (name, slug, category, distance, time_needed, description, tip, sort) VALUES (?,?,?,?,?,?,?,?)');
  places.forEach((p, i) => plIns.run(p[0], slugify(p[0]), p[1], p[2], p[3], p[4], p[5], i));

  const gIns = db.prepare('INSERT INTO gallery (image, caption, sort) VALUES (?,?,?)');
  [
    [P('group-bus'), 'Happy travellers with the Punyakoti coach'],
    [P('bus-night'), 'Our luxury coach, ready for a night journey'],
    [P('group-forest'), 'A friends’ trip in our tempo traveller'],
    [P('bus-day'), 'The Punyakoti luxury coach'],
    [P('traveller'), 'Tempo traveller on a hill road'],
  ].forEach((g, i) => gIns.run(g[0], g[1], i));

  // Genuine Google reviews, copied from the screenshots the client provided.
  const rev = db.prepare('INSERT INTO reviews (name, rating, text, sort) VALUES (?,?,?,?)');
  [
    ['Sanjana Basavanna', 5, 'One of the best travel experiences I’ve had! Punyakoti Holidays provided excellent service and made our journey comfortable and enjoyable. The vehicle was neat and comfortable, and the driver was very cooperative and professional. Thank you for making our trip so memorable. Definitely worth recommending!'],
    ['Sneha M', 5, 'Excellent service by Punyakoti Holidays! Very comfortable journey, clean vehicle, friendly service, and a professional driver. Everything was perfectly organized. Had a wonderful experience and would definitely choose them again. Highly recommended!'],
    ['Umesh M', 5, 'A very nice experience, I would completely recommend them for a nice family trip. Mr Madhu is absolutely amazing.'],
    ['Suma Suma', 5, 'Excellent experience with Punyakoti Holidays! We rented their car for our trip, the vehicle was very clean and the drivers were very experienced and punctual. We travelled safely and comfortably from the start to the end of the trip.'],
  ].forEach((r, i) => rev.run(r[0], r[1], r[2], i));
}

function slugify(s) {
  return String(s).toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim()
    .replace(/[\s_-]+/g, '-').replace(/^-+|-+$/g, '') || 'item';
}
function uniqueSlug(table, base, excludeId) {
  let slug = slugify(base), n = 1;
  const q = db.prepare(`SELECT id FROM ${table} WHERE slug = ? AND id != ?`);
  while (q.get(slug, excludeId || 0)) slug = `${slugify(base)}-${++n}`;
  return slug;
}
function getSettings() {
  const out = {};
  for (const r of db.prepare('SELECT key, value FROM settings').all()) out[r.key] = r.value;
  return out;
}

seed();
module.exports = { db, getSettings, slugify, uniqueSlug, DEFAULT_SETTINGS };

# Punyakoti Holidays, Mysuru — Website + Admin Panel

Built by Lichi Digital (Advanced package, the private transport website package).
Node.js + Express + SQLite, server-rendered (fast, SEO-friendly). "Sky & sage" theme taken from the client's logo
(sky blue, sage/forest green, marigold accent) with the handwritten slogan *Travel Beyond Boundaries*.

## Run locally
```bash
npm install
PORT=3016 npm start      # http://localhost:3016   admin: http://localhost:3016/admin
```
Default admin login: **admin / punyakoti@123**. Change it in *Admin → Change Password*,
or set `ADMIN_USER` / `ADMIN_PASSWORD` before the first start. On Vercel, always set `ADMIN_PASSWORD`.

## What's included
**Public site** — built around Mysuru as the single base for every trip
- **Home:** hero with the client's own coach and tempo traveller photos, a "Plan your trip" quick-quote bar,
  why choose us, tour packages, Explore Mysuru (places), fleet, services, trip gallery, how it works,
  about, genuine Google reviews and a call/WhatsApp banner.
- **Tour Packages:** Mysuru City Sightseeing, Srirangapatna–Ranganathittu–KRS, Mysuru Temple Trail,
  Mysuru Heritage & Nature (2 days), Coorg from Mysuru and Ooty via Bandipur. Each tour page has a
  trip plan (timeline), places covered, a vehicle picker and Book / WhatsApp buttons.
- **Explore Mysuru:** 13 places in and around Mysuru (palace, Chamundi Hills, Brindavan Gardens, zoo,
  Srirangapatna, Ranganathittu, Somanathapura, Talakadu, Nanjangud…) with distance, time needed and
  driver tips, filterable by Heritage / Temple / Nature / Family.
- **Our Fleet:** Punyakoti Luxury Coach, Tempo Traveller and Cars (Sedan & SUV), each with its own page and photos.
- **Services:** Mysuru sightseeing, group & family tours, college & corporate trips, wedding & event
  transport, vehicle hire with driver, railway & airport transfers.
- **Gallery, About, Book a Trip / Contact** (trip type, tour package, pickup, dates, travellers, vehicle, Google Map).
- **On every page:** a floating WhatsApp button, and a sticky Call / WhatsApp / Book bar on phones.

**Admin panel (`/admin`)**
- **Dashboard:** new requests, trips today, upcoming confirmed trips, confirmed trips without a driver,
  and the booking pipeline.
- **Bookings & Enquiries:** status tracking (New → Quoted → Confirmed → Completed / Cancelled), the tour
  package asked for, fare, **vehicle, vehicle number and driver assignment**, notes, filters, search and CSV export.
- **One-tap WhatsApp messages:** reply, fare quote, booking confirmation, and trip details to the driver.
- **New Booking:** record phone and walk-in bookings.
- **Content management:** Tour Packages, Explore Mysuru (places), Fleet, Services, Gallery, Reviews and
  Website Content (add, edit, hide, delete, photos).
- **Change Password.**

## Before going live: confirm with the client
- **Fleet seat counts are estimates from the photos:** coach "30+ seats", tempo traveller "12–17 seats",
  cars "4–7 + driver". Confirm the exact numbers, AC / non-AC, and how many of each vehicle they have.
- **Cars:** a review mentions renting their car, but no car photo was provided — the Cars card uses an
  illustration until they send a photo. Confirm which car models they run.
- **Vehicle features** (push-back seats, music system, etc.) are typical for these vehicles — confirm.
- **Fares:** every vehicle and tour shows "Call for fare" / "Get a quote" until prices are entered.
- **Tours & places:** distances and times are approximate. Confirm which tours they run most, and
  whether they want Coorg / Ooty listed (the photos suggest hill-station trips).
- **WhatsApp:** set to the phone number (7026996674). Confirm this number uses WhatsApp.
- **Not provided yet:** office hours, email, Google rating and review count, and social links.
  These stay hidden until filled in.
- **Reviews:** 4 genuine 5-star Google reviews copied from the client's screenshots. Suma Suma's review was
  cut off in the screenshot ("…without … More"); it is shown up to the last complete sentence. A fifth
  review (Shashikumar) had no visible text and was left out. Never add made-up reviews.
- **People in photos:** two photos show customer groups (used in the hero, gallery and About). They came
  from the client — confirm they have the travellers' permission to use them on the website.

## Photos
`public/media/photos/` holds the client's photos (bus-day, bus-night, traveller, group-bus, group-forest),
lightly sharpened and compressed. The logo emblem was cut from the logo image with its background removed
(`public/img/logo-emblem.png`). Ask for original full-size photos, interior shots and a car photo.

## Deploying
Same as any Node app (Render, Railway or a VPS):
```bash
NODE_ENV=production SESSION_SECRET=<random> ADMIN_PASSWORD=<password> npm start
```
Persist `data/` and `public/uploads/`.

On Vercel the site runs (Express preset, root `./`), with the database and uploads in `/tmp`. However,
bookings, admin changes and uploaded photos are **not** kept there — they are lost whenever the instance
restarts. For a fully working admin on Vercel, move the DB to Turso/Postgres and uploads to Vercel Blob,
or host on Render/Railway/VPS where it works unchanged.
Env vars: `NODE_ENV=production`, `SESSION_SECRET`, `ADMIN_PASSWORD`.


# Desi Finder Portal

A Next.js portal for the Indian community with live **Google Places** (groceries, restaurants, temples, travel agents, service providers) and **Eventbrite** live events. Distances shown in **miles**. Includes local contacts tile (utilities, trash pickup, fire & police non-emergency).

## Tech
- Next.js 15 + React 18
- API routes: `/api/places`, `/api/events-live`, `/api/deals`, `/api/events`, `/api/local`
- Styling: simple CSS (`styles/globals.css`)
- No server-side secrets exposed to the browser (Eventbrite token is used in the server route only).

## Quick Start (Local)

```bash
npm i
cp .env.example .env.local
# open .env.local and set real values:
# GOOGLE_PLACES_API_KEY=your-google-places-key
# USE_PLACES=true
# NEXT_PUBLIC_DEFAULT_LAT=33.1507
# NEXT_PUBLIC_DEFAULT_LNG=-96.8236
# (optional)
# EVENTBRITE_TOKEN=your-eventbrite-token
# EVENTS_WITHIN_KM=80

npm run dev
# http://localhost:3000
```

## Deploy to Vercel

1. Push this repo to GitHub:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Desi Finder Portal"
   git branch -M main
   git remote add origin https://github.com/<your-username>/desi-finder.git
   git push -u origin main
   ```
2. Go to https://vercel.com → **New Project** → Import your repo.
3. Add **Environment Variables** (same keys as `.env.local`).
4. Deploy. You’ll get a URL like `https://your-app.vercel.app`.

### Connect GoDaddy domain
- In Vercel → Project → **Settings → Domains** → add `yourdomain.com`.
- Vercel shows DNS records (usually a **CNAME** to `cname.vercel-dns.com`).
- In GoDaddy → **My Products → DNS** → update records to match Vercel.
- Wait for propagation; HTTPS is auto-provisioned.

## Customize
- **Deals**: `data/deals.json`
- **Events (curated)**: `data/events.json` (keep empty to rely on Eventbrite)
- **Local contacts**: `data/local.json`
- **Search defaults & alt keywords**: `pages/index.tsx` (`fetchCategory`/`tryKeywords`)
- **Distance units**: already in **miles** (Earth radius 3959 in `haversine`)

## Routes
- `/` — Home: Deals, Events, Trending, Nearby (Groceries/Restaurants/Temples/Travel), Service Providers, Local Contacts
- `/browse` — Live search with geolocation, clickable names (website → Google Maps fallback)

## Notes
- The Places API fetches details (website/phone) for top results to enrich links.
- If location permission is denied, app falls back to `NEXT_PUBLIC_DEFAULT_LAT/LNG`.
- Do **not** call Eventbrite from the browser. Use the provided `/api/events-live` route.

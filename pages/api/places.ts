import type { NextApiRequest, NextApiResponse } from 'next';

const USE_PLACES = process.env.USE_PLACES === 'true';
const GOOGLE_KEY = process.env.GOOGLE_PLACES_API_KEY;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const { lat, lng, q = 'indian', radius = '5000' } = req.query as Record<string,string>;
  if (!USE_PLACES || !GOOGLE_KEY) return res.status(200).json({ places: [], note: 'Live places disabled or key missing' });
  if (!lat || !lng) return res.status(400).json({ error: 'lat and lng are required' });
  try {
    const url = new URL('https://maps.googleapis.com/maps/api/place/nearbysearch/json');
    url.searchParams.set('key', GOOGLE_KEY);
    url.searchParams.set('location', `${lat},${lng}`);
    url.searchParams.set('radius', radius);
    url.searchParams.set('keyword', q);
    const r = await fetch(url.toString());
    const data = await r.json();
    if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
      return res.status(200).json({ places: [], note: `Places API: ${data.status}${data.error_message ? ' — ' + data.error_message : ''}` });
    }
    const base = (data.results||[]).map((p:any)=>({
      id: p.place_id, name: p.name, category: p.types?.[0]||'Place',
      address: p.vicinity || p.formatted_address,
      lat: p.geometry?.location?.lat, lng: p.geometry?.location?.lng,
      rating: p.rating, userRatingsTotal: p.user_ratings_total
    }));
    // details for top 6 (website/phone)
    const out:any[]=[];
    for (const pl of base.slice(0,6)) {
      try {
        const durl = new URL('https://maps.googleapis.com/maps/api/place/details/json');
        durl.searchParams.set('key', GOOGLE_KEY);
        durl.searchParams.set('place_id', pl.id);
        durl.searchParams.set('fields', 'website,formatted_phone_number');
        const d = await fetch(durl.toString()).then(r=>r.json());
        out.push({ ...pl, website: d?.result?.website, phone: d?.result?.formatted_phone_number });
      } catch { out.push(pl); }
    }
    return res.status(200).json({ places: out.length?out:base, note: data.status });
  } catch(e:any) {
    return res.status(200).json({ places: [], note: `Error: ${e?.message||e}` });
  }
}

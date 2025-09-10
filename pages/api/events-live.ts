import type { NextApiRequest, NextApiResponse } from 'next';
const TOKEN = process.env.EVENTBRITE_TOKEN;
const WITHIN_KM = Number(process.env.EVENTS_WITHIN_KM || 80);

type LiveEvent = { id: string; title: string; date?: string; venue?: string; price?: string; link: string; };

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  if (!TOKEN) return res.status(200).json({ items: [], note: 'EVENTBRITE_TOKEN missing' });

  const { lat, lng, q = 'indian community' } = req.query as Record<string, string>;
  if (!lat || !lng) return res.status(400).json({ error: 'lat and lng are required' });

  try {
    const url = new URL('https://www.eventbriteapi.com/v3/events/search/');
    url.searchParams.set('q', q);
    url.searchParams.set('location.latitude', lat);
    url.searchParams.set('location.longitude', lng);
    url.searchParams.set('location.within', `${WITHIN_KM}km`);
    url.searchParams.set('expand', 'venue,logo');
    url.searchParams.set('sort_by', 'date');
    const r = await fetch(url.toString(), { headers: { 'Authorization': `Bearer ${TOKEN}` } });
    const data = await r.json();
    if (!r.ok) return res.status(200).json({ items: [], note: `Eventbrite: ${data?.error_description || r.statusText}` });
    const items: LiveEvent[] = (data?.events || []).map((ev: any) => {
      const start = ev?.start?.local || ev?.start?.utc || '';
      const venueName = ev?.venue?.name ? `${ev.venue.name}${ev?.venue?.address?.city ? ', ' + ev.venue.address.city : ''}` : (ev?.venue?.address?.city || '');
      const price = ev?.is_free ? 'Free' : (ev?.ticket_availability?.minimum_ticket_price?.display || '');
      return { id: String(ev.id), title: ev.name?.text || 'Untitled Event', date: start ? new Date(start).toLocaleString() : undefined, venue: venueName, price, link: ev.url || '#' };
    });
    return res.status(200).json({ items, note: `ok (${items.length})` });
  } catch (e: any) {
    return res.status(200).json({ items: [], note: `Error: ${e?.message || e}` });
  }
}

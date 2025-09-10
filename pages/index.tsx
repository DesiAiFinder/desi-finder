import Header from '../components/Header';
import Link from 'next/link';
import { useEffect, useState } from 'react';

type Place = { id:string; name:string; lat?:number; lng?:number; rating?:number; userRatingsTotal?:number; distanceKm?:number; website?:string; };

function haversine(a:{lat:number,lng:number}, b:{lat:number,lng:number}){
  const R=3959; const dLat=(b.lat-a.lat)*Math.PI/180; const dLng=(b.lng-a.lng)*Math.PI/180;
  const la1=a.lat*Math.PI/180; const la2=b.lat*Math.PI/180;
  const x=Math.sin(dLat/2)**2 + Math.cos(la1)*Math.cos(la2)*Math.sin(dLng/2)**2;
  return 2*R*Math.asin(Math.sqrt(x));
}

export default function Home(){
  const DEFAULT_LAT = Number(process.env.NEXT_PUBLIC_DEFAULT_LAT || 0);
  const DEFAULT_LNG = Number(process.env.NEXT_PUBLIC_DEFAULT_LNG || 0);
  const [q,setQ]=useState('');
  const [deals,setDeals]=useState<any[]>([]);
  const [events,setEvents]=useState<any[]>([]);
  const [coords,setCoords]=useState<{lat:number,lng:number}|null>(null);
  const [note,setNote]=useState('');
  const [groceries,setGroceries]=useState<Place[]>([]);
  const [restaurants,setRestaurants]=useState<Place[]>([]);
  const [temples,setTemples]=useState<Place[]>([]);
  const [travel,setTravel]=useState<Place[]>([]);
  const [serviceProviders,setServiceProviders]=useState<Place[]>([]);
  const [localInfo,setLocalInfo]=useState<any>(null);

  useEffect(()=>{
    if('geolocation' in navigator){
      navigator.geolocation.getCurrentPosition(
        pos=>setCoords({lat:pos.coords.latitude,lng:pos.coords.longitude}),
        _=>setCoords({lat:DEFAULT_LAT,lng:DEFAULT_LNG}),
        {enableHighAccuracy:true,timeout:8000}
      );
    } else { setCoords({lat:DEFAULT_LAT,lng:DEFAULT_LNG}); }
  },[]);

  useEffect(()=>{
    const load = async () => {
      const d = await fetch('/api/deals').then(r=>r.json()).catch(()=>({items:[]}));
      const e = await fetch('/api/events').then(r=>r.json()).catch(()=>({items:[]}));
      setDeals(d.items||[]); setEvents(e.items||[]);
    };
    load();
  },[]);

  // Live Eventbrite merge
  useEffect(()=>{
    const run = async () => {
      if(!coords) return;
      const params = new URLSearchParams({lat:String(coords.lat), lng:String(coords.lng), q:'indian community'});
      const r = await fetch('/api/events-live?'+params.toString()).then(r=>r.json()).catch(()=>({items:[], note:'fetch-error'}));
      if (Array.isArray(r.items) && r.items.length) {
        const key = (x:any)=> (x.link || x.title || '').toLowerCase();
        const merged = [...events];
        r.items.forEach((ev:any)=>{ if (!merged.find(m => key(m) === key(ev))) merged.push(ev); });
        setEvents(merged);
      }
    };
    run();
  }, [coords]); // eslint-disable-line

  async function fetchCategory(keyword:string){
    if(!coords) return [];
    const tryKeywords = (kw:string)=> [kw, ...(kw==='travel agent' ? ['travel agency','visa service','tour operator'] : kw==='hindu temple' ? ['temple','mandir'] : kw==='indian grocery' ? ['indian supermarket','desi grocery'] : kw==='indian restaurant' ? ['south indian restaurant','biryani','tandoori'] : kw==='service providers' ? ['handyman','electrician','lawn care','plumber'] : [])];
    const seen = new Set<string>(); let out:any[] = [];
    for (const k of tryKeywords(keyword)) {
      const params = new URLSearchParams({lat:String(coords.lat),lng:String(coords.lng),q:k});
      params.set('radius','10000');
      const r = await fetch('/api/places?'+params.toString()).then(r=>r.json()).catch(()=>({places:[],note:'fetch-error'}));
      const items = (r.places||[]);
      for (const p of items) {
        const id = String(p.id||p.name);
        if (!seen.has(id)) { seen.add(id); out.push(p); }
      }
      if (r.note && !note) setNote(r.note);
      if (out.length >= 8) break;
    }
    const withDist=out.map((p:any)=> (typeof p.lat==='number'&&typeof p.lng==='number') ? {...p,distanceKm:haversine(coords,{lat:p.lat,lng:p.lng})}:p);
    withDist.sort((a:any,b:any)=>(a.distanceKm||Infinity)-(b.distanceKm||Infinity));
    return withDist.slice(0,5);
  }

  useEffect(()=>{
    const run = async ()=>{
      if(!coords) return;
      const [g,r,t,tr] = await Promise.all([
        fetchCategory('indian grocery'),
        fetchCategory('indian restaurant'),
        fetchCategory('hindu temple'),
        fetchCategory('travel agent')
      ]);
      setGroceries(g); setRestaurants(r); setTemples(t); setTravel(tr);
    };
    run();
  },[coords]);

  const promptLinks = [
    {text:'I need event center nearby for 100‑member party', href:'/browse?q=event%20center'},
    {text:'Find me a good travel deal from Dallas to Delhi', href:'/browse?q=travel%20agent'}
  ];

  const submitSearch=(e:any)=>{
    e.preventDefault();
    const target = '/browse' + (q?`?q=${encodeURIComponent(q)}`:'');
    window.location.href = target;
  };

  const NearbyCard = ({title,items,href}:{title:string;items:Place[];href:string}) => (
    <div className="card nearbyList">
      <h3>{title} <Link className="badge" href={href}>View more</Link></h3>
      {items.length? (
        <ul>
          {items.map(p=>(
            <li key={p.id} style={{margin:'6px 0'}}>
              {(() => {
                const href = (p as any).website || ((p as any).lat && (p as any).lng ? `https://www.google.com/maps/search/?api=1&query=${(p as any).lat},${(p as any).lng}` : '#');
                return (<a href={href} target="_blank" rel="noreferrer"><strong>{p.name}</strong></a>);
              })()}
              {typeof p.distanceKm==='number'&&isFinite(p.distanceKm)&&<> — {p.distanceKm.toFixed(1)} mi</>}
              {typeof p.rating==='number'&&<> — ⭐ {p.rating} ({p.userRatingsTotal||0})</>}
            </li>
          ))}
        </ul>
      ) : <p className="small">Loading nearby…</p>}
    </div>
  );

  return (<div>
    <Header/>
    <main className="container grid" style={{gap:18}}>
      <h1>Desi Finder “one Stop Shop for All Desi needs”</h1>
      <form onSubmit={submitSearch} className="searchWrap">
        <img className="icon" src="/icons/mic.png" alt="mic"/>
        <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search Indian groceries, restaurants, temples, travel…"/>
        <button type="submit" style={{background:'transparent',border:'none'}}><img className="icon" src="/icons/search.png" alt="search"/></button>
      </form>

      <div className="columns">
        {/* Deals */}
        <section className="card list">
          <h2>Deals</h2>
          <ul>
            {deals.map(d=>(
              <li key={d.id}>
                <span className="pill">{d.category}</span>
                <a href={d.link} target="_blank" rel="noreferrer"><strong>{d.title}</strong></a> — {d.source} {d.price && <span className="price">({d.price})</span>}
              </li>
            ))}
            {deals.length===0 && <li className="small">Add deals in <code>data/deals.json</code>.</li>}
          </ul>
        </section>

        {/* Events */}
        <section className="card list">
          <h2>Events</h2>
          <ul>
            <li className="small"><a target="_blank" rel="noreferrer" href="https://www.google.com/search?q=Indian+community+events+near+me">Example sources</a>: Eventbrite, Sulekha, Google searches like “Indian events Dallas”.</li>
            {events.map((ev:any, i:number)=>(
              <li key={ev.id || i}>
                {ev.link ? <a target="_blank" rel="noreferrer" href={ev.link}><strong>{ev.title}</strong></a> : <strong>{ev.title}</strong>}<br/>
                <span className="small">{ev.date || ''}{ev.venue ? ' • ' + ev.venue : ''}{ev.price ? ' • ' + ev.price : ''}</span>
              </li>
            ))}
            {events.length===0 && <li className="small">No events loaded yet.</li>}
          </ul>
        </section>

        {/* Trending prompts */}
        <aside className="card list">
          <h2>Trending Prompt links:</h2>
          <ul>
            {([{text:'I need event center nearby for 100‑member party', href:'/browse?q=event%20center'},{text:'Find me a good travel deal from Dallas to Delhi', href:'/browse?q=travel%20agent'}]).map((p,i)=>(<li key={i}><Link href={p.href}>{p.text}</Link></li>))}
          </ul>
          <div className="note">{note && <>Live note: {note}</>}</div>
        </aside>
      </div>

      {/* Prefilled nearby */}
      <div className="nearbyGrid">
        <NearbyCard title="Groceries" items={groceries} href="/browse?q=indian%20grocery" />
        <NearbyCard title="Restaurants" items={restaurants} href="/browse?q=indian%20restaurant" />
        <NearbyCard title="Temples" items={temples} href="/browse?q=hindu%20temple" />
        <NearbyCard title="Travel Agents" items={travel} href="/browse?q=travel%20agent" />
        <NearbyCard title="Groceries" items={groceries} href="/browse?q=indian%20grocery" />
        <NearbyCard title="Restaurants" items={restaurants} href="/browse?q=indian%20restaurant" />
        <NearbyCard title="Temples" items={temples} href="/browse?q=hindu%20temple" />
        <NearbyCard title="Travel Agents" items={travel} href="/browse?q=travel%20agent" />
            <div className="card nearbyList">
        <h3>Service Providers <Link className="badge" href="/browse?q=handyman">View more</Link></h3>
        {serviceProviders.length ? (
          <ul>
            {serviceProviders.map(p=>(
              <li key={p.id} style={{margin:'6px 0'}}>
                {(() => {
                  const href = (p as any).website || ((p as any).lat && (p as any).lng ? `https://www.google.com/maps/search/?api=1&query=${(p as any).lat},${(p as any).lng}` : '#');
                  return (<a href={href} target="_blank" rel="noreferrer"><strong>{p.name}</strong></a>);
                })()}
                {typeof p.distanceKm==='number'&&isFinite(p.distanceKm)&&<> — {p.distanceKm.toFixed(1)} mi</>}
                {typeof p.rating==='number'&&<> — ⭐ {p.rating} ({p.userRatingsTotal||0})</>}
              </li>
            ))}
          </ul>
        ) : <p className="small">Loading nearby…</p>}
      </div>

      <div className="card nearbyList">
        <h3>Local Contacts</h3>
        {localInfo ? (
          <ul>
            <li><strong>City:</strong> {localInfo.city}</li>
            {Array.isArray(localInfo.utilities) && localInfo.utilities.map((u:any, i:number)=>(
              <li key={i}><strong>Utility:</strong> {u.url ? <a target="_blank" rel="noreferrer" href={u.url}>{u.name}</a> : u.name} — <a href={`tel:${u.phone}`}>{u.phone}</a></li>
            ))}
            {localInfo.trash_pickup && (
              <li><strong>Trash & Recycling:</strong> {localInfo.trash_pickup.url ? <a target="_blank" rel="noreferrer" href={localInfo.trash_pickup.url}>{localInfo.trash_pickup.how_to_find}</a> : localInfo.trash_pickup.how_to_find}</li>
            )}
            {localInfo.fire_non_emergency && (
              <li><strong>Fire (non‑emergency):</strong> <a href={`tel:${localInfo.fire_non_emergency.phone}`}>{localInfo.fire_non_emergency.phone}</a> {localInfo.fire_non_emergency.url && <a target="_blank" rel="noreferrer" href={localInfo.fire_non_emergency.url}> (site)</a>}</li>
            )}
            {localInfo.police_non_emergency && (
              <li><strong>Police (non‑emergency):</strong> <a href={`tel:${localInfo.police_non_emergency.phone}`}>{localInfo.police_non_emergency.phone}</a> {localInfo.police_non_emergency.url && <a target="_blank" rel="noreferrer" href={localInfo.police_non_emergency.url}> (site)</a>}</li>
            )}
          </ul>
        ) : <p className="small">No local contacts file found. Add <code>data/local.json</code>.</p>}
      </div>
    </div>
</main>

    <footer className="container footer">Community project — not affiliated with any government.</footer>
  </div>);
}

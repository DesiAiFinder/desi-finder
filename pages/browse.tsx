import Header from '../components/Header';
import { useEffect, useState } from 'react';

type Place = { id:string; name:string; address?:string; lat?:number; lng?:number; rating?:number; userRatingsTotal?:number; website?:string; phone?:string; distanceKm?:number; };

function haversine(a:{lat:number,lng:number}, b:{lat:number,lng:number}){
  const R=3959; const dLat=(b.lat-a.lat)*Math.PI/180; const dLng=(b.lng-a.lng)*Math.PI/180;
  const la1=a.lat*Math.PI/180; const la2=b.lat*Math.PI/180;
  const x=Math.sin(dLat/2)**2 + Math.cos(la1)*Math.cos(la2)*Math.sin(dLng/2)**2;
  return 2*R*Math.asin(Math.sqrt(x));
}

export default function Browse(){
  const DEFAULT_LAT = Number(process.env.NEXT_PUBLIC_DEFAULT_LAT || 0);
  const DEFAULT_LNG = Number(process.env.NEXT_PUBLIC_DEFAULT_LNG || 0);
  const [q,setQ]=useState<string>(typeof window!=='undefined' ? (new URLSearchParams(window.location.search).get('q') || 'indian grocery') : 'indian grocery');
  const [coords,setCoords]=useState<{lat:number,lng:number}|null>(null);
  const [items,setItems]=useState<Place[]>([]);
  const [note,setNote]=useState('');

  useEffect(()=>{
    if('geolocation' in navigator){
      navigator.geolocation.getCurrentPosition(
        pos=>setCoords({lat:pos.coords.latitude,lng:pos.coords.longitude}),
        _=>setCoords({lat:DEFAULT_LAT,lng:DEFAULT_LNG}),
        {enableHighAccuracy:true,timeout:8000}
      );
    } else {
      setCoords({lat:DEFAULT_LAT,lng:DEFAULT_LNG});
    }
  },[]);

  useEffect(()=>{
    if(!coords) return;
    const run=async()=>{
      const params=new URLSearchParams({lat:String(coords.lat),lng:String(coords.lng),q});
      params.set('radius','10000');
      const r=await fetch('/api/places?'+params.toString()).then(r=>r.json()).catch(()=>({places:[],note:'fetch-error'}));
      const withDist=(r.places||[]).map((p:any)=> (typeof p.lat==='number'&&typeof p.lng==='number') ? {...p,distanceKm:haversine(coords,{lat:p.lat,lng:p.lng})}:p);
      withDist.sort((a:any,b:any)=>(a.distanceKm||Infinity)-(b.distanceKm||Infinity));
      setItems(withDist); setNote(r.note||'');
    };
    run();
  },[coords,q]);

  return (<div>
    <Header/>
    <main className="container grid" style={{gap:16}}>
      <section className="card">
        <h1>Browse</h1>
        <div className="searchWrap">
          <img className="icon" src="/icons/mic.png" alt="" />
          <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search e.g. indian grocery, dosa, travel agent, temple"/>
          <img className="icon" src="/icons/search.png" alt="" />
        </div>
        {note && <div className="note">Live note: {note}</div>}
      </section>
      <section className="grid">
        {items.map(p=>(
          <article className="card" key={p.id}>
            <h3>
              {(() => {
                const href = (p as any).website || ((p as any).lat && (p as any).lng ? `https://www.google.com/maps/search/?api=1&query=${(p as any).lat},${(p as any).lng}` : '#');
                return (<a href={href} target="_blank" rel="noreferrer">{p.name}</a>);
              })()}
            </h3>
            <div className="small">
              {typeof p.distanceKm==='number' && isFinite(p.distanceKm) && <div>📏 ~{p.distanceKm.toFixed(1)} miles away</div>}
              {p.address && <div>📍 {p.address}</div>}
              {typeof p.rating==='number' && <div>⭐ {p.rating} ({p.userRatingsTotal||0})</div>}
              {p.phone && <div>☎️ <a href={`tel:${p.phone}`}>{p.phone}</a></div>}
              {p.website && <div>🔗 <a href={p.website} target="_blank" rel="noreferrer">{p.website}</a></div>}
              {(p.lat && p.lng) && <div><a target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`}>Open in Google Maps</a></div>}
            </div>
          </article>
        ))}
        {items.length===0 && <p className="small">No results yet… try a broader keyword.</p>}
      </section>
    </main>
  </div>);
}

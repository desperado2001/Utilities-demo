import React, {useState} from 'react';
import {locationFor, project, outlinePath, views} from './geography';

export default function FleetMap({sites,selected,onSelect,wan}) {
 const [view,setView]=useState('luzon');
 const bounds=views[view].bounds;
 const active=sites.find(s=>s.id===selected)||sites[0];
 const place=locationFor(active.id);
 const labels=view==='luzon'?[[120.68,15.05,'BULACAN'],[120.66,14.14,'CAVITE'],[121.31,14.70,'RIZAL'],[121.32,14.23,'LAGUNA'],[120.94,13.97,'BATANGAS'],[120.64,14.60,'MANILA BAY']]:[[120.8,17.1,'LUZON'],[123.6,11.4,'VISAYAS'],[124.9,7.5,'MINDANAO']];
 return <section className="panel map-panel" aria-label="Simulated substation location map">
  <div className="map-heading"><div><p className="eyebrow">GEOGRAPHIC FLEET VIEW</p><h2>Philippines · simulated Meralco scenario</h2></div><div className="map-view-switch" aria-label="Map extent">{Object.entries(views).map(([key,v])=><button key={key} className={view===key?'chosen':''} aria-pressed={view===key} onClick={()=>setView(key)}>{key==='luzon'?'Service-area close-up':v.label}</button>)}</div></div>
  <div className="map-content"><div className="map-canvas"><svg viewBox="0 0 800 480" aria-label={views[view].label+' with fictional site markers'} role="group">
   <defs><pattern id="sea-grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#12334c" strokeWidth="0.6"/></pattern><clipPath id="map-clip"><rect width="800" height="480" rx="8"/></clipPath></defs>
   <g clipPath="url(#map-clip)"><rect width="800" height="480" fill="#061b30"/><rect width="800" height="480" fill="url(#sea-grid)"/>
   <path d={outlinePath(bounds)} fill="#143d52" stroke="#3c7890" strokeWidth="1.3" fillRule="evenodd"/>
   {labels.map(([lon,lat,label])=>{const [x,y]=project(lon,lat,bounds);return <text key={label} x={x} y={y} className="map-label">{label}</text>;})}
   {sites.filter(s=>s.id!==active.id).concat(active).map(s=>{const loc=locationFor(s.id),[x,y]=project(loc.longitude,loc.latitude,bounds);const isSelected=s.id===active.id;return <g key={s.id} role="button" tabIndex="0" aria-label={`${loc.label}, ${s.anomaly?'anomaly detected':'normal'}${isSelected?', selected':''}`} aria-pressed={isSelected} className={'map-marker '+(s.anomaly?'fault ':'')+(isSelected?'selected':'')} transform={`translate(${x},${y})`} onClick={()=>onSelect(s.id)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelect(s.id);}}}><title>{loc.label} · {s.temperature} °C · {s.anomaly?'ML anomaly':'Normal'}</title>{isSelected&&<circle r="13" className="selection-halo"/>}<circle r={view==='philippines'?3:5}/><circle r="10" className="marker-hit"/>{isSelected&&view==='luzon'&&<text x="17" y="-12" className="selected-map-label">{String(s.id).padStart(3,'0')} · {loc.area}</text>}</g>;})}
   <text x="24" y="30" className="north-arrow">↑ N</text><text x="24" y="458" className="map-watermark">FICTIONAL SITE LOCATIONS · NOT AN ASSET REGISTER</text></g>
  </svg>{view==='luzon'&&<button className="national-inset" onClick={()=>setView('philippines')} aria-label="Show full Philippine map"><svg viewBox="0 0 100 140" aria-hidden="true"><path d={outlinePath(views.philippines.bounds,100,140)} fill="#275970" stroke="#62b7cd" strokeWidth="0.5"/><circle cx={project(121,14.6,views.philippines.bounds,100,140)[0]} cy={project(121,14.6,views.philippines.bounds,100,140)[1]} r="4" fill="#ffb275"/></svg><span>PHILIPPINES ↗</span></button>}</div>
  <aside className="map-detail"><span className="pill">FICTIONAL LOCATION</span><h3>{place.label}</h3><p>{place.province} · illustrative city area</p><div className={'map-status '+(active.anomaly?'orange':'')}>{active.anomaly?'● ML anomaly detected':'● Within learned baseline'}</div><dl><div><dt>Oil temperature</dt><dd>{active.temperature} °C</dd></div><div><dt>Loading</dt><dd>{active.load}%</dd></div><div><dt>Edge connection</dt><dd>{wan?'Virtual WAN online':'Local operation · WAN offline'}</dd></div></dl><p className="map-explainer">Select a marker to inspect its transformer and telemetry below.</p><div className="map-legend"><span><i/> Normal</span><span><i className="bad"/> ML anomaly</span><span><i className="ring"/> Selected</span></div></aside></div>
  <p className="map-disclaimer">All {sites.length} markers are generated for this demo. No actual Meralco substation names, coordinates, service boundaries or network connections are shown. Coastline: Natural Earth (public domain), bundled for offline use.</p>
 </section>;
}

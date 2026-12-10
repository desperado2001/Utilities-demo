import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import Twin from './Twin';
function App(){
 const store=window.parent!==window?window.parent.utilityState:null;
 const [state,setState]=useState(store?.getState()||null);
 useEffect(()=>store?.subscribe(setState),[store]);
 if(!state?.snapshot)return <p>Open part inspection from the AgenticOps 3D Grid Digital Twin tab to connect the shared fleet.</p>;
 const {snapshot,selected,stale,error}=state,site=snapshot.sites.find(s=>s.id===selected);
 return <main><h1>3D Grid Digital Twin — asset inspection</h1><p>FICTIONAL ASSETS · READ-ONLY · Same fleet selection and sample as Executive Command.</p>
  <label>Asset &amp; location <select id="twin-site" value={selected} onChange={e=>store.select(Number(e.target.value))}>{snapshot.sites.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
  <p>{site.substation_id} · {site.feeder_id} · {site.area}, {site.province}</p>
  <p role="status">{stale?'STALE - '+error:`LIVE SYNTHETIC · Sample ${snapshot.sample} · ${snapshot.mode}`}</p>
  <Twin site={site} stale={stale}/></main>;
}
createRoot(document.getElementById('root')).render(<App/>);

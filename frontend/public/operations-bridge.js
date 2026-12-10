/* Read-only operations pages, all driven by the shared live synthetic fleet. */
(() => {
 window.utilityReviews=[];
 document.addEventListener('DOMContentLoaded',()=>{
  const store=window.utilityState,hosts=new Map();let events=[],lastRevision=-1,lastRun=null;
  const titles={loss:'Load & Thermal Analytics',outages:'Weather & Edge Continuity',assets:'Asset Health & Catalog',governance:'Inspection Review & Event Stream'};
  for(const [view,title] of Object.entries(titles)){
   const host=document.createElement('section');host.id='operations-'+view;host.style.cssText='margin:20px;padding:20px;background:white;border:1px solid #dce1e7;border-radius:8px;color:#1d252c;font:14px system-ui';
   host.innerHTML=`<h1 style="font-size:24px;font-weight:700">${title}</h1><p class="ops-status" role="status">Connecting...</p><p class="ops-summary"></p><div class="ops-body"></div>`;
   hosts.set(view,host);
  }
  const refresh=()=>store.select(store.getState().selected);
  function button(label,handler){const b=document.createElement('button');b.textContent=label;b.style.cssText='padding:7px;margin:3px;border:1px solid #b9c9d7;border-radius:4px;cursor:pointer;color:#0070d2;background:white';b.onclick=handler;return b;}
  function paragraph(value){const p=document.createElement('p');p.textContent=value;p.style.margin='12px 0';return p;}
  function table(headers,rows){const wrap=document.createElement('div');wrap.style.overflowX='auto';const t=document.createElement('table');t.style.cssText='border-collapse:collapse;width:100%;font-size:12px';const head=document.createElement('tr');for(const h of headers){const th=document.createElement('th');th.textContent=h;th.style.cssText='text-align:left;padding:10px;border-bottom:1px solid #ccd8e2';head.append(th);}t.append(head);for(const values of rows){const tr=document.createElement('tr');for(const value of values){const cell=document.createElement('td');cell.style.cssText='padding:10px;border-bottom:1px solid #e5ebf0';if(value instanceof Node)cell.append(value);else cell.textContent=value;tr.append(cell);}t.append(tr);}wrap.append(t);return wrap;}
  function inspect(site){store.select(site.id);window.utilityBridge.navigate('twin3d');}
  function review(site,snapshot){
   if(!window.utilityReviews.some(r=>r.asset_id===site.asset_id&&r.status==='Pending'))window.utilityReviews.unshift({asset_id:site.asset_id,site_id:site.id,sample:snapshot.sample,temperature:site.temperature,residual:site.thermal_residual,score:site.score,status:'Pending',created:new Date().toLocaleString('en-PH',{timeZone:'Asia/Manila'})});refresh();
  }
  function render({snapshot,selected,stale,error}){
   if(!snapshot)return;
   if(lastRun!==snapshot.run_id){events=[];lastRevision=-1;lastRun=snapshot.run_id;}
   if(lastRevision!==snapshot.revision){for(const s of snapshot.sites.filter(s=>s.anomaly))events.unshift({asset:s.name,sample:snapshot.sample,time:s.timestamp,score:s.score,residual:s.thermal_residual});events=events.slice(0,40);lastRevision=snapshot.revision;}
   for(const [view,host] of hosts){
    host.dataset.sample=snapshot.sample;host.dataset.selected=selected;host.dataset.stale=String(stale);
    host.querySelector('.ops-status').textContent=`${stale?'STALE - '+error:'LIVE SYNTHETIC'} · sample ${snapshot.sample} · ${snapshot.sites.length} fictional assets · selected ${snapshot.sites.find(s=>s.id===selected).name}`;
    const body=host.querySelector('.ops-body');body.replaceChildren();
    if(view==='loss'){
     host.querySelector('.ops-summary').textContent='Measured in the simulator: loading, thermal residual, voltage and actual ML score. No loss meters, AMI consumption or validated loss/recovery model are connected.';
     body.append(table(['Asset / location','Feeder','Load %','Oil / expected C','Residual C','Voltage kV','ML score','Inspect'],[...snapshot.sites].sort((a,b)=>b.thermal_residual-a.thermal_residual).map(s=>[s.name,s.feeder_id,s.load,`${s.temperature} / ${s.expected_temperature}`,s.thermal_residual,s.voltage,s.score,button('Inspect in 3D',()=>inspect(s))])));
    }else if(view==='assets'){
     host.querySelector('.ops-summary').textContent='One fictional asset catalog across every dashboard. ML indicates asset-level baseline deviation; component condition is unverified until inspected. No invented AHI, RUL or fault probabilities.';
     body.append(table(['Asset / location','Substation','Province','Feeder','Assessment','Actions'],snapshot.sites.map(s=>{const actions=document.createElement('div');actions.append(button('Inspect in 3D',()=>inspect(s)),button('Record inspection review',()=>review(s,snapshot)));return [s.name,s.substation_id,s.province,s.feeder_id,s.anomaly?'Review ML anomaly':'Within learned baseline',actions];})));
    }else if(view==='outages'){
     host.querySelector('.ops-summary').textContent='Live regional weather is separate external context. Actual utility outages, interrupted customers, restoration times, storm risk forecasts and radar are not modeled.';
     body.append(paragraph(`Virtual WAN: ${snapshot.wan?'Online':'Offline - local CPU ML continues'}. SQLite outbox: ${snapshot.pending} pending / ${snapshot.synced} simulated central receipts.`),paragraph(`Assets flagged by actual ML in this sample: ${snapshot.sites.filter(s=>s.anomaly).length}. An ML anomaly is not a confirmed outage.`),table(['Asset / location','Oil C','Load %','ML score','Inspect'],snapshot.sites.filter(s=>s.anomaly).map(s=>[s.name,s.temperature,s.load,s.score,button('Inspect in 3D',()=>inspect(s))])));
    }else{
     host.querySelector('.ops-summary').textContent='Inspection recommendations are stored in this browser session only and clear on reload. Marking reviewed records a local decision; no dispatch, playbook, message or equipment operation occurs.';
     body.append(paragraph(`SQLite telemetry event totals: ${snapshot.pending} pending / ${snapshot.synced} simulated receipts. Review notes below are separate browser-only records.`));
     if(!window.utilityReviews.length)body.append(paragraph('No inspection reviews recorded. Choose an asset in Asset Health & Catalog to add one.'));
     else body.append(table(['Asset','Captured sample','Oil / residual C','ML score','Review status','Decision'],window.utilityReviews.map(r=>[r.asset_id,r.sample,`${r.temperature} / ${r.residual}`,r.score,r.status,r.status==='Pending'?button('Mark reviewed (local only)',()=>{r.status='Reviewed';refresh();}):'Recorded locally'])));
     body.append(paragraph('Received anomalous samples (latest 40, this page session). These are actual synthetic backend samples, not a Splunk feed.'),table(['Asset / location','Sample','Timestamp UTC','Residual C','ML score'],events.map(e=>[e.asset,e.sample,e.time,e.residual,e.score])));
    }
   }
  }
  function attach(){for(const [view,host] of hosts){const slot=document.getElementById('operations-slot-'+view);if(slot&&host.parentElement!==slot)slot.append(host);if(!document.body.contains(host)){host.hidden=true;document.body.append(host);}if(slot)host.hidden=false;}}
  new MutationObserver(attach).observe(document.getElementById('root'),{childList:true,subtree:true});attach();store.subscribe(render);
 });
})();

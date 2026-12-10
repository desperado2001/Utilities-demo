/* Executive view consumes the same snapshot/selection as the live telemetry controls. */
(() => {
 document.addEventListener('DOMContentLoaded',()=>{
  const host=document.createElement('section');host.id='utility-executive';
  host.innerHTML=`<style>
   #utility-executive{padding:20px;color:#1d252c;font:13px system-ui}
   #utility-executive h1{font-size:24px;font-weight:700;margin:0 0 8px} #utility-executive h2{font-size:16px;font-weight:650;margin:0 0 12px}
   #utility-executive p{margin:8px 0} #utility-executive .exec-kpis{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;margin:18px 0}
   #utility-executive .exec-card{background:white;border:1px solid #dce1e7;border-radius:8px;padding:16px}
   #utility-executive .exec-kpis strong{display:block;font-size:26px;color:#0070d2;margin:8px 0}
   #utility-executive .exec-grid{display:grid;grid-template-columns:minmax(0,2fr) minmax(280px,1fr);gap:16px}
   #utility-executive select,#utility-executive button{padding:8px;border:1px solid #bcc8d5;border-radius:4px;background:white;color:#0070d2;cursor:pointer}
   #utility-executive table{width:100%;border-collapse:collapse;font-size:12px} #utility-executive th,#utility-executive td{padding:9px;border-bottom:1px solid #e6ebf0;text-align:left}
   #utility-executive .exec-scroll{max-height:300px;overflow:auto} #utility-executive .exec-detail{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:16px 0}
   #utility-executive .exec-detail strong{display:block;font-size:20px;margin-top:4px} #utility-executive .exec-reading{background:#f4f6f8;border-radius:4px;padding:10px}
   #utility-executive .exec-warning{color:#a32121;font-weight:700} #utility-executive .exec-subtle{font-size:12px;color:#5e6c7b}
   #utility-executive [data-stale=true]{opacity:.6} #exec-map [role=button]{cursor:pointer} #exec-map [role=button]:focus{outline:2px solid #0070d2}
   @media(max-width:1050px){#utility-executive .exec-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}#utility-executive .exec-grid{grid-template-columns:1fr}}
   </style>
   <h1>Executive Grid Intelligence Command</h1>
   <p>Unified synthetic fleet intelligence — actual CPU ML, shared selected substation and backend sample.</p>
   <p id="exec-status" role="status">Connecting to the edge engine...</p>
   <div id="exec-content" hidden>
    <div class="exec-kpis">
     <article class="exec-card">Synthetic substations<strong id="exec-count"></strong><span>Same fleet as the telemetry table</span></article>
     <article class="exec-card">ML anomalies<strong id="exec-anomalies"></strong><span>Current sample; not confirmed outages</span></article>
     <article class="exec-card">Selected oil temperature<strong id="exec-temperature"></strong><span id="exec-temperature-label"></span></article>
     <article class="exec-card">Selected thermal residual<strong id="exec-residual"></strong><span>Observed minus expected temperature</span></article>
     <article class="exec-card">Virtual WAN<strong id="exec-wan"></strong><span id="exec-queue"></span></article>
    </div>
    <div class="exec-grid">
     <section class="exec-card"><h2>Synthetic substation fleet map</h2><div id="exec-map"></div><p class="exec-subtle">Fictional locations shared with the original demo. Green = learned baseline; orange = ML anomaly; blue ring = selected. No actual feeders or asset locations.</p><p id="exec-map-error" class="exec-subtle"></p></section>
     <section class="exec-card"><label>Selected substation <select id="exec-site"></select></label><h2 id="exec-site-name" style="margin-top:16px"></h2><p id="exec-assessment"></p>
      <div class="exec-detail" id="exec-detail"></div><p id="exec-sample" class="exec-subtle"></p>
      <button id="exec-investigate">Inspect selected site with Copilot</button>
      <p class="exec-subtle">The live selector below and every map marker update this same selection. AI guidance is read-only and requires qualified review.</p>
     </section>
    </div>
    <section class="exec-card" style="margin-top:16px"><h2>Selected substation — observed and expected temperature</h2><div id="exec-trend"></div><p class="exec-subtle">Only samples actually received in this browser session; history clears on scenario reset or backend restart. Blue = observed; green = expected.</p></section>
    <section class="exec-card" style="margin-top:16px"><h2>Current synthetic fleet telemetry</h2><div class="exec-scroll"><table><thead><tr><th>Substation</th><th>Temperature C</th><th>Expected C</th><th>Residual C</th><th>Load %</th><th>ML score</th><th>Assessment</th></tr></thead><tbody id="exec-rows"></tbody></table></div></section>
    <p class="exec-subtle">All executive metrics are computed from /api/state. Loss, SAIDI, customers interrupted and outage probabilities are not supplied by this engine and are not shown. Reference franchise/time filters apply only to other illustrative pages. Weather remains separately sourced external context.</p>
   </div>`;
  const el=id=>host.querySelector('#'+id);
  const store=window.utilityState;
  let geography=null,history=new Map(),lastRun=null,lastRevision=-1,lastSample=-1;
  const svgNS='http://www.w3.org/2000/svg';
  function svg(tag,attrs={}){const node=document.createElementNS(svgNS,tag);for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);return node;}
  const text=(parent,tag,value,attrs={})=>{const n=svg(tag,attrs);n.textContent=value;parent.append(n);return n;};
  function drawMap(snapshot,selected){
   if(!geography){el('exec-map').textContent='Loading offline map...';return;}
   const map=svg('svg',{viewBox:'0 0 800 480',role:'group','aria-label':'Fictional substation map'});
   map.append(svg('rect',{width:800,height:480,fill:'#e8f1f8'}),svg('path',{d:geography.outline,fill:'#d2e4d8',stroke:'#8cafb6','fill-rule':'evenodd'}));
   for(const site of [...snapshot.sites.filter(s=>s.id!==selected),snapshot.sites.find(s=>s.id===selected)]){
    const point=geography.points[site.id-1];
    const marker=svg('g',{transform:`translate(${point.x},${point.y})`,role:'button',tabindex:0,'aria-label':`Select ${site.name}${site.anomaly?', anomaly':''}`,'aria-pressed':String(site.id===selected),'data-site':site.id});
    if(site.id===selected)marker.append(svg('circle',{r:14,fill:'#0070d21a',stroke:'#0070d2','stroke-width':3}));
    marker.append(svg('circle',{r:7,fill:site.anomaly?'#f37021':'#67b346',stroke:'white','stroke-width':2}));
    text(marker,'title',`${site.name}: ${site.temperature} C, ${site.load}% load, score ${site.score}`);
    if(site.id===selected)text(marker,'text',site.name,{x:18,y:-15,fill:'#005ba8','font-size':13,'font-weight':700});
    marker.onclick=()=>store.select(site.id);
    marker.onkeydown=event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();store.select(site.id);}};
    map.append(marker);
   }
   text(map,'text','↑ N',{x:20,y:30,fill:'#436779'});
   text(map,'text','Natural Earth · fictional sites · no actual utility topology',{x:20,y:460,fill:'#436779','font-size':12});
   el('exec-map').replaceChildren(map);
  }
  function drawTrend(selected){
   const points=history.get(selected)||[];
   if(points.length<2){el('exec-trend').textContent='Collecting actual received samples...';return;}
   const plot=svg('svg',{viewBox:'0 0 800 150',role:'img','aria-label':'Observed and expected temperatures from received samples'});
   const low=Math.min(...points.flatMap(s=>[s.temperature,s.expected_temperature]))-3;
   const high=Math.max(...points.flatMap(s=>[s.temperature,s.expected_temperature]))+3;
   plot.append(svg('rect',{width:800,height:150,fill:'#f7f9fb'}));
   for(const [field,color] of [['temperature','#0070d2'],['expected_temperature','#67b346']]){
    plot.append(svg('polyline',{points:points.map((s,i)=>`${50+i*730/(points.length-1)},${125-(s[field]-low)*100/(high-low)}`).join(' '),fill:'none',stroke:color,'stroke-width':2.5}));
   }
   text(plot,'text',`${high.toFixed(1)} C`,{x:0,y:22,'font-size':11,fill:'#5e6c7b'});
   text(plot,'text',`${low.toFixed(1)} C`,{x:0,y:130,'font-size':11,fill:'#5e6c7b'});
   text(plot,'text',`Samples ${points[0].sample}–${points.at(-1).sample}`,{x:50,y:145,'font-size':11,fill:'#5e6c7b'});
   plot.dataset.lastObserved=points.at(-1).temperature;plot.dataset.lastExpected=points.at(-1).expected_temperature;plot.dataset.lastSample=points.at(-1).sample;
   el('exec-trend').replaceChildren(plot);
  }
  function render({snapshot,selected,stale,error}){
   el('exec-status').textContent=error||'Connecting to edge engine...';
   el('exec-status').className=stale?'exec-warning':'';
   if(!snapshot)return;
   const site=snapshot.sites.find(s=>s.id===selected);
   host.dataset.revision=snapshot.revision;host.dataset.sample=snapshot.sample;host.dataset.selected=selected;
   host.dataset.stale=String(stale);el('exec-content').hidden=false;el('exec-content').dataset.stale=String(stale);
   el('exec-status').textContent=`${stale?'STALE':'LIVE SYNTHETIC'} · sample ${snapshot.sample} · seed ${snapshot.seed} · ${snapshot.mode} · ${site.name}${error?' · '+error:''}`;
   if(snapshot.run_id!==lastRun || (snapshot.revision!==lastRevision && snapshot.sample<=lastSample)){history.clear();lastRevision=-1;}
   if(snapshot.revision!==lastRevision){
    for(const s of snapshot.sites){const points=history.get(s.id)||[];points.push(s);history.set(s.id,points.slice(-60));}
    lastRevision=snapshot.revision;lastRun=snapshot.run_id;lastSample=snapshot.sample;
   }
   el('exec-count').textContent=snapshot.sites.length;
   el('exec-anomalies').textContent=snapshot.sites.filter(s=>s.anomaly).length;
   el('exec-temperature').textContent=`${site.temperature} C`;
   el('exec-temperature-label').textContent=`${site.name} · expected ${site.expected_temperature} C`;
   el('exec-residual').textContent=`${site.thermal_residual} C`;
   el('exec-wan').textContent=snapshot.wan?'Online':'Offline';
   el('exec-queue').textContent=`${snapshot.pending} pending / ${snapshot.synced} simulated receipts`;
   if(el('exec-site').options.length!==snapshot.sites.length)el('exec-site').replaceChildren(...snapshot.sites.map(s=>new Option(s.name,s.id)));
   el('exec-site').value=selected;el('exec-site-name').textContent=site.name;
   el('exec-assessment').textContent=site.anomaly?'ML anomaly detected — review synthetic readings':'Within the learned synthetic baseline';
   el('exec-assessment').className=site.anomaly?'exec-warning':'';
   const metrics=[['Observed temperature',`${site.temperature} C`],['Expected temperature',`${site.expected_temperature} C`],['Thermal residual',`${site.thermal_residual} C`],['Load',`${site.load}%`],['Ambient',`${site.ambient} C`],['Vibration',`${site.vibration} mm/s`],['Voltage',`${site.voltage} kV`],['ML decision score',site.score]];
   el('exec-detail').replaceChildren(...metrics.map(([label,value])=>{const card=document.createElement('div');card.className='exec-reading';const title=document.createElement('span');title.textContent=label;const number=document.createElement('strong');number.textContent=value;card.append(title,number);return card;}));
   el('exec-sample').textContent=`Sample ${site.sample} · ${site.timestamp} · ML score is not fault severity or probability.`;
   el('exec-rows').replaceChildren(...snapshot.sites.map(s=>{
    const row=document.createElement('tr');row.dataset.site=s.id;row.dataset.temperature=s.temperature;row.dataset.score=s.score;
    [s.name,s.temperature,s.expected_temperature,s.thermal_residual,s.load,s.score,s.anomaly?'Review anomaly':'Within learned baseline'].forEach((value,i)=>{const cell=document.createElement('td');if(i===0){const button=document.createElement('button');button.textContent=value;button.onclick=()=>store.select(s.id);cell.append(button);}else cell.textContent=value;row.append(cell);});
    if(s.id===selected)row.style.background='#ebf4fc';return row;
   }));
   drawMap(snapshot,selected);drawTrend(selected);
  }
  el('exec-site').onchange=()=>store.select(Number(el('exec-site').value));
  el('exec-investigate').onclick=()=>{document.getElementById('live-question').focus();document.getElementById('live-ask').click();document.getElementById('live-answer').scrollIntoView({behavior:'smooth',block:'center'});};
  const attach=()=>{const slot=document.getElementById('utility-executive-slot');if(slot&&host.parentElement!==slot)slot.append(host);if(!document.body.contains(host)){host.hidden=true;document.body.append(host);}if(slot)host.hidden=false;};
  new MutationObserver(attach).observe(document.getElementById('root'),{childList:true,subtree:true});attach();
  store.subscribe(render);
  fetch('/fleet-map.json').then(r=>{if(!r.ok)throw Error('Offline map unavailable');return r.json();}).then(data=>{geography=data;render(store.getState());}).catch(()=>{el('exec-map-error').textContent='Offline map unavailable; shared telemetry remains available.';});
 });
})();

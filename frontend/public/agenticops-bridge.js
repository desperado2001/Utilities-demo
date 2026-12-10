/* Same-origin bridge: synthetic observations and inspection advice only. */
(() => {
  let busy = false, request = 0;
  const store=window.utilityState;
  async function api(path, body) {
    const response = await fetch('/api/' + path, body === undefined ? {} : {
      method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(body)
    });
    if (!response.ok) throw new Error(`Backend request failed (${response.status})`);
    return response.json();
  }
  window.utilityBridge = {
    async ask(question) {
      const selected=store.getState().selected;
      const requestedName=store.getState().snapshot?.sites.find(site=>site.id===selected)?.name || `Asset ${selected}`;
      const result = await api('analyze', {site_id:selected, target:'local', question});
      const s=result.telemetry;
      const identity=s?.name || requestedName;
      const evidence=s ? `Sample ${s.sample}: observed ${s.temperature} C; expected ${s.expected_temperature} C; residual ${s.thermal_residual} C; load ${s.load}%; ML score ${s.score}.\n\n` : '';
      return {id:`LIVE-${Date.now()}`, role:'assistant', timestamp:new Date().toLocaleTimeString(),
        agentName:result.source, guardrailStatus:'VERIFIED_READ_ONLY', toolTraces:[],
        content:`SYNTHETIC ASSET ${identity} · Inspection advice only\n\n${evidence}${result.reason || ''}\n${result.text}`};
    }
  };
  document.addEventListener('DOMContentLoaded', () => {
    const host = document.getElementById('utility-live');
    host.innerHTML = `<style>
      #utility-live {position:relative;z-index:40;margin-left:0;padding:20px;background:#f4f6f8;color:#1d252c;font:14px system-ui}
      #utility-live h1 {font-size:24px;font-weight:700;margin:8px 0} #utility-live p {margin:8px 0}
      #utility-live .live-card{background:white;border:1px solid #dce1e7;border-radius:8px;padding:16px;margin:12px 0}
      #utility-live button,#utility-live select,#utility-live input {border:1px solid #bcc8d5;border-radius:4px;padding:7px;margin:4px;background:white;color:#1d252c}
      #utility-live button{cursor:pointer;color:#0070d2} #utility-live button:disabled{opacity:.5}
      #utility-live table{width:100%;border-collapse:collapse;font-size:12px} #utility-live td,#utility-live th{padding:8px;text-align:left;border-bottom:1px solid #dce1e7}
      #utility-live .scroll{max-height:280px;overflow:auto} #utility-live [role=alert]{color:#a32121;font-weight:700}
      #live-answer{white-space:pre-wrap} @media(max-width:800px){#utility-live{margin-left:0}}
      </style>
      <strong>SYNTHETIC DATA · READ-ONLY · NO UTILITY CONNECTIONS</strong>
      <h1>Meralco AgenticOps — live edge intelligence</h1>
      <p>Actual CPU Isolation Forest and local Ollama bridge. <a href="/">Open existing digital twin &amp; Philippine fleet map</a></p>
      <div class="live-card"><label>Seed <input id="live-seed" type="number" min="0" max="2147483647" value="42"></label>
      <label>Repeatable scenario <select id="live-mode"><option value="normal">Normal</option><option value="cooling_failure">Cooling failure at first asset</option><option value="overload">Overload at first asset</option></select></label>
      <button id="live-reset">Reset sequence</button><button id="live-wan">Toggle simulated WAN</button>
      <p id="live-status" role="status">Connecting…</p><p id="live-error" role="alert"></p>
      <p>Reset reproduces sensor values by seed and sample number; the two-second clock continues. Fault modes affect the first asset in the catalog. Existing outbox history is retained.</p></div>
      <div class="live-card"><label>Selected fictional asset <select id="live-site"></select></label>
      <div class="scroll"><table><thead><tr><th>Site</th><th>Load %</th><th>Ambient °C</th><th>Expected / observed °C</th><th>Residual °C</th><th>ML score</th><th>Assessment</th></tr></thead><tbody id="live-rows"></tbody></table></div></div>
      <div class="live-card"><label>Inspection question <input id="live-question" maxlength="1500" size="55" value="Explain this site's thermal residual and inspection priorities."></label>
      <button id="live-ask">Ask local Qwen (CPU)</button><p id="live-answer" aria-live="polite"></p></div>
      <p>The executive command, fleet selection and telemetry table share this backend snapshot. All operational dashboards use this same synthetic fleet. Splunk / DSDL / SOAR / SSO are simulations; approval buttons never execute actions.</p>`;
    // Keep live intelligence inside the uploaded executive workspace, including after navigation.
    const attach = () => {
      const slot = document.getElementById('utility-slot');
      if (slot && host.parentElement !== slot) slot.append(host);
      // When React removes the executive view, preserve the live host and its handlers.
      if (!document.body.contains(host)) { host.hidden=true; document.body.append(host); }
      if (slot) host.hidden=false;
    };
    new MutationObserver(attach).observe(document.getElementById('root'), {childList:true,subtree:true});
    attach();
    const ribbon=document.createElement('div');
    ribbon.textContent='SYNTHETIC SUBSTATIONS + LIVE REGIONAL WEATHER / READ-ONLY - No Splunk, SOAR, SSO or equipment-control connections. No operations executed.';
    ribbon.style.cssText='position:sticky;top:0;z-index:60;background:#fff3d8;color:#654100;padding:8px 16px;font:12px system-ui;text-align:center';
    document.body.prepend(ribbon);
    const el = id => document.getElementById(id);
    store.subscribe(({snapshot:state,selected,stale,error}) => {
      el('live-error').textContent=error;
      if(!state)return;
      host.dataset.revision=state.revision;
      host.dataset.sample=state.sample;
      host.dataset.selected=selected;
      host.dataset.stale=String(stale);
      el('live-status').textContent = `LIVE synthetic sample ${state.sample} · seed ${state.seed} · ${state.mode} · ${state.sites.length} sites · ${state.sites.filter(s=>s.anomaly).length} ML anomalies · WAN ${state.wan?'online':'offline'} · ${state.pending} pending / ${state.synced} simulated receipts`;
      if (el('live-site').options.length !== state.sites.length) {
        el('live-site').replaceChildren(...state.sites.map(s=>new Option(s.name,s.id)));
      }
      el('live-site').value = selected;
      // Numeric fields and locally generated site names only; model output uses textContent.
      el('live-rows').replaceChildren(...state.sites.map(s=>{
        const row = document.createElement('tr');
        row.dataset.site=s.id;row.dataset.temperature=s.temperature;row.dataset.score=s.score;
        if(s.id===selected)row.style.background='#ebf4fc';
        [s.name,s.load,s.ambient,`${s.expected_temperature} / ${s.temperature}`,s.thermal_residual,s.score,s.anomaly?'Review anomaly':'Within learned baseline'].forEach(value=>{
          const cell=document.createElement('td');cell.textContent=value;row.append(cell);
        });
        return row;
      }));
      if(stale)el('live-status').textContent='STALE - '+el('live-status').textContent;
    });
    async function action(path,body) {
      const version=++request;
      try {store.apply(await api(path,body),version);} catch(error) {store.fail(`${error.message}. Displayed data is stale; no action occurred.`,version);}
    }
    el('live-reset').onclick=()=>{
      const seed=Number(el('live-seed').value);
      if(!Number.isInteger(seed)||seed<0||seed>2147483647){el('live-error').textContent='Enter an integer seed from 0 to 2147483647.';return;}
      action('scenario',{seed,mode:el('live-mode').value});
    };
    el('live-wan').onclick=()=>{const {snapshot}=store.getState();if(snapshot)action('controls',{sites:snapshot.sites.length,wan:!snapshot.wan});};
    el('live-site').onchange=()=>store.select(Number(el('live-site').value));
    let answerSite=store.getState().selected;
    store.subscribe(({selected})=>{if(selected!==answerSite){answerSite=selected;el('live-answer').textContent='';}});
    el('live-ask').onclick=async()=>{
      const answerSite=store.getState().selected;
      el('live-ask').disabled=true;
      el('live-answer').textContent='Waiting for local CPU inference…';
      try {const answer=await window.utilityBridge.ask(el('live-question').value);if(store.getState().selected!==answerSite)return;el('live-answer').textContent=`${answer.agentName}\n${answer.content}`;}
      catch(error){el('live-answer').textContent=`${error.message}. No inference occurred.`;}
      finally{el('live-ask').disabled=false;}
    };
    async function poll(){if(busy)return;busy=true;try{await action('state');}finally{busy=false;}}
    poll();setInterval(poll,2000);
  });
})();

const {chromium}=require('playwright');const fs=require('fs');
const base=process.env.DEMO_BROWSER_URL||'http://127.0.0.1:5180';
(async()=>{
 const browser=await chromium.launch({headless:true,channel:'msedge'});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1050}});const errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.goto(base+'/agenticops.html');
  await page.locator('#exec-status').filter({hasText:'LIVE SYNTHETIC'}).waitFor();
  await page.locator('#exec-map [data-site="1"]').waitFor();
  async function assertSync(){
   const result=await page.evaluate(()=>{
    const {snapshot,selected,stale}=window.utilityState.getState(),site=snapshot.sites.find(s=>s.id===selected);
    const read=id=>document.getElementById(id).textContent;
    const a=document.getElementById('utility-executive'),b=document.getElementById('utility-live');
    const failures=[];
    for(const key of ['revision','sample','selected','stale'])if(a.dataset[key]!==b.dataset[key])failures.push(`Different ${key}`);
    if(read('exec-temperature')!==`${site.temperature} C`)failures.push('Temperature mismatch');
    if(read('exec-residual')!==`${site.thermal_residual} C`)failures.push('Residual mismatch');
    if(read('exec-count')!==String(snapshot.sites.length))failures.push('Fleet count mismatch');
    if(read('exec-anomalies')!==String(snapshot.sites.filter(s=>s.anomaly).length))failures.push('Anomaly count mismatch');
    if(read('exec-wan')!==(snapshot.wan?'Online':'Offline'))failures.push('WAN mismatch');
    for(const s of snapshot.sites){
     for(const root of ['exec-rows','live-rows']){
      const row=document.querySelector(`#${root} [data-site="${s.id}"]`);
      if(row?.dataset.temperature!==String(s.temperature)||row?.dataset.score!==String(s.score))failures.push(`Row mismatch ${root} ${s.id}`);
     }
    }
    const trend=document.querySelector('#exec-trend svg');
    if(trend && (trend.dataset.lastObserved!==String(site.temperature)||trend.dataset.lastExpected!==String(site.expected_temperature)||trend.dataset.lastSample!==String(site.sample)))failures.push('Trend latest point mismatch');
    if(document.querySelector('#exec-map [aria-pressed="true"]')?.dataset.site!==String(selected))failures.push('Map selection mismatch');
    if(document.getElementById('exec-site').value!==String(selected)||document.getElementById('live-site').value!==String(selected))failures.push('Selector mismatch');
    return {failures,selected,sample:snapshot.sample,revision:snapshot.revision,mode:snapshot.mode,stale,anomaly:site.anomaly};
   });
   if(result.failures.length)throw Error(JSON.stringify(result));return result;
  }
  await page.locator('#exec-trend svg').waitFor();await assertSync();
  const modes=[];
  for(const mode of ['normal','cooling_failure','overload']){
   await page.selectOption('#live-mode',mode);await page.click('#live-reset');
   await page.waitForFunction(m=>window.utilityState.getState().snapshot.mode===m,mode);
   modes.push(await assertSync());
  }
  await page.selectOption('#live-site','2');await assertSync();
  await page.request.post(base+'/api/sites/2/fault');
  await page.waitForFunction(()=>window.utilityState.getState().snapshot.sites[1].anomaly);await assertSync();
  await page.request.post(base+'/api/sites/2/fault');
  await page.locator('#exec-map [data-site="1"]').click();await assertSync();
  await page.selectOption('#exec-site','2');await assertSync();
  await page.getByText('Outage & Weather Ops',{exact:true}).click();
  await page.getByText('Executive Command',{exact:true}).click();
  await page.locator('#utility-executive-slot #utility-executive').waitFor();await assertSync();
  let requestedSite;
  await page.route('**/api/analyze',async route=>{
   requestedSite=route.request().postDataJSON().site_id;
   await new Promise(r=>setTimeout(r,300));
   await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({source:'Mocked test response',text:'Test advice for original selection.'})});
  });
  await page.evaluate(()=>{window.pendingSiteAnswer=window.utilityBridge.ask('Inspection priorities');});
  await page.selectOption('#exec-site','1');
  const answer=await page.evaluate(()=>window.pendingSiteAnswer);
  if(requestedSite!==2||!answer.content.startsWith('SYNTHETIC ASSET TX-PG-4413'))throw Error('Copilot did not retain requested site identity');
  await page.unroute('**/api/analyze');
  await page.route('**/api/state',route=>route.fulfill({status:503,body:'Test backend unavailable'}));
  await page.waitForFunction(()=>window.utilityState.getState().stale);
  const stale=await assertSync();
  await page.unroute('**/api/state');
  await page.waitForFunction(()=>!window.utilityState.getState().stale);await assertSync();
  await page.selectOption('#live-mode','cooling_failure');await page.click('#live-reset');
  await page.waitForFunction(()=>window.utilityState.getState().snapshot.mode==='cooling_failure');
  await assertSync();await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:'output/executive-unified.png',fullPage:true});
  if(errors.length)throw Error(errors.join('\n'));
  const result={modes,stale,selectionAndNavigation:true,copilotSelectionCaptured:true,recovery:true,browserErrors:errors};
  fs.writeFileSync('output/executive-sync-check.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});

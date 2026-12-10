const { chromium }=require('playwright');
const fs=require('fs');
(async()=>{
 const browser=await chromium.launch({headless:true,channel:'msedge'});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.env.DEMO_BROWSER_URL || 'http://127.0.0.1:5180/agenticops.html');
  await page.locator('#weather-status').filter({hasText:'CURRENT - Quezon City'}).waitFor();
  const initial=await page.locator('#utility-weather').innerText();
  if(!initial.includes('Model valid time:'))throw Error('Missing weather timestamps');
  await page.getByText('Outage & Weather Ops',{exact:true}).click();
  await page.locator('#utility-weather-slot #utility-weather').waitFor();
  await page.selectOption('#weather-location','pasig');
  await page.locator('#weather-status').filter({hasText:'CURRENT - Pasig'}).waitFor();
  await page.screenshot({path:'output/agenticops-live-weather.png',fullPage:true});
  const pasig=await page.locator('#utility-weather').innerText();
  await page.route('**/api/weather?*',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({status:'unavailable',name:'Manila',message:'Test outage',current:null})}));
  await page.selectOption('#weather-location','manila');
  await page.locator('#weather-status').filter({hasText:'UNAVAILABLE - Manila'}).waitFor();
  if(await page.locator('#weather-readings').textContent())throw Error('Stale readings survived city change / failed request');
  await page.getByText('Executive Command',{exact:true}).click();
  await page.locator('#utility-weather-slot #utility-weather').waitFor();
  if(errors.length)throw Error(errors.join('\n'));
  const result={errors,liveQuezonCity:initial,livePasig:pasig,navigationPassed:true,unavailableClearsReadings:true};
  fs.writeFileSync('output/weather-browser-check.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});

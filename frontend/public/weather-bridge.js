/* Live public weather is deliberately independent of seeded substation telemetry. */
(() => {
 document.addEventListener('DOMContentLoaded',()=>{
  const host=document.createElement('section');host.id='utility-weather';
  host.style.cssText='margin:20px;padding:20px;border:1px solid #dce1e7;border-radius:8px;background:#fff;color:#1d252c;font:14px system-ui';
  host.innerHTML=`<h2 style="font-weight:700;font-size:20px">Live regional weather</h2>
   <p>External weather model estimates for public city centres. Not substation sensors, radar or official warnings.</p>
   <label>Weather location <select id="weather-location" style="padding:8px;margin:8px;border:1px solid #bcc8d5"></select></label>
   <button id="weather-refresh" style="padding:8px;border:1px solid #bcc8d5;cursor:pointer">Refresh weather</button>
   <p id="weather-status" role="status">Connecting to weather provider...</p>
   <div id="weather-readings" style="display:flex;gap:24px;flex-wrap:wrap;margin:14px 0"></div>
   <p id="weather-time" style="font-size:12px"></p>
   <p style="font-size:12px">Weather data: <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a> (CC BY 4.0). Auto-refresh every 10 minutes. Real internet is required, independently of the demo WAN switch. Synthetic telemetry and scripted storm scenarios remain independent.</p><p id="weather-scenario-note" style="margin-top:12px;font-weight:700;color:#8a5300">Illustrative scenario panels below: outage predictions, wind-gust figures and radar overlays are scripted and do not use the live weather feed.</p>`;
  const el=id=>host.querySelector('#'+id);
  const locations=[['quezon_city','Quezon City'],['marikina','Marikina'],['manila','Manila'],['pasig','Pasig'],['makati','Makati'],['taguig','Taguig'],['caloocan','Caloocan'],['paranaque','Paranaque']];
  el('weather-location').replaceChildren(...locations.map(([id,name])=>new Option(name,id)));
  const attach=()=>{
   const slot=document.getElementById('utility-weather-slot');
   if(slot && host.parentElement!==slot)slot.append(host);
   if(!document.body.contains(host)){host.hidden=true;document.body.append(host);}
   if(slot)host.hidden=false;
   const note=document.getElementById('utility-executive-slot')
    ? 'Other reference pages contain scripted storm and outage scenarios. The executive fleet metrics use the shared synthetic backend; weather does not drive its readings.'
    : 'Illustrative scenario panels below: outage predictions, wind-gust figures and radar overlays are scripted and do not use the live weather feed.';
   if(el('weather-scenario-note').textContent!==note)el('weather-scenario-note').textContent=note;
  };
  new MutationObserver(attach).observe(document.getElementById('root'),{childList:true,subtree:true});attach();
  const conditions=code=>{
   if(code===0)return 'Clear sky';if(code<=3)return 'Partly cloudy / overcast';if(code===45||code===48)return 'Fog';
   if(code>=51&&code<=57)return 'Drizzle';if(code>=61&&code<=67)return 'Rain';
   if(code>=71&&code<=77)return 'Snow';if(code>=80&&code<=82)return 'Rain showers';
   if(code===85||code===86)return 'Snow showers';if(code>=95&&code<=99)return 'Thunderstorm';return `WMO code ${code}`;
  };
  let request=0;
  async function refresh(){
   const version=++request;const location=el('weather-location').value;
   el('weather-refresh').disabled=true;el('weather-status').textContent='Refreshing live weather...';
   el('weather-readings').replaceChildren();el('weather-time').textContent='';
   try{
    const response=await fetch('/api/weather?location='+encodeURIComponent(location));
    if(!response.ok)throw new Error('Backend weather request failed');
    const data=await response.json();if(version!==request)return;
    el('weather-status').textContent=`${data.status.toUpperCase()} - ${data.name} - ${data.message || data.data_kind}`;
    el('weather-status').style.color=data.status==='current'?'#2f6b1a':'#a32121';
    if(data.current){
     const c=data.current;
     const readings=[['Conditions',conditions(c.weather_code)],['Temperature',`${c.temperature_2m} C`],['Humidity',`${c.relative_humidity_2m}%`],['Precipitation',`${c.precipitation} mm / current interval`],['Wind',`${c.wind_speed_10m} km/h`],['Gusts',`${c.wind_gusts_10m} km/h`]];
     el('weather-readings').replaceChildren(...readings.map(([label,value])=>{
      const card=document.createElement('div');const title=document.createElement('div');title.textContent=label;
      const reading=document.createElement('strong');reading.textContent=value;card.append(title,reading);return card;
     }));
     const format=value=>new Date(value).toLocaleString('en-PH',{timeZone:'Asia/Manila',timeZoneName:'short'});
     el('weather-time').textContent=`Model valid time: ${format(data.valid_at)} | Retrieved: ${format(data.fetched_at)}${data.cached?' | Cached response':''}`;
    }
   }catch(error){if(version===request){el('weather-status').textContent=`UNAVAILABLE - ${error.message}. No simulated weather substituted.`;el('weather-status').style.color='#a32121';}}
   finally{if(version===request)el('weather-refresh').disabled=false;}
  }
  el('weather-location').onchange=refresh;el('weather-refresh').onclick=refresh;
  refresh();setInterval(refresh,600000);
 });
})();

import {writeFileSync} from 'node:fs';
import {fictionalLocation} from '../frontend/src/locations.js';
const codes=['QC','PG','MK','TG','VL','MR','MT','ML','BW','SJ','DM','GT','SL','AP','TY','SR','CL','CB','ST','TN'];
const slugs=['DILIMAN','PASIG','MAKATI','TAGUIG','VALENZUELA','MARIKINA','MUNTINLUPA','MALOLOS','BALIWAG','SJDM','DASMARINAS','GENERALTRIAS','SILANG','ANTIPOLO','TAYTAY','SANTAROSA','CALAMBA','CABUYAO','SANTOTOMAS','TANAUAN'];
const registry=Array.from({length:100},(_,i)=>{
 const id=i+1,place=fictionalLocation(id),area=i%20===0?'Diliman':place.area,group=Math.floor(i/20)+1;
 const asset_id=`TX-${codes[i%20]}-${4412+i}`,substation_id=`SUB-${slugs[i%20]}-${String(group).padStart(2,'0')}`,feeder_id=`FDR-${slugs[i%20]}-${String(group).padStart(2,'0')}`;
 return {id,asset_id,substation_id,feeder_id,name:`${asset_id} · ${area}`,area,province:place.province,latitude:place.latitude,longitude:place.longitude,synthetic:true};
});
writeFileSync(new URL('../frontend/src/data/asset-registry.json',import.meta.url),JSON.stringify(registry,null,2)+'\n');

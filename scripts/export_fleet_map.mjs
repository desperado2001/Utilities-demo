import {writeFileSync} from 'node:fs';
import {locationFor,project,outlinePath,views} from '../frontend/src/geography.js';
const bounds=views.luzon.bounds;
const data={outline:outlinePath(bounds),points:Array.from({length:100},(_,i)=>{
 const id=i+1,place=locationFor(id),[x,y]=project(place.longitude,place.latitude,bounds);
 return {id,...place,x,y};
}),attribution:'Natural Earth coastline (public domain). Fictional site locations; no real utility asset register or topology.'};
writeFileSync(new URL('../frontend/public/fleet-map.json',import.meta.url),JSON.stringify(data));

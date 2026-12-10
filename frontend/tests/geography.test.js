import {test} from 'node:test';
import assert from 'node:assert/strict';
import {locationFor,project,outlinePath,views,outline} from '../src/geography.js';
test('100 fictional locations are stable, unique and within the close-up',()=>{
 const positions=new Set();const [w,s,e,n]=views.luzon.bounds;
 for(let id=1;id<=100;id++){
  const loc=locationFor(id);assert.deepEqual(loc,locationFor(id));
  assert.ok(loc.longitude>w&&loc.longitude<e&&loc.latitude>s&&loc.latitude<n);
  assert.match(loc.label,/^TX-[A-Z]+-[0-9]{4}/);positions.add(`${loc.longitude},${loc.latitude}`);
 }
 assert.equal(positions.size,100);
});
test('projection centers map and keeps site coordinates visible',()=>{
 assert.deepEqual(project(5,5,[0,0,10,10]),[400,240]);
 for(let id=1;id<=100;id++) {const loc=locationFor(id),[x,y]=project(loc.longitude,loc.latitude,views.luzon.bounds);assert.ok(x>0&&x<800&&y>0&&y<480);}
});
test('bundled Philippines outline produces finite closed paths for both views',()=>{
 assert.equal(outline.type,'MultiPolygon');
 for(const view of Object.values(views)){const path=outlinePath(view.bounds);assert.ok(path.startsWith('M'));assert.ok(path.endsWith('Z'));assert.ok(!/NaN|Infinity/.test(path));}
});

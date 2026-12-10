import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../public/utility-state.js';
import {locationFor,outlinePath,views} from '../src/geography.js';
const snapshot=(revision=1,sample=revision,run_id='run-a',count=2)=>({revision,sample,run_id,sites:Array.from({length:count},(_,i)=>({id:i+1,temperature:60+revision}))});

test('shared selection is preserved across samples and falls back only when site disappears',()=>{
 const store=globalThis.createUtilityState();store.apply(snapshot(),1);store.select(2);
 store.apply(snapshot(2),2);assert.equal(store.getState().selected,2);
 store.select(999);assert.equal(store.getState().selected,2);
 store.apply(snapshot(3,3,'run-a',1),3);assert.equal(store.getState().selected,1);
});
test('a slow old poll cannot overwrite a scenario reset with a higher revision',()=>{
 const store=globalThis.createUtilityState();store.apply(snapshot(10,10),1);
 store.apply(snapshot(11,1),3);assert.equal(store.apply(snapshot(10,10),2),false);
 assert.equal(store.getState().snapshot.sample,1);
});
test('newer backend revision takes precedence even if its request started earlier',()=>{
 const store=globalThis.createUtilityState();store.apply(snapshot(10),5);
 assert.equal(store.apply(snapshot(11),4),true);assert.equal(store.getState().snapshot.revision,11);
});
test('backend restart is accepted without allowing late responses from the prior run',()=>{
 const store=globalThis.createUtilityState();store.apply(snapshot(20),1);
 store.apply(snapshot(1,1,'run-b'),3);assert.equal(store.apply(snapshot(21),2),false);
 assert.equal(store.getState().snapshot.run_id,'run-b');
});
test('stale failure retains exact values; late old failures cannot mark recovered data stale',()=>{
 const store=globalThis.createUtilityState();store.apply(snapshot(1),1);store.fail('Backend unavailable',2);
 assert.equal(store.getState().stale,true);assert.equal(store.getState().snapshot.sites[0].temperature,61);
 store.apply(snapshot(2),3);store.fail('Late failure',2);assert.equal(store.getState().stale,false);
});
test('all subscribers receive the same snapshot and selection atomically',()=>{
 const store=globalThis.createUtilityState();const a=[],b=[];
 store.subscribe(s=>a.push(s));store.subscribe(s=>b.push(s));store.apply(snapshot(),1);store.select(2);
 assert.deepEqual(a,b);assert.equal(a.at(-1),b.at(-1));assert.equal(a.at(-1).selected,2);
});
test('executive offline map uses exactly the original demo fictional geography',()=>{
 const map=JSON.parse(readFileSync(new URL('../public/fleet-map.json',import.meta.url)));
 assert.equal(map.outline,outlinePath(views.luzon.bounds));assert.equal(map.points.length,100);
 for(const point of map.points){const original=locationFor(point.id);assert.equal(point.latitude,original.latitude);assert.equal(point.longitude,original.longitude);}
});

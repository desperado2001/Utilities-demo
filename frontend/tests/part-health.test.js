import test from 'node:test';import assert from 'node:assert/strict';
import {partHealth} from '../src/part-health.js';
import registry from '../src/data/asset-registry.json' with {type:'json'};
import {locationFor} from '../src/geography.js';
const site={temperature:90,expected_temperature:68,thermal_residual:22,load:62,ambient:30,voltage:109.8,anomaly:true,score:-.07};
test('thermal components expose exact captured site readings without inventing component diagnosis',()=>{
 const health=partHealth(site,'radiator');assert.equal(health.componentVerified,false);assert.match(health.status,/Asset ML anomaly/);
 assert.equal(health.readings.find(r=>r.key==='thermal_residual').value,22);assert.ok(!health.readings.some(r=>r.key==='voltage'));
});
test('uninstrumented components never receive a healthy or failed assessment',()=>{
 for(const part of ['cabinet','foundation'])for(const anomaly of [false,true]){
  const h=partHealth({...site,anomaly},part);assert.match(h.status,/Not assessed/);assert.deepEqual(h.readings,[]);assert.equal(h.componentVerified,false);
 }
});
test('bushing evidence stays electrical and stale values are clearly labeled',()=>{
 const h=partHealth(site,'bushing',true);assert.match(h.status,/STALE/);assert.deepEqual(h.readings.map(r=>r.key),['voltage','load']);assert.equal(h.readings[0].value,109.8);
});
test('100 unique location-based assets align with the existing fictional map',()=>{
 for(const field of ['asset_id','substation_id','feeder_id'])assert.equal(new Set(registry.map(a=>a[field])).size,100);
 for(const asset of registry){assert.match(asset.asset_id,/^TX-[A-Z]+-\d{4}$/);assert.match(asset.substation_id,/^SUB-[A-Z]+-\d{2}$/);const place=locationFor(asset.id);assert.equal(asset.longitude,place.longitude);assert.equal(asset.latitude,place.latitude);assert.equal(asset.name,place.label);assert.equal(asset.synthetic,true);}
 assert.equal(registry[0].asset_id,'TX-QC-4412');assert.equal(registry[0].area,'Diliman');
});

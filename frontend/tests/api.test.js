import {test} from 'node:test';
import assert from 'node:assert/strict';
import {api, health} from '../src/api.js';
test('fleet summary counts model anomalies',()=>assert.equal(health([{anomaly:false},{anomaly:true},{anomaly:true}]),2));
test('API surfaces failure instead of presenting success',async()=>{global.fetch=async()=>({ok:false,status:503});await assert.rejects(api('state'),/503/);});
test('controls are sent as JSON',async()=>{global.fetch=async(url,options)=>{assert.equal(url,'/api/controls');assert.deepEqual(JSON.parse(options.body),{wan:false});return {ok:true,json:async()=>({wan:false})};};assert.deepEqual(await api('controls',{wan:false}),{wan:false});});

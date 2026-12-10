export const PARTS={
 tank:{name:'Transformer tank',context:'Oil temperature, loading and thermal residual',fields:['temperature','expected_temperature','thermal_residual','load']},
 radiator:{name:'Cooling radiator',context:'Associated transformer thermal evidence; no radiator-specific sensor',fields:['temperature','expected_temperature','thermal_residual','ambient']},
 bushing:{name:'High voltage bushing',context:'Associated electrical readings; insulation condition is not measured',fields:['voltage','load']},
 cabinet:{name:'Control cabinet',context:'No cabinet-specific health sensors in this demo',fields:[]},
 foundation:{name:'Concrete foundation',context:'No structural health sensors in this demo',fields:[]}
};
const labels={temperature:['Oil temperature','C'],expected_temperature:['Expected oil temperature','C'],thermal_residual:['Thermal residual','C'],load:['Loading','%'],ambient:['Ambient','C'],voltage:['Voltage','kV']};
export function partHealth(site,part,stale=false){
 const config=PARTS[part]||PARTS.tank;
 return {name:config.name,status:stale?'STALE - last readings only':!config.fields.length?'Not assessed - no component sensors':site.anomaly?'Asset ML anomaly - component inspection needed':'Asset within learned baseline - component condition unverified',context:config.context,
  readings:config.fields.map(key=>({key,label:labels[key][0],unit:labels[key][1],value:site[key]})),
  componentVerified:false,unavailable:!config.fields.length};
}

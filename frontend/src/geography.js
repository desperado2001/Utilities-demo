import {fictionalLocation} from './locations.js';
import philippines from './data/philippines.json' with {type:'json'};
import registry from './data/asset-registry.json' with {type:'json'};

export const outline = philippines;
export const views = {
 luzon:{label:'Metro Manila & nearby provinces',bounds:[120.45,13.87,121.48,15.18]},
 philippines:{label:'Philippines',bounds:[116.5,4.5,127.5,20.8]},
};
export function locationFor(id) {
 return {...fictionalLocation(id),area:registry[id-1].area,label:registry[id-1].name};
}
export function project(lon,lat,bounds,width=800,height=480) {
 const [west,south,east,north]=bounds;
 const ratio=Math.cos((north+south)/2*Math.PI/180);
 const scale=Math.min(width/((east-west)*ratio),height/(north-south));
 return [(width-(east-west)*ratio*scale)/2+(lon-west)*ratio*scale,(height-(north-south)*scale)/2+(north-lat)*scale];
}
export function outlinePath(bounds,width=800,height=480) {
 const polygons=outline.type==='MultiPolygon'?outline.coordinates:[outline.coordinates];
 return polygons.flatMap(p=>p.map(ring=>ring.map(([lon,lat],i)=>`${i?'L':'M'}${project(lon,lat,bounds,width,height).map(n=>n.toFixed(2)).join(',')}`).join(' ')+' Z')).join(' ');
}

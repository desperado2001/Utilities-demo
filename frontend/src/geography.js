import philippines from './data/philippines.json' with {type:'json'};

// City-area anchors only. These are not utility assets or franchise boundaries.
const areas = [
 ['Quezon City','Metro Manila',121.055,14.648],['Pasig','Metro Manila',121.083,14.578],
 ['Makati','Metro Manila',121.029,14.555],['Taguig','Metro Manila',121.067,14.521],
 ['Valenzuela','Metro Manila',120.986,14.700],['Marikina','Metro Manila',121.108,14.642],
 ['Muntinlupa','Metro Manila',121.041,14.409],['Malolos','Bulacan',120.813,14.853],
 ['Baliwag','Bulacan',120.901,14.958],['San Jose del Monte','Bulacan',121.068,14.813],
 ['Dasmariñas','Cavite',120.940,14.330],['General Trias','Cavite',120.920,14.350],
 ['Silang','Cavite',120.970,14.230],['Antipolo','Rizal',121.176,14.587],
 ['Taytay','Rizal',121.133,14.558],['Santa Rosa','Laguna',121.087,14.287],
 ['Calamba','Laguna',121.165,14.190],['Cabuyao','Laguna',121.123,14.265],
 ['Santo Tomas','Batangas',121.140,14.110],['Tanauan','Batangas',121.130,14.080],
];
export const outline = philippines;
export const views = {
 luzon:{label:'Metro Manila & nearby provinces',bounds:[120.45,13.87,121.48,15.18]},
 philippines:{label:'Philippines',bounds:[116.5,4.5,127.5,20.8]},
};
export function locationFor(id) {
 const [area,province,lon,lat]=areas[(id-1)%areas.length];
 const group=Math.floor((id-1)/areas.length);
 const angle=(id*137.508)*Math.PI/180;
 const radius=group===0?0:0.008+group*0.006;
 return {area,province,longitude:lon+Math.cos(angle)*radius,latitude:lat+Math.sin(angle)*radius,label:`SIM ${area} ${String(id).padStart(3,'0')}`};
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

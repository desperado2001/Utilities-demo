import React,{useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {PARTS,partHealth} from './part-health';
import './twin.css';

export default function Twin({site,stale=false}){
 const host=useRef(),sceneState=useRef();
 const [part,setPart]=useState('tank'),[error,setError]=useState('');
 useEffect(()=>{
  const element=host.current;let renderer;
  try{renderer=new THREE.WebGLRenderer({antialias:true});}catch{setError('3D unavailable. Use the part buttons below to inspect associated readings.');return;}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5));renderer.domElement.setAttribute('aria-label','Interactive transformer parts');element.append(renderer.domElement);
  const scene=new THREE.Scene();scene.background=new THREE.Color('#071d36');
  const camera=new THREE.PerspectiveCamera(40,1,0.1,100);camera.position.set(-7,5,8);
  const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,1.4,0);controls.enableDamping=true;controls.minDistance=4;controls.maxDistance=24;
  scene.add(new THREE.HemisphereLight(0xffffff,0x23364f,3));
  const light=new THREE.DirectionalLight(0xffffff,3);light.position.set(-5,8,6);scene.add(light,new THREE.GridHelper(14,14,0x217a9b,0x193b57));
  const meshes=[];
  function add(part,geometry,color,position){const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,roughness:.65}));mesh.position.set(...position);mesh.userData.part=part;mesh.userData.color=color;scene.add(mesh);meshes.push(mesh);return mesh;}
  function box(part,position,size,color){return add(part,new THREE.BoxGeometry(...size),color,position);}
  box('tank',[0,1.3,0],[3,2,2],0x35b9cf);
  box('foundation',[0,.15,0],[4,.3,3],0x65748a);
  for(let i=0;i<9;i++)box('radiator',[-1.75,1,-.9+i*.22],[.4,1.5,.1],0x6293ac);
  for(let i=-1;i<=1;i++)add('bushing',new THREE.CylinderGeometry(.16,.23,1,12),0xd2b389,[i,2.8,0]);
  box('cabinet',[3,.95,0],[.8,1.8,.9],0x9eb5c8);
  const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();let down=null;
  function hitAt(x,y){const r=renderer.domElement.getBoundingClientRect();if(!r.width||!r.height)return null;pointer.set((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);camera.updateMatrixWorld();scene.updateMatrixWorld(true);ray.setFromCamera(pointer,camera);return ray.intersectObjects(meshes,false)[0]?.object;}
  const onDown=e=>{down={x:e.clientX,y:e.clientY};};
  const onUp=e=>{if(!down||Math.hypot(e.clientX-down.x,e.clientY-down.y)>5){down=null;return;}down=null;const hit=hitAt(e.clientX,e.clientY);if(hit)setPart(hit.userData.part);};
  const onMove=e=>{renderer.domElement.style.cursor=hitAt(e.clientX,e.clientY)?'pointer':'grab';};
  renderer.domElement.addEventListener('pointerdown',onDown,true);renderer.domElement.addEventListener('pointerup',onUp);renderer.domElement.addEventListener('pointermove',onMove);
  const resize=new ResizeObserver(()=>{const w=element.clientWidth,h=element.clientHeight;if(w&&h){renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();}});resize.observe(element);
  let frame;function draw(){controls.update();if(element.clientWidth&&element.clientHeight)renderer.render(scene,camera);frame=requestAnimationFrame(draw);}draw();
  sceneState.current={meshes,camera,controls,renderer,scene};
  return()=>{sceneState.current=null;cancelAnimationFrame(frame);resize.disconnect();controls.dispose();renderer.domElement.removeEventListener('pointerdown',onDown,true);renderer.domElement.removeEventListener('pointerup',onUp);renderer.domElement.removeEventListener('pointermove',onMove);scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});renderer.dispose();renderer.domElement.remove();};
 },[]);
 useEffect(()=>{for(const mesh of sceneState.current?.meshes||[]){mesh.material.color.setHex(mesh.userData.part==='tank'&&site?.anomaly?0xe76a57:mesh.userData.color);mesh.material.emissive.setHex(mesh.userData.part===part?0x005878:0);}},[part,site?.anomaly]);
 if(!site)return <p>Connecting to selected asset...</p>;
 const health=partHealth(site,part,stale);
 return <section className="part-twin" data-part={part} data-site={site.id} data-sample={site.sample}>
  <div className="twin" ref={host}>{error&&<p role="alert">{error}</p>}</div>
  <p className="part-caption">Drag to orbit · Scroll to zoom · Click the tank, cooling fins, bushings, cabinet or foundation. Selected parts glow blue.</p>
  <div className="part-buttons" aria-label="Transformer parts">{Object.entries(PARTS).map(([id,p])=><button key={id} aria-pressed={id===part} onClick={()=>setPart(id)}>{p.name}</button>)}</div>
  <section className="part-health" aria-live="polite"><h3>{health.name}</h3><strong data-testid="part-status">{health.status}</strong><p>{health.context}</p>
   <div className="part-values">{health.readings.map(r=><div key={r.key}><span>{r.label}</span><strong data-field={r.key}>{r.value} {r.unit}</strong></div>)}</div>
   {health.unavailable&&<p>No component measurements available. This part's health is not assessed.</p>}
   <p className="part-caption">{site.name} · {site.substation_id} · Sample {site.sample} · ML score {site.score}. Synthetic asset-level evidence; component failure is not confirmed.</p>
  </section>
 </section>;
}

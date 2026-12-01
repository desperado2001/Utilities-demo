import React, {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';

export default function Twin({anomaly}) {
  const host = useRef();
  const [selected, select] = useState('Transformer T1');
  const [error, setError] = useState(false);
  useEffect(() => {
    const element = host.current;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({antialias:false}); } catch { setError(true); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    element.appendChild(renderer.domElement);
    const scene = new THREE.Scene(); scene.background = new THREE.Color('#071d36');
    const camera = new THREE.PerspectiveCamera(40,1,0.1,100); camera.position.set(8,6,9);
    const controls = new OrbitControls(camera, renderer.domElement); controls.target.set(0,1,0); controls.enableDamping=true;
    scene.add(new THREE.HemisphereLight(0xffffff,0x23364f,3));
    const light = new THREE.DirectionalLight(0xffffff,3); light.position.set(4,8,4); scene.add(light);
    scene.add(new THREE.GridHelper(14,14,0x217a9b,0x193b57));
    const parts=[];
    function box(name,x,y,z,w,h,d,color) {
      const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d), new THREE.MeshStandardMaterial({color,roughness:0.7}));
      mesh.position.set(x,y,z); mesh.name=name; scene.add(mesh); parts.push(mesh); return mesh;
    }
    box('Transformer T1',0,1.25,0,3,2,2,anomaly?0xe76a57:0x35b9cf);
    box('Concrete foundation',0,0.15,0,4,0.3,3,0x65748a);
    for(let i=0;i<9;i++) box('Cooling radiator',-1.7,0.9,-0.9+i*0.22,0.3,1.4,0.09,0x6293ac);
    for(let i=-1;i<=1;i++) {
      const insulator=new THREE.Mesh(new THREE.CylinderGeometry(0.14,0.2,1,8),new THREE.MeshStandardMaterial({color:0xd2b389}));
      insulator.position.set(i,2.7,0); insulator.name='High voltage bushing'; scene.add(insulator); parts.push(insulator);
    }
    box('Control cabinet',3,0.9,0,0.7,1.8,0.8,0x9eb5c8);
    const ray=new THREE.Raycaster(); const pointer=new THREE.Vector2();
    const click=e=>{const r=renderer.domElement.getBoundingClientRect(); pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1); ray.setFromCamera(pointer,camera); const hit=ray.intersectObjects(parts)[0]; if(hit) select(hit.object.name);};
    renderer.domElement.addEventListener('click',click);
    const resize=new ResizeObserver(()=>{const w=element.clientWidth,h=element.clientHeight; renderer.setSize(w,h); camera.aspect=w/h; camera.updateProjectionMatrix();}); resize.observe(element);
    let frame; const draw=()=>{controls.update(); renderer.render(scene,camera); frame=requestAnimationFrame(draw);}; draw();
    return ()=>{cancelAnimationFrame(frame);resize.disconnect();controls.dispose();renderer.domElement.removeEventListener('click',click);scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});renderer.dispose();renderer.domElement.remove();};
  },[anomaly]);
  return <><div className="twin" ref={host}>{error&&<p>3D unavailable. Telemetry and AI remain operational.</p>}</div><div className="caption">{selected} · Drag to orbit · Scroll to zoom · Click equipment</div></>;
}

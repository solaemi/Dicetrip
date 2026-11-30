// DICE TRIP — 사실적인 3D 주사위 (three.js). 눈은 0~5, 마주보는 면의 합은 5 (0↔5, 1↔4, 2↔3)
import {WebGLRenderer,Scene,PerspectiveCamera,HemisphereLight,DirectionalLight,AmbientLight,Mesh,PlaneGeometry,ShadowMaterial,
  MeshPhysicalMaterial,CanvasTexture,SRGBColorSpace,PCFShadowMap,ACESFilmicToneMapping,Euler,Quaternion,Vector3} from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const FACE=[1,4,2,3,0,5]; // three.js 면 순서 +x,-x,+y,-y,+z,-z
const UP={2:[0,0,0],3:[Math.PI,0,0],1:[0,0,Math.PI/2],4:[0,0,-Math.PI/2],0:[-Math.PI/2,0,0],5:[Math.PI/2,0,0]};
const PIPS={1:[[.5,.5]],2:[[.27,.27],[.73,.73]],3:[[.27,.27],[.5,.5],[.73,.73]],4:[[.27,.27],[.73,.27],[.27,.73],[.73,.73]],5:[[.27,.27],[.73,.27],[.5,.5],[.27,.73],[.73,.73]]};

function faceCanvas(n,bump){
  const S=256,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d');
  if(bump){x.fillStyle='#fff';x.fillRect(0,0,S,S)}
  else{const g=x.createRadialGradient(S*.42,S*.38,S*.05,S/2,S/2,S*.75);g.addColorStop(0,'#fffef9');g.addColorStop(1,'#ece5d4');x.fillStyle=g;x.fillRect(0,0,S,S)}
  if(n===0){ // 지구본 면
    const r=S*.3,cx=S/2,cy=S/2;x.lineWidth=S*.035;
    if(bump){x.strokeStyle='#000';x.fillStyle='#777'}else{const g=x.createRadialGradient(cx-r*.3,cy-r*.3,r*.1,cx,cy,r);g.addColorStop(0,'#5fa8ff');g.addColorStop(1,'#1c56c4');x.fillStyle=g;x.strokeStyle='#123a8c'}
    x.beginPath();x.arc(cx,cy,r,0,7);x.fill();x.stroke();
    x.strokeStyle=bump?'#000':'rgba(255,255,255,.85)';x.lineWidth=S*.018;
    x.beginPath();x.ellipse(cx,cy,r*.42,r,0,0,7);x.stroke();
    for(const k of [-.5,0,.5]){const yy=cy+k*r,w=Math.sqrt(1-k*k)*r;x.beginPath();x.moveTo(cx-w,yy);x.lineTo(cx+w,yy);x.stroke()}
    return c;
  }
  const red=n===1,rad=S*(red?.12:.085);
  for(const [px,py] of PIPS[n]){
    const X=px*S,Y=py*S;
    if(bump){const g=x.createRadialGradient(X,Y,0,X,Y,rad);g.addColorStop(0,'#000');g.addColorStop(.75,'#222');g.addColorStop(1,'#fff');x.fillStyle=g}
    else{const g=x.createRadialGradient(X-rad*.25,Y-rad*.25,rad*.1,X,Y,rad);
      if(red){g.addColorStop(0,'#7a0716');g.addColorStop(.7,'#b4142a');g.addColorStop(1,'#d9566a')}else{g.addColorStop(0,'#05070d');g.addColorStop(.7,'#1a2033');g.addColorStop(1,'#59607a')}x.fillStyle=g}
    x.beginPath();x.arc(X,Y,rad,0,7);x.fill();
  }
  return c;
}
function mats(renderer){
  return FACE.map(n=>{const map=new CanvasTexture(faceCanvas(n));map.colorSpace=SRGBColorSpace;map.anisotropy=renderer.capabilities.getMaxAnisotropy();
    const bump=new CanvasTexture(faceCanvas(n,true));
    return new MeshPhysicalMaterial({map,bumpMap:bump,bumpScale:3,roughness:.34,clearcoat:.55,clearcoatRoughness:.22})});
}
const easeOut=t=>1-Math.pow(1-t,3);

function mount(el){
  const renderer=new WebGLRenderer({antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=PCFShadowMap;
  renderer.toneMapping=ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  el.appendChild(renderer.domElement);renderer.domElement.style.cssText='width:100%;height:100%;display:block';
  const scene=new Scene(),cam=new PerspectiveCamera(30,2,.1,100);cam.position.set(0,3.7,2.9);cam.lookAt(0,.1,.2);
  scene.add(new HemisphereLight(0xffffff,0x6b7fa8,1.5));scene.add(new AmbientLight(0xffffff,.25));
  const sun=new DirectionalLight(0xffffff,2.4);sun.position.set(3,8,4);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:1,far:20});sun.shadow.radius=5;scene.add(sun);
  const floor=new Mesh(new PlaneGeometry(30,30),new ShadowMaterial({opacity:.38}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
  const geo=new RoundedBoxGeometry(1,1,1,6,.15),m=mats(renderer);
  const dice=[0,1].map(i=>{const d=new Mesh(geo,m);d.castShadow=true;d.position.set(i?.8:-.8,.5,0);scene.add(d);return d});
  const size=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);cam.aspect=w/h;
    cam.fov=w/h<1.6?40:31;cam.updateProjectionMatrix();renderer.render(scene,cam)};
  const ro=new ResizeObserver(size);ro.observe(el);
  function target(v,yaw){const q=new Quaternion().setFromEuler(new Euler(...UP[v],'XYZ'));const qy=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),yaw);return new Euler().setFromQuaternion(qy.multiply(q),'XYZ')}
  function pose(a,b){[a,b].forEach((v,i)=>{const e=target(v,(i?-.25:.2));dice[i].rotation.copy(e);dice[i].position.set(i?.8:-.8,.5,i?.12:-.1)});renderer.render(scene,cam)}
  pose(1,1);
  function roll(a,b,ms=2000,reduce=false){
    if(reduce){pose(a,b);return Promise.resolve()}
    const plan=[a,b].map((v,i)=>{const yaw=(Math.random()-.5)*.9,te=target(v,yaw),k=()=>(5+Math.floor(Math.random()*4))*Math.PI*2*(Math.random()<.5?-1:1);
      const end=new Vector3(i?.8:-.8+(Math.random()-.5)*.1,.5,(Math.random()-.5)*.35),start=new Vector3(end.x-4.8-i*.5,.5,end.z+1.6);
      return {te,spin:[k()+Math.random(),k()+Math.random(),k()*.5],end,start,H:2.4+Math.random()*.6,delay:i*90,b:3+i}});
    const t0=performance.now();
    return new Promise(res=>{(function step(){
      const now=performance.now();let done=true;
      plan.forEach((p,i)=>{const d=dice[i],tt=Math.max(0,Math.min(1,(now-t0-p.delay)/ms));if(tt<1)done=false;
        const ex=easeOut(Math.min(1,tt*1.15)),er=1-Math.pow(1-tt,4.5);
        d.position.x=p.start.x+(p.end.x-p.start.x)*ex;d.position.z=p.start.z+(p.end.z-p.start.z)*ex;
        d.position.y=.5+p.H*Math.pow(1-tt,1.7)*Math.abs(Math.sin(Math.PI*p.b*Math.pow(tt,.7)));
        d.rotation.set(p.te.x+(1-er)*p.spin[0],p.te.y+(1-er)*p.spin[1],p.te.z+(1-er)*p.spin[2],'XYZ')});
      renderer.render(scene,cam);
      if(done){res()}else requestAnimationFrame(step)})()});
  }
  return {roll,pose};
}
window.Dice3D={mount};
window.dispatchEvent(new Event('dice3d-ready'));

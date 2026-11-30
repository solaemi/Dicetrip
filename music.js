// DICE TRIP — 오리지널 배경음악 (Web Audio로 실시간 연주, 외부 음원·저작권 없음)
// 지역마다 분위기가 바뀜: travel(출발) / asia / afr / eur(왈츠) / ame(보사노바) / oce(섬 우쿨렐레)
(()=>{
const STY={
 travel:{key:60,bpm:104,steps:16,prog:[[0,4,7],[7,11,14],[9,12,16],[5,9,12]],scale:[0,2,4,7,9,12,14,16],lead:'marimba',comp:[0,6,8,14],ci:'uke',bass:[0,8,10],perc:'shaker',kick:[0,8]},
 asia:{key:62,bpm:88,steps:16,prog:[[0,4,7],[9,12,16],[5,9,12],[7,11,14]],scale:[0,2,4,7,9,12,14,16,19],lead:'koto',comp:[0,8],ci:'harp',bass:[0],perc:'wood',kick:[]},
 afr:{key:64,bpm:100,steps:16,prog:[[0,4,7],[1,5,8],[0,4,7],[-2,1,5]],scale:[0,1,4,5,7,8,10,12,13],lead:'ney',comp:[0,3,6,8,11,14],ci:'oud',bass:[0,6,8],perc:'darbuka',kick:[]},
 eur:{key:65,bpm:132,steps:12,prog:[[0,4,7],[7,11,14,17],[0,4,7],[5,9,12]],scale:[0,2,4,5,7,9,11,12,14],lead:'accordion',comp:[4,8],ci:'squeeze',bass:[0],perc:'none',kick:[0]},
 ame:{key:57,bpm:124,steps:16,prog:[[0,3,7,10],[5,9,12,15],[10,14,17,21],[3,7,10,14]],scale:[0,2,3,5,7,9,10,12,14],lead:'flute',comp:[0,3,6,10,12],ci:'nylon',bass:[0,6,8,14],perc:'shaker',kick:[0,8]},
 oce:{key:67,bpm:108,steps:16,prog:[[0,4,7],[9,12,16],[5,9,12],[7,11,14]],scale:[0,2,4,7,9,12,14,16],lead:'steel',comp:[2,6,10,14],ci:'uke',bass:[0,8],perc:'shaker',kick:[0,8]}
};
let ctx=null,master,rev,noise,on=false,style='travel',want='travel',step=0,bar=0,tNext=0,timer=null,motif=[],li=3;
let pref=true;try{pref=localStorage.getItem('dicetrip-music')!=='0'}catch(e){}
const mf=m=>440*2**((m-69)/12),R=Math.random;
function init(){
  ctx=new (window.AudioContext||window.webkitAudioContext)();
  const comp=ctx.createDynamicsCompressor();master=ctx.createGain();master.gain.value=0;master.connect(comp);comp.connect(ctx.destination);
  rev=ctx.createConvolver();const n=ctx.sampleRate*2.4,ir=ctx.createBuffer(2,n,ctx.sampleRate);
  for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<n;i++)d[i]=(R()*2-1)*Math.pow(1-i/n,2.6)}
  rev.buffer=ir;const rg=ctx.createGain();rg.gain.value=.32;rev.connect(rg);rg.connect(master);
  noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const nd=noise.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=R()*2-1;
}
function out(node,wet){node.connect(master);if(wet){const g=ctx.createGain();g.gain.value=wet;node.connect(g);g.connect(rev)}}
function env(g,t,a,d,p){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(p,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)}
function osc(type,f,t,end){const o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);o.start(t);o.stop(end);return o}
function pluck(f,t,v,{br=2500,dec=.7,wet=.25,type='triangle',bend=0}={}){
  const g=ctx.createGain(),fl=ctx.createBiquadFilter();fl.type='lowpass';fl.frequency.setValueAtTime(br,t);fl.frequency.exponentialRampToValueAtTime(500,t+dec);
  const a=osc(type,f,t,t+dec+.1),b=osc('sawtooth',f*1.003,t,t+dec+.1);if(bend){a.frequency.setValueAtTime(f*bend,t);a.frequency.exponentialRampToValueAtTime(f,t+.12)}
  const bg=ctx.createGain();bg.gain.value=.25;a.connect(fl);b.connect(bg);bg.connect(fl);fl.connect(g);env(g,t,.004,dec,v);out(g,wet);
}
function tone(f,t,v,dur,{type='sine',att=.05,vib=0,wet=.35,slide=0,trem=0,cut=0}={}){
  const g=ctx.createGain(),o=osc(type,f,t,t+dur+.4);if(slide){o.frequency.setValueAtTime(f*slide,t);o.frequency.exponentialRampToValueAtTime(f,t+.14)}
  if(vib){const l=osc('sine',5.2,t,t+dur+.4),lg=ctx.createGain();lg.gain.value=f*vib;l.connect(lg);lg.connect(o.frequency)}
  let node=o;if(cut){const fl=ctx.createBiquadFilter();fl.type='lowpass';fl.frequency.value=cut;o.connect(fl);node=fl}
  if(trem){const l=osc('sine',6,t,t+dur+.4),lg=ctx.createGain();lg.gain.value=v*.35;l.connect(lg);lg.connect(g.gain)}
  node.connect(g);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+att);g.gain.setValueAtTime(v,t+dur);g.gain.exponentialRampToValueAtTime(.0001,t+dur+.35);out(g,wet);
}
function hit(t,v,freq,q,dec,type='bandpass'){const s=ctx.createBufferSource();s.buffer=noise;const fl=ctx.createBiquadFilter();fl.type=type;fl.frequency.value=freq;fl.Q.value=q;const g=ctx.createGain();env(g,t,.002,dec,v);s.connect(fl);fl.connect(g);out(g,.1);s.start(t);s.stop(t+dec+.05)}
function drum(t,v,f0,f1,dec){const g=ctx.createGain(),o=osc('sine',f0,t,t+dec+.05);o.frequency.exponentialRampToValueAtTime(f1,t+dec*.6);o.connect(g);env(g,t,.003,dec,v);out(g,0)}
const LEAD={
 marimba:(f,t,d)=>{tone(f,t,.16,.05,{att:.005,wet:.3});tone(f*4,t,.03,.02,{att:.003,wet:.2})},
 koto:(f,t,d)=>pluck(f,t,.17,{br:4200,dec:1.3,wet:.4,bend:1.012}),
 ney:(f,t,d)=>{tone(f,t,.12,d,{att:.08,vib:.007,wet:.45});hit(t,.02,f*2,1,d,'bandpass')},
 accordion:(f,t,d)=>{tone(f,t,.06,d,{type:'sawtooth',att:.03,cut:1900,trem:1,wet:.25});tone(f*1.005,t,.05,d,{type:'sawtooth',att:.03,cut:1900,wet:.2})},
 flute:(f,t,d)=>tone(f,t,.13,d,{att:.06,vib:.005,wet:.45}),
 steel:(f,t,d)=>tone(f,t,.12,d*1.3,{type:'triangle',att:.02,slide:.93,vib:.004,wet:.45})
};
const COMP={
 uke:(f,t)=>pluck(f,t,.07,{br:3200,dec:.45,wet:.2}),
 harp:(f,t)=>pluck(f,t,.06,{br:3600,dec:1.4,wet:.45}),
 oud:(f,t)=>pluck(f,t,.06,{br:2000,dec:.4,wet:.2,type:'sawtooth'}),
 squeeze:(f,t)=>tone(f,t,.035,.2,{type:'sawtooth',att:.01,cut:1600,wet:.15}),
 nylon:(f,t)=>pluck(f,t,.065,{br:1700,dec:.8,wet:.3})
};
function newMotif(s,keepHead){
  const m=keepHead?motif.slice():new Array(s.steps).fill(null),from=keepHead?Math.floor(s.steps/2):0;
  for(let st=from;st<s.steps;st+=2){m[st]=null;if(R()<(st%4===0?.62:.34)){li=Math.max(0,Math.min(s.scale.length-1,li+[-2,-1,-1,0,1,1,2][Math.floor(R()*7)]));m[st]=li}}
  if(!keepHead&&m[0]===null)m[0]=li;motif=m;
}
function tick(){
  while(tNext<ctx.currentTime+.12){
    if(step===0){if(want!==style){style=want;bar=0}const s=STY[style];if(bar%4===0)newMotif(s,false);else if(bar%4===2)newMotif(s,true);
      const ch=s.prog[bar%s.prog.length],len=60/s.bpm/4*s.steps;ch.slice(0,3).forEach(n=>tone(mf(s.key+n-12),tNext,.018,len*.9,{att:.4,wet:.6,cut:1200,type:'triangle'}))}
    const s=STY[style],ch=s.prog[bar%s.prog.length],dt=60/s.bpm/4,t=tNext;
    if(s.bass.includes(step))pluck(mf(s.key-24+ch[0]+(s.bass.indexOf(step)%2?7:0)),t,.16,{br:500,dec:.5,wet:0,type:'sine'});
    if(s.comp.includes(step))ch.forEach((n,i)=>COMP[s.ci](mf(s.key+n),t+i*.014));
    if(s.kick.includes(step))drum(t,.32,120,45,.25);
    if(s.perc==='shaker'&&step%2===0)hit(t,step%8===4?.05:.025,6500,1.2,.05);
    if(s.perc==='wood'&&[0,6,10].includes(step))tone(1100,t,.05,.01,{att:.002,wet:.3});
    if(s.perc==='darbuka'){if([0,7].includes(step))drum(t,.28,150,90,.22);if([4,10,12,14].includes(step))hit(t,.06,3500,1,.06,'highpass')}
    const m=motif[step];if(m!=null)LEAD[s.lead](mf(s.key+12+s.scale[m]),t,dt*2.4);
    tNext+=dt;step++;if(step>=s.steps){step=0;bar++}
  }
}
function start(){
  if(!pref)return;try{if(!ctx)init()}catch(e){return}
  ctx.resume();if(on)return;on=true;tNext=ctx.currentTime+.08;step=0;
  master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setValueAtTime(master.gain.value,ctx.currentTime);master.gain.linearRampToValueAtTime(.7,ctx.currentTime+1.5);
  clearInterval(timer);timer=setInterval(tick,25);
}
function stop(){if(!ctx||!on)return;on=false;master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setValueAtTime(master.gain.value,ctx.currentTime);master.gain.linearRampToValueAtTime(0,ctx.currentTime+.4);setTimeout(()=>{if(!on){clearInterval(timer);ctx.suspend()}},450)}
function chime(){if(!on)return;const t=ctx.currentTime+.02;tone(mf(88),t,.09,.5,{att:.01,wet:.5});tone(mf(84),t+.55,.09,.8,{att:.01,wet:.5})}
document.addEventListener('visibilitychange',()=>{if(!ctx)return;if(document.hidden)ctx.suspend();else if(on)ctx.resume()});
window.Music={start,stop,chime,
  toggle(){pref=!pref;try{localStorage.setItem('dicetrip-music',pref?'1':'0')}catch(e){}if(pref)start();else stop();return pref},
  isOn:()=>pref,region(r){want=STY[r]?r:'travel'}};
})();

{
// One continuous scene: dunes of fine sand-like particles. Every few seconds a drop
// of light falls onto the dunes and a ripple runs out across them.
const cv=document.getElementById('field');
const cx=cv.getContext('2d');
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
let W=0,H=0,dpr=1,pts=null,stars=[],t=0,run=true,raf=0,img=null,buf=null;
const rnd=(a,b)=>a+Math.random()*(b-a);
const gauss=()=>{let u=0,v=0;while(!u)u=Math.random();while(!v)v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(6.2832*v)};

// ridge lines the sand gathers along (world x -> z)
const ridges=[
  x=>.55+.25*Math.sin(x*.9+.6)+.08*Math.sin(x*2.3),
  x=>1.25+.35*Math.sin(x*.55-1.2)+.1*Math.sin(x*1.7+2),
  x=>2.2+.45*Math.sin(x*.45+2.4)+.12*Math.sin(x*1.3),
  x=>3.4+.5*Math.sin(x*.35-.4)
];
const IMP={x:.35,z:1.5}; // where the drop lands
const hill=(x,z)=>Math.sin(x*.7+z*.9)*.22+Math.sin(x*.31-z*.6+1)*.35+Math.sin(x*1.9-z*1.4)*.05;

function proj(x,y,z){const f=1/(z+.9);return [W*.5+x*f*W*.42, H*.2-y*f*H*.5+f*H*.4]}

function build(){
  dpr=Math.min(devicePixelRatio||1,2);
  W=cv.clientWidth;H=cv.clientHeight;
  cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
  img=cx.createImageData(cv.width,cv.height);buf=new Uint32Array(img.data.buffer);
  const n=Math.round(Math.min(60000,W*H/14));
  pts=new Float32Array(n*4);
  for(let i=0;i<n;i++){
    const x=rnd(-4.2,4.2);let z;
    if(Math.random()<.72){const r=ridges[Math.floor(Math.random()*ridges.length)];z=r(x)+gauss()*(.05+.05*Math.random())}
    else z=Math.pow(Math.random(),1.3)*4.6;
    const wide=(z+.9)/.9;
    pts[i*4]=x*Math.min(wide,2.2);pts[i*4+1]=z;pts[i*4+2]=Math.random();pts[i*4+3]=gauss()*.015;
  }
  stars=Array.from({length:Math.round(W*H/7000)},()=>[Math.random(),Math.pow(Math.random(),1.4)*.5,Math.random()]);
}

function plot(x,y,a,s){
  x=Math.round(x*dpr);y=Math.round(y*dpr);
  const w=cv.width,h=cv.height;
  for(let dy=0;dy<s;dy++)for(let dx=0;dx<s;dx++){
    const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=w||Y>=h)continue;
    const k=Y*w+X,o=buf[k]&255,v=Math.min(255,o+a*255)|0;
    buf[k]=0xff000000|(v<<16)|(v<<8)|v;
  }
}

function draw(){
  if(!buf)return;
  buf.fill(0xff000000);
  const cycle=6.5,ph=still?2.2:(t%cycle); // seconds into the current drop cycle
  const s=dpr>1.4?2:1;
  for(const st of stars)plot(st[0]*W,st[1]*H,.12+.3*Math.abs(Math.sin(st[2]*20+t*.5)),1);
  // ripple after the impact (impact at ph=1.2)
  const rt=ph-1.2, R=rt>0?rt*1.1:-9, amp=rt>0?.09*Math.exp(-rt*.55):0;
  const drift=still?0:t*.03;
  for(let i=0;i<pts.length;i+=4){
    const x=pts[i],z=pts[i+1];
    const dx=x-IMP.x,dz=(z-IMP.z)*1.6,d=Math.sqrt(dx*dx+dz*dz);
    let y=hill(x+drift,z)+pts[i+3],glow=0;
    if(amp){const w=d-R;if(w>-1.2&&w<.4){const e=Math.exp(-w*w*6);y+=amp*Math.sin(w*9)*e;glow=e*amp*6}}
    const p=proj(x,y,z);
    if(p[0]<-2||p[0]>W+2||p[1]<0||p[1]>H)continue;
    const depth=1-z/4.8;
    const a=(.10+.30*depth*depth)*(.5+.5*pts[i+2])+glow*.5;
    plot(p[0],p[1],a,z<.7?s+1:s);
  }
  // the drop: a thin column of particles falling to the impact point
  const base=hill(IMP.x+drift,IMP.z);
  if(ph<1.25){
    const top=proj(IMP.x,base+2.2,IMP.z),bot=proj(IMP.x,base,IMP.z);
    const u=Math.min(1,ph/1.2),head=top[1]+(bot[1]-top[1])*u*u;
    for(let j=0;j<80;j++){const q=j/80;plot(top[0]+gauss()*1.4*q,head-q*q*H*.12,.95*(1-q),s+1)}
  }
  if(rt>0&&rt<.6){const b=proj(IMP.x,base,IMP.z);for(let j=0;j<70;j++){const an=Math.random()*6.28,r=rt*40*Math.random();plot(b[0]+Math.cos(an)*r*1.8,b[1]-Math.abs(Math.sin(an))*r,.8*(1-rt/.6),s)}}
  cx.putImageData(img,0,0);
}

function loop(){t+=.016;draw();if(run&&!still)raf=requestAnimationFrame(loop)}
const ro=new ResizeObserver(()=>{build();draw()});ro.observe(cv);
const io=new IntersectionObserver(e=>{run=e[0].isIntersecting;cancelAnimationFrame(raf);if(run&&!still)raf=requestAnimationFrame(loop)});io.observe(cv);
}

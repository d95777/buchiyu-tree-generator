import {boughTree} from './boughs.js';
import {boughMaterials} from './bough-materials.js';
import {sculptedTree} from './sculpted.js';
import {sculptedMaterials} from './sculpted-materials.js';
import * as T from 'three';
import {Surface,trunk} from './pine.js';
import {random} from './textures.js';
import {groveMaterials} from './grove-materials.js';

// 图鉴配方顺序固定，便于旧参数文件继续按编号加载。
export const additions=[
 ['临崖古松','松科　/　松属','cliff',1,782,7.4,1.15,1.12,10,4,-16,true],
 ['海岸风松','松科　/　松属','coast',1,3712,7.8,1.08,1.18,12,4,29,true],
 ['雪杉','松科　/　雪松属','snow',3,6325,12.6,.9,1.19,12,3,1,true],
 ['榆树','榆科　/　榆属','elm',1,312,9.2,1.06,1.1,12,4,4,false],
 ['千年古榕','桑科　/　榕属','banyan',1,7193,13.4,1.12,1.24,14,5,-3,true],
 ['桃花树','蔷薇科　/　桃属','peach',0,420,6,1,1,11,4,6,false],
 ['桂花树','木犀科　/　木犀属','osmanthus',2,512,7,1,1,13,4,-3,true],
 ['梅花树','蔷薇科　/　杏属','plum',0,536,4.7,1.05,1,10,4,-10,false]
].map(([name,family,id,season,seed,height,width,density,arms,forks,lean,evergreen])=>
 ({name,family,id,season,evergreen,base:{seed,height,girth:1,width,density,arms,forks,lean}}));

// 透明枝片从根部向外绘制，叶片、花瓣和花蕊都不依赖外部素材。
const boughIds=new Set(['coast','snow','plum']);
const sculptedIds=new Set(['cliff','peach','banyan']);
export function wildMaterials(id,season){
 if(boughIds.has(id))return boughMaterials(id,season);
 if(sculptedIds.has(id))return sculptedMaterials(id,season);
 const pine=['cliff','coast','snow'].includes(id),snow=id==='snow',sweet=id==='osmanthus';
 const bloom=(id==='peach'||id==='plum')&&season===0;
 const can=document.createElement('canvas');can.width=can.height=512;
 const c=can.getContext('2d'),r=random(801+id.length);
 function stroke(x,y,X,Y,w,color){
   c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.lineWidth=w;c.strokeStyle=color;c.stroke();
 }
 const green=pine?(snow?['#365b54','#508a7a','#83ada1']:['#1d553d','#427e43','#85b556']):
   sweet?['#225333','#3b7641','#82aa44']:id==='banyan'?['#265a35','#539143','#87b04e']:['#4d782c','#79aa3e','#a7cb58'];
 const palette=season===3?['#396360','#639693','#bfd6db']:
   season===2&&['elm','peach','plum'].includes(id)?['#ad491a','#f4932d','#ffce4e']:green;
 function flower(x,y,radius,pale){
   c.save();c.translate(x,y);c.rotate(r(0,6.28));
   for(let j=0;j<(sweet?4:5);j++){
     c.rotate(Math.PI*2/(sweet?4:5));c.beginPath();
     c.ellipse(0,-radius*.56,radius*.39,radius*.57,0,0,Math.PI*2);
     c.fillStyle=pale;c.fill();
   }
   c.beginPath();c.arc(0,0,radius*.23,0,Math.PI*2);c.fillStyle='#ffbb40';c.fill();
   if(!sweet)for(let j=0;j<9;j++){c.rotate(.698);stroke(0,0,0,-radius*.45,3,'#ffdd88')}
   c.restore();
 }
 if(!bloom&&season!==3){
   const tone=season===0?'#b7de65':season===2?'#ce9a34':null;
   if(tone)for(let i=0;i<palette.length;i++){
     palette[i]='#'+new T.Color(palette[i]).lerp(new T.Color(tone),(season===0?.09:.045)*(i+1)).getHexString();
   }
 }
 c.lineCap='round';
 for(let arm=-2;arm<=2;arm++){
   const x=254+arm*80,y=98+Math.abs(arm)*65+r(-14,18);
   stroke(256,507,x,y,pine?7:6,pine?'#395333':'#796139');
   if(pine){
     for(let j=0;j<145;j++){
       const t=r(.07,1),a=arm*.34+r(-1.28,1.28),h=r(31,93);
       const u=256+(x-256)*t,v=507+(y-507)*t;
       stroke(u,v,u+h*Math.sin(a),v-h*Math.cos(a),r(2,6),palette[Math.floor(r(0,3))]);
     }
   }else if(bloom){
     for(let j=0;j<5;j++){
       const t=.17+.2*j,plum=id==='plum';
       flower(256+(x-256)*t,507+(y-507)*t,r(26,47),plum?(r()<.5?'#e73455':'#ff7895'):(r()<.5?'#ff9ebc':'#ffdfdc'));
     }
   }else{
     for(let j=0;j<12;j++){
       const t=.19+.068*j,u=256+(x-256)*t,v=507+(y-507)*t;
       c.save();c.translate(u,v);c.rotate(arm*.3+(j%2?1:-1)*r(.4,1.25));
       const h=r(52,95),w=h*(id==='peach'?.23:.43);
       c.beginPath();c.moveTo(0,0);c.bezierCurveTo(w,-.21*h,w,-.68*h,0,-h);c.bezierCurveTo(-w,-.7*h,-w,-h*.16,0,0);
       c.fillStyle=palette[Math.floor(r(0,3))];c.fill();stroke(0,0,0,-h*.83,2,'#fffaaf77');c.restore();
       if(sweet&&season===2&&j%4===1)for(let k=0;k<4;k++)flower(u+r(-21,21),v+r(-17,17),r(8,15),'#ffcd55');
     }
   }
 }
 const map=new T.CanvasTexture(can);map.flipY=false;map.colorSpace=T.SRGBColorSpace;
 const mats=groveMaterials(id,season,map);
 if(season===3&&pine){
   // 雪仅覆盖向上的枝片，背阴的针叶仍能看到底色。
   const leaf=mats[1],compile=leaf.onBeforeCompile;
   leaf.onBeforeCompile=shader=>{
     compile(shader);
     shader.fragmentShader=shader.fragmentShader.replace('smoothstep(.36,.76,axis.y','smoothstep(.58,.94,axis.y').replace('cap*.94','cap*.65');
   };
 }
 return mats;
}

const V=(x,y,z)=>new T.Vector3(x,y,z),D=a=>V(Math.cos(a),0,Math.sin(a)),Y=V(0,1,0);
const add=(o,d,l,h=0)=>o.clone().addScaledVector(d,l).addScaledVector(Y,h);
const step=2.39996323;
export function wildTree(p,s,season){
 if(boughIds.has(s.id))return boughTree(s,p);
 if(sculptedIds.has(s.id))return sculptedTree(s,p);
 const {id}=s,coast=id==='coast',snow=id==='snow',pine=coast||snow||id==='cliff';
 const old=id==='banyan',plum=id==='plum',peach=id==='peach',sweet=id==='osmanthus';
 const flower=plum||peach,r=random(p.seed),f=random(p.seed+809);
 const wood=new Surface(),leaves=new Surface(),tube=trunk(wood,random(p.seed+557));
 function stem(line,r0,r1,sides){
   tube(line,line.map((_,i)=>p.girth*(r1+(r0-r1)*(1-i/(line.length-1))**1.11)),sides);
 }
 function limb(a,b,w,arc,n){
   const side=b.clone().sub(a).cross(Y).normalize(),phase=r(0,6.28);
   const line=Array.from({length:n+1},(_,i)=>{
     const t=i/n,k=Math.sin(Math.PI*t);
     return add(a.clone().lerp(b,t),side,k*.13*Math.sin(6*t+phase),k*arc);
   });
   stem(line,w,.012,w>.11?6:3);return line;
 }
 // 枝片始终从枝端起步，减少档位时按同一序列抽取。
 function pad(o,size,a,lift=0){
   const n=Math.max(4,Math.round((snow?8:pine?25:flower?9:21)*p.density*f(.8,1.15)));
   const tint=f(.85,1.18);
   for(let j=0;j<n;j++){
     const ang=a+(snow?f(-1.15,1.15):j*step+f(-.29,.29)),d=D(ang);
     const h=lift+(snow?f(-.28,.39):pine?f(.23,1.45):f(-.85,1.44));
     const axis=add(d,Y,h).normalize(),side=D(ang+Math.PI/2).applyAxisAngle(axis,f(-1.19,1.19));
     const norm=add(d,Y,pine?1:h+.64).normalize(),L=size*f(.73,1.18),start=leaves.pos.length/3;
     for(const t of [0,1])for(const u of [0,1]){
       const pt=add(add(o,axis,(t-.035)*L),side,(u-.5)*L*(pine?.87:1));
       const k=tint*(.84+.19*t);
       leaves.push(pt,norm,u,1-t,[k,k,k]);
     }
     leaves.index.forEach((arr,l)=>{if(j%[1,2,4][l]===0)arr.push(start,start+1,start+2,start+2,start+1,start+3)});
   }
 }
 const N=pine?24:14,H=pine?10:old?6:7.5,lean=Math.tan(p.lean*Math.PI/180);
 const radius=snow?.38:pine?.54:old?.97:sweet?.31:.37;
 const trunkLine=Array.from({length:N+1},(_,j)=>{
   const t=j/N,curve=flower?.73:.31;
   const bend=pine?(snow?.12*Math.sin(6*t):coast?.52*Math.sin(4*t)+1.42*t:1.05*Math.sin(5.32*t)-.83*Math.sin(t*9.4)):
     curve*(Math.sin(7*t)+.31*Math.sin(14*t));
   return V(bend+lean*(pine?8:6)*t,H*t-.08,(snow?.1:pine?.48:curve)*Math.sin((pine?7:8)*t));
 });
 stem(trunkLine,radius,pine?.045:.085,12);
 const twin=sweet?trunkLine.slice(2).map((v,i)=>add(v,D(.4),1.9*Math.sin(i*.156),-.06*i)):null;
 if(twin)stem(twin,.236,.045,9);
 for(let i=0;i<(old?14:8);i++){
   const d=D(i*step+r(-.16,.16)),len=(old?3.6:1.61)*r(.62,1.32);
   stem([Y.clone().multiplyScalar(radius*1.3),add(V(0,0,0),d,radius*.79,radius*.67),add(V(0,0,0),d,len*.64,radius*.17),add(V(0,0,0),d,len,-.08)],radius*.55,.022,6);
   if(old&&i<6)stem(trunkLine.slice(0,11).map((v,k)=>add(add(v,d,.85-.046*k),D(i+.48*k),.12)),.29,.083,6);
 }
 function aerial(q,a,i){
   const pillar=[0,3,5,8].includes(i);
   for(let j=0;j<4;j++){
     const ground=pillar&&j<2,drop=ground?q.y+.12:q.y*r(.22,.82),d=D(a+j*step);
     const heel=add(q,d,.38,-drop);
     stem([q,add(q,d,.17,-drop*.23),add(q,d,.31,-drop*.52),heel],ground?.12:.041,ground?.068:.004,6);
     if(ground)for(let k=0;k<3;k++)stem([add(heel,Y,.78),add(heel,D(a+k*step),.16,.3),add(heel,D(a+k*step),.65)],.087,.015,3);
   }
 }
 const count=p.arms*(snow?3:1);
 for(let j=0;j<count;j++){
   const t=j/count;
   let a=j*step+r(-.21,.21);
   if(coast)a=r(-1.21,1.21)+(j%5===1?Math.PI:0);
   if(id==='cliff'&&!j)a=Math.PI;
   const k=Math.round(pine?(snow?4+19*t:8+15*t):(flower?3+11*t:5+9*t));
   const q=twin&&j%2?twin[k-2]:trunkLine[k];
   const span=(old?6.16:flower?3.44:sweet?3.25:4.12)*p.width;
   const len=pine?(snow?3.24*(1-.8*t):coast?(j%5===1?1.7:4.68)*(1-.52*t):!j?5.15:r(2.32,4.38)*(1-.42*t))*p.width:
     span*r(.69,1.12)*(1-.47*t);
   const tip=add(q,D(a),len,pine?(snow?-.27:coast?r(.5,1.54):r(-.75,1.45)):r(old?1.3:1.76,old?3.12:4.34));
   const arm=limb(q,tip,pine?(snow?.135:.235)*(1-.6*t):radius*(.49-.26*t),pine?(snow?.06:-.42):old?.36:flower?-.62:-.35,pine?7:9);
   const size=pine?(snow?1.17:1.39)*(1-.32*t):old?2.17:plum?.48:peach?.78:1.55;
   pad(tip,size,a,pine?.4:0);
   if(old&&j<10&&j%4!==2)aerial(arm[Math.floor(r(3,8))],a,j);
   for(let i=0;i<p.forks;i++){
     const b=arm[(pine?2:3)+Math.round((pine?4:5)*i/Math.max(1,p.forks-1))];
     const angle=a+(i%2?1:-1)*r(.48,pine?1.29:1.8);
     const end=add(b,D(angle),(pine?len:span)*r(.17,.39),snow?-.22:pine?r(.23,1.16):r(.44,2.07));
     const twig=limb(b,end,snow?.042:pine?.074:radius*.19,flower?-.28:-.03,pine?3:5);
     pad(end,size*r(.79,1.06),angle,snow?-.34:.32);
     if(snow)pad(b,size*.86,angle,-.18);
     if(flower)for(let n=1;n<5;n++)pad(twig[n],size*.69,angle+n*step);
     if(!pine&&(i%2===0||old||flower)){
       const extra=add(twig[3],D(angle+1.48),r(.39,1.03),r(.4,1.46));
       limb(twig[3],extra,.04,.04,3);pad(extra,size*.8,angle+1);
     }
   }
 }
 for(let i=0;i<(snow?12:pine?5:1);i++)pad(trunkLine[N-i%(snow?4:2)],snow?1.05:pine?1.35:plum?.54:1.36,i*step,snow&&i%4===0?1.6:.5);
 let top=0;
 for(const a of [wood,leaves])for(let i=1;i<a.pos.length;i+=3)top=Math.max(top,a.pos[i]);
 return {mesh(tier,mats,preview){
   const group=new T.Group();group.name=id+'_'+p.seed;group.userData={...p,tier};
   group.add(wood.mesh(mats[0],tier,p.height/top,preview),leaves.mesh(mats[1],tier,p.height/top,preview));
   group.children[1].geometry.userData.cards=leaves.index[tier].length/6;
   return group;
 }};
}

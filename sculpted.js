import {refine} from './branch-mesh.js';
import * as T from 'three';
import {random} from './textures.js';
import {Surface} from './pine.js';
import {pineTips} from './pine-tips.js';

const V=(...args)=>new T.Vector3(...args),Y=V(0,1,0),dir=a=>V(Math.cos(a),0,Math.sin(a)),turn=2.39996323;
const add=(v,d,L,h=0)=>v.clone().addScaledVector(d,L).addScaledVector(Y,h);
const mix=(a,b,t)=>a.clone().lerp(b,t);
// 同一参数组合切档时重新选取木质截面，导出与预览复用当前档的枝干和叶片。
export function sculptedTree(s,params){
 const p={...params};
 let lastLevel=-1,data;
 return {mesh(level,mats,preview=false){
   if(lastLevel!==level){
     data=buildGeometry(s,p,level);
     lastLevel=level;
   }
   return data.mesh(level,mats,preview);
 }};
}
function buildGeometry(s,p,reduction){
 const pine=s.id==='cliff',old=s.id==='banyan';
 const r=random(p.seed+73),f=random(p.seed+1309);
 const wood=new Surface(),leaf=new Surface(),clusters=[];
 const reduced=refine(wood,s.id,p,reduction);
 const {tube}=reduced;
 // 主枝保留全部接枝点。只允许不再分叉的细梢在中低模减少中间环。
 function stroke(points,w,z,n,thin=false){
   if(thin&&w<.04)n=Math.min(n,points.length===4?2:4);
   const line=new T.CatmullRomCurve3(points).getPoints(n);
   tube(line,line.map((o,i)=>p.girth*(z+(w-z)*(1-i/n)**.86)*(1+.13*Math.exp(-i))),thin);
   return line;
 }
 function limb(q,end,w,z,arc,sway,n=6,thin=false){
   const side=end.clone().sub(q).cross(Y).normalize();
   return stroke([q,add(mix(q,end,.26),side,sway*.55,arc*.63),add(mix(q,end,.56),side,sway,arc),add(mix(q,end,.82),side,-sway*.13,arc*.43),end],w,z,n,thin);
 }
 const spot=(pt,size,a,light=1)=>clusters.push({pt,size,a,light:light*r(.89,1.09)});
 function roots(line,R,reach,count){
   for(let i=0;i<count;i++){
     const angle=i*turn+r(-.23,.23),d=dir(angle),side=dir(angle+1.57),length=reach*r(.65,1.22);
     const toe=add(V(),d,length,-.126);
     const spine=stroke([line[old?4:2],add(line[1],d,R*.88,.13),add(add(V(),d,length*.53,R*.24),side,r(-.26,.26)),add(toe,d,-length*.21,.17),toe],R*r(.32,.53),.014,8);
     if(i%2===0)limb(spine[4],add(toe,side,.51),R*.15,.01,-.04,.02,4,true);
   }
 }
 if(pine){
   // 先向崖外探出，主轴在折弯处重新向光。长悬枝与上方的针叶层之间有意留空。
   const spine=[[0,-.08,0],[-.12,.43,.12],[-.76,.85,.12],[-1.92,1.13,.47],[-2.53,1.59,.25],[-2.71,2.27,.19],[-2.36,2.85,-.06],[-2.27,3.36,-.25],[-2.68,4.07,-.64],[-3.47,4.58,-.32],[-3.59,5.13,.06],[-3.19,5.68,.25],[-3.23,6.13,.51],[-3.66,6.68,.38]];
   const line=stroke(spine.map(([x,y,z])=>V(x+r(-.07,.07),y,z)),.343,.04,33);
   roots(line,.41,1.58,7);
   const arms=[[12,3.11,3.87,-.29,1.02],[16,.26,3.33,.96,.89],[17,4.23,1.68,.33,.82],[20,2.73,2.7,-.02,.96],[23,.58,2.09,.26,.79],[25,5.35,1.79,.17,.76],[27,2.18,1.53,.48,.81],[29,3.38,1.88,.18,.8],[31,.28,1.96,.43,.95],[32,2.62,1.3,.49,.82]];
   for(let j=0;j<p.arms;j++){
     const [k,ang,len,dy,size]=arms[j]||[30,j*turn,1,.4,.61],a=ang+r(-.16,.16),d=dir(a),side=dir(a+Math.PI/2),q=line[k];
     const tip=add(q,d,len*r(.92,1.08),dy+r(-.17,.17));
     if(j===2||j===5){
       const stub=add(q,d,.78,.52);
       limb(q,stub,.085,.017,-.09,.12,5,true);limb(stub,add(stub,side,.25,.34),.024,.004,-.03,.05,3,true);
       continue;
     }
     const arc=j===0?-.48:r(-.38,-.1);
     const arm=stroke([q,add(mix(q,tip,.18),side,.24,.08),add(mix(q,tip,.42),side,-.24,arc*.51),add(mix(q,tip,.64),side,.05,arc),add(mix(q,tip,.84),side,.23,arc*.34),tip],.154-.01*j,.018,10);
     for(let i=0;i<p.forks;i++){
       const from=arm[3+Math.round(6*i/p.forks)],b=a+(i%2?1:-1)*r(.75,1.45);
       const end=add(from,dir(b),size*r(.57,1.28),size*r(.19,.68)+((j===1||j===0)&&i===0?.31:0));
       const twig=limb(from,end,.054,.013,-.09,.11,4);
       spot(end,size*r(.64,.89),b);
       if(i===1&&j<5){
         const bud=add(twig[2],d,.5,.37);limb(twig[2],bud,.031,.01,-.05,-.03,3,true);spot(bud,.55,a);
       }
     }
     spot(tip,size*.86,a);
     if(j===0||j===4||j===7)limb(arm[3],add(arm[3],side,-.53,.11),.064,.007,.15,.01,4,true);
   }
   spot(line.at(-1),.99,0);
   pineTips({clusters,leaf,tube:(q,radii)=>tube(q,radii,false,true),vtx:(v,n,u,t,k,tile,shine)=>{
     const light=k*shine;
     leaf.push(v,n,(tile+.008+u*.984)/2,.009+.982*t,[light*.94,light,light*1.07]);
   },band:(a,_,i)=>leaf.index.forEach((arr,l)=>{if(i%(1<<l)===0)arr.push(a,a+1,a+2,a+2,a+1,a+3)}),p:{...p,density:p.density*.79},r:f});
 }else if(!old){
   // 桃树低处分叉为杯形，中央通光。二年枝斜展，花芽沿当年的短梢分布。
   const spine=stroke([[0,-.08,0],[.16,.49,.08],[.37,.86,.05],[.25,1.33,-.1],[-.15,1.82,.04],[-.17,2.26,.09],[-.4,2.7,.18]].map(a=>V(...a)),.345,.13,16);
   roots(spine,.35,1.31,7);
   const arms=[[7,-.24,3.8,3.52],[9,3.13,3.54,3.04],[10,1.27,2.82,3.54],[12,4.63,3.3,4.04],[13,2.48,2.85,4.44],[14,.47,2.73,4.79],[16,3.7,2.35,5.37],[14,5.76,1.8,5.41],[16,1.83,1.36,5.02],[12,2.08,3.72,3.19],[11,5.42,3.42,3.03]];
   for(let j=0;j<p.arms;j++){
     const [k,theta,len,y]=arms[j]||[14,j*turn,2.12,4.45],a=theta+r(-.18,.18),d=dir(a),side=dir(a+1.57);
     const q=spine[k],tip=add(q,d,len*r(.94,1.09),y-q.y+r(-.19,.31));
     const arm=stroke([q,add(mix(q,tip,.21),side,r(-.29,.21),.24),add(mix(q,tip,.49),side,.36,-.14),add(mix(q,tip,.76),side,.05,-.31),tip],j<4?.203:.128,.019,12);
     for(let i=0;i<=p.forks;i++){
       const from=arm[4+Math.round(8*i/p.forks)],angle=a+(i%2?1:-1)*r(.51,1.56);
       const e=add(from,dir(angle),r(.56,1.19),r(.51,1.31));
       const twig=limb(from,e,r(.049,.073),.009,-.145,r(-.25,.27),6);
       for(let m=0;m<3;m++){
         const b=angle+(m%2?1:-1)*r(.68,1.39),base=twig[2+m];
         const bud=add(base,dir(b),r(.24,.59),r(.17,.66));
         limb(base,bud,.023,.006,-.076,.081,3,true);
         spot(bud,r(.51,.87),b);spot(base,r(.31,.51),angle);
       }
       spot(e,r(.62,.98),angle);
     }
     for(const k of [7,10]){
       const q=arm[k],b=a+r(-.82,.82),end=add(q,dir(b),.84,r(-.32,.19));
       limb(q,end,.033,.006,.13,.08,4,true);spot(end,.65,b);
     }
   }
 }else{
   // 主干周围的老根并入大枝，垂根从横枝上取点，落地后才分趾。
   const spine=stroke([[0,-.13,0],[-.26,.65,.05],[-.39,1.56,.1],[-.31,2.35,.05],[.14,3.05,-.14],[.45,3.94,-.27],[.21,4.76,-.24],[.11,5.78,0]].map(a=>V(...a)),.628,.182,20);
   roots(spine,.79,2.39,9);
   for(let j=0;j<7;j++){
     const a=j*turn;
     const seq=Array.from({length:9},(_,i)=>add(spine[2*i],dir(a+.93*Math.sin(.41*i-.78)),(.72-.057*i)*r(.82,1.04),-.06));
     stroke(seq,r(.145,.225),.052,14);
   }
   function drop(base,angle,w,ground,arm,anchor){
     r(-1.05,1.08); // 原垂根摆幅的种子占位
     const d=dir(angle),h=ground?base.y+.12:r(.22,.85)*base.y;
     const foot=add(base,d,ground?r(.1,.46):r(-.22,.19),-h);
     // 保留四组分趾的采样顺序，使改变精度不扰动后面的树冠。
     const toes=ground?Array.from({length:4},(_,k)=>[aerialAngle(k,angle),r(.38,.78),arm[anchor+(k===0?-1:1)]]):[];
     reduced.roots(base,angle,w,ground,foot,toes);
   }
   function aerialAngle(k,a){return a+1.57*k+r(-.28,.28)}
   const arms=[[7,3.17,5.57,4.39],[8,.03,5.27,4.61],[8,4.49,4.84,4.65],[9,1.23,3.38,5.19],[10,2.53,4.88,4.49],[11,5.53,5.04,4.37],[11,.46,4.05,5.29],[12,3.66,4.77,5.59],[13,1.82,3.54,5.49],[14,4.63,3.33,6.34],[14,2.66,3.45,6.56],[15,5.96,3.04,6.3],[17,.55,2.35,6.54],[19,2.74,1.85,7.61]];
   for(let j=0;j<p.arms;j++){
     const [k,theta,length,height]=arms[j]||[19,j*turn,2.1,7.4];
     const a=theta+r(-.12,.12),d=dir(a),side=dir(a+1.57);
     const q=spine[k],end=add(q,d,length*r(.92,1.09),height-q.y+r(-.22,.28));
     const arm=stroke([q,add(mix(q,end,.19),side,-.16,.46),add(mix(q,end,.48),side,.28,.21),add(mix(q,end,.76),side,.13,-.34),end],.296-.013*j,.049,12);
     if(j<9){
       const anchor=[7,8,5,6,6,6,7,6,5][j];
       if([0,1,2,4,5].includes(j))drop(arm[anchor],a,r(.076,.147),true,arm,anchor);
       for(let n=0;n<6;n++)drop(arm[anchor+Math.floor(r(-2,4))],a+r(-2.6,2.6),r(.016,.034),false);
     }
     for(let i=0;i<=p.forks;i++){
       const base=arm[7+Math.round(i/p.forks*5)],theta=a+(i%2?1:-1)*r(.6,1.55);
       const tip=add(base,dir(theta),r(.79,1.67),r(.64,1.91));
       const spur=limb(base,tip,r(.061,.114),.016,-.11,.18,6);
       spot(tip,r(1.02,1.53),theta,1);
       for(let n=0;n<(i%2===0?2:1);n++){
         const from=spur[3+n],b=theta+(n?.95:-1.17);
         const bud=add(from,dir(b),r(.46,1.08),r(.28,.83));
         limb(from,bud,.035,.007,-.12,.01,3,true);spot(bud,r(.81,1.14),b);
       }
     }
     spot(end,1.03,a,.84);
   }
   const o=spine.at(-1),tip=V(.23,7.87,-.65);
   limb(o,tip,.11,.024,.16,.21,6);spot(tip,1.54,1.2,.97);spot(mix(o,tip,.77),1.54,.81,.94);
 }

 if(!pine){
   for(const {pt,size,a,light} of clusters){
     const count=Math.max(5,Math.round((old?13:10)*size*p.density));
     for(let j=0;j<count;j++){
       const b=a+j*turn+f(-.36,.36),d=dir(b),rise=f(-.47,1.25);
       const grow=add(d,Y,rise).normalize(),side=dir(b+1.57).applyAxisAngle(grow,f(-1.25,1.25));
       const len=size*f(.64,1.19),wide=len*f(.84,1.21);
       const tile=Math.floor(f(0,6)),start=leaf.pos.length/3;
       const tone=light*f(.87,1.1)*(old?.56+.18*rise+.043*pt.y:.68+.16*rise+.047*pt.y);
       for(const t of [0,1])for(const u of [0,1]){
         const v=add(add(pt,grow,(t-.004)*len),side,(u-.5)*wide);
         const norm=add(add(d,Y,.44+.81*rise+.4*t),side,(u-.5)*.69).normalize();
         const c=tone*(.76+.36*t);
         leaf.push(v,norm,(tile%3+.008+u*.984)/3,(Math.floor(tile/3)+.01+(1-t)*.98)/2,[c,c,c]);
       }
       leaf.index.forEach((ids,l)=>{if(j%(1<<l)===0)ids.push(start,start+1,start+2,start+2,start+1,start+3)});
     }
   }
 }
 // 树皮按高度做明暗变化，压暗根颈；档位之间保留最高枝片。
 let high=0,peak=-1;
 for(const a of [wood,leaf])for(let i=0;i<a.pos.length;i+=3){
   const y=a.pos[i+1];
   a.pos[i]=a.pos[i]*p.width/s.base.width+(p.lean-s.base.lean)*y*.014;
   a.pos[i+2]*=p.width/s.base.width;
   if(y>high){high=y;peak=a===leaf?Math.floor(i/12)*4:-1}
   if(a===wood){
     const moss=Math.max(0,1-y/.88),noise=.92+.07*Math.sin(y*2.7+3*a.pos[i]);
     const L=(old?.86:pine?.84:.93)*noise*(old?.88+.16*a.norm[i]+.066*Math.sin(14*a.pos[i]+3*y):1)*(.97+.06*a.norm[i+1]);
     a.color[i]=L*(1-moss*.33);a.color[i+1]=L*(1+.29*moss);a.color[i+2]=L*(1-.16*moss);
   }
 }
 for(const l of [1,2])if(peak>=0&&!leaf.index[l].includes(peak))leaf.index[l].push(peak,peak+1,peak+2,peak+2,peak+1,peak+3);
 return {mesh(level,mats,preview=true){
   if(level!==reduction)throw Error("请按对应档位生成木质网格");
   const g=new T.Group();g.name=s.id+'_'+p.seed;g.userData={...p,tier:level};
   g.add(wood.mesh(mats[0],level,p.height/high,preview),leaf.mesh(mats[1],level,p.height/high,preview));
   g.children[1].geometry.userData.cards=leaf.index[level].length/6;
   return g;
 }};
}

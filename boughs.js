import * as T from 'three';
import {refine} from './branch-mesh.js';
import {Surface} from './pine.js';
import {random} from './textures.js';

const V=(...a)=>new T.Vector3(...a),Y=V(0,1,0),D=a=>V(Math.cos(a),0,Math.sin(a));
const add=(q,d,x,h=0)=>q.clone().addScaledVector(d,x).addScaledVector(Y,h);
const mix=(a,b,u)=>a.clone().lerp(b,u),step=2.39996323;

// 先生成各档共享的枝条路径和叶片，再按档位创建木质截面。
export function branchKit(s,params){
 const p={...params};
 const coast=s.id==='coast',snow=s.id==='snow';
 const woodJobs=[],leaf=new Surface(),r=random(p.seed+153),f=random(p.seed+1773);
 function stroke(points,r0,r1,n,thin=false,twig=false){
   const line=new T.CatmullRomCurve3(points).getPoints(n);
   const radii=line.map((_,i)=>p.girth*(r1+(r0-r1)*(1-i/n)**.93)*(1+.096*Math.exp(-i)));
   woodJobs.push({line,radii,thin,twig});
   return line;
 }
 function arc(q,end,w,dy,sway,n=6,thin=false){
   const side=end.clone().sub(q).cross(Y).normalize();
   return stroke([q,add(mix(q,end,.34),side,sway,dy),add(mix(q,end,.74),side,-.4*sway,.83*dy),end],w,.011,n,thin,thin&&n===2);
 }
 function ground(line,R,length,count){
   for(let j=0;j<count;j++){
     const a=j*step+r(-.3,.3),d=D(a),side=D(a+1.57),l=length*r(.69,1.25);
     const bend=r(-.24,.24),radius=R*r(.32,.54);
     const q=add(add(V(),d,l,-.126),side,bend*.38);
     const ridge=stroke([line[2],add(line[1],d,R*.82,.015),add(add(V(),d,l*.48,R*.33),side,bend),add(add(V(),d,l*.8,.045),side,bend*.6),q],radius,.014,6);
     if(j%2===0)arc(ridge[3],add(q,side,j%4?.36:-.33),radius*.43,-.02,bend*.6,3,true);
   }
 }
 // 同一枝梢的各档共享起点。先留最外侧的针束或花芽，再删去枝片内部的重复层。
 function leafCard(o,axis,side,N,L,W,tone,tile,order,interior=false){
   const start=leaf.pos.length/3,root=coast?(1-.009-480/512)/.982:(.99-505/512)/.98;
   for(const t of [0,1])for(const u of [0,1]){
     const pt=add(add(o,axis,(t-root)*L),side,(u-.5)*W);
     const normal=add(N,side,(u-.5)*.5,t*.25).normalize();
     const uv=coast?[(tile+.008+u*.984)/2,.009+.982*(1-t)]:[(tile%3+.008+.984*u)/3,(Math.floor(tile/3)+.01+.98*(1-t))/2];
     const c=tone*(.76+.37*t);
     leaf.push(pt,normal,...uv,[c,c,c]);
   }
   for(let k=0;k<3;k++)if(order%(1<<k)===0&&!(interior&&k===2)){
     leaf.index[k].push(start,start+1,start+2,start+2,start+1,start+3);
   }
 }
 function finish(){
   const highest=leaf.pos.reduce((idx,v,j,arr)=>j%3===1&&v>arr[idx]?j:idx,1);
   const peak=4*Math.floor(highest/12);
   for(let l of [1,2])if(!leaf.index[l].includes(peak))leaf.index[l].push(peak,peak+1,peak+2,peak+2,peak+1,peak+3);
   function shape(a){
     for(let i=0;i<a.pos.length;i+=3){
       const y=a.pos[i+1];
       a.pos[i]=a.pos[i]*p.width/s.base.width+y*(p.lean-s.base.lean)*.014;a.pos[i+2]*=p.width/s.base.width;
       if(a!==leaf){
         const moss=Math.max(0,1-y/.72),l=(coast?.85:snow?.77:.84)*(.9+.093*Math.sin(3*a.pos[i]+4*y))*(1+.08*a.norm[i+1]);
         a.color[i]=l*(1-.32*moss);a.color[i+1]=l*(1+.24*moss);a.color[i+2]=l*(1-.09*moss);
       }
     }
   }
   shape(leaf);
   return {mesh(tier,mats,preview=false){
     const wood=new Surface(),{tube}=refine(wood,s.id,p,tier);
     for(const j of woodJobs){
       if(tier===2&&j.interior&&(peak<j.start||peak>=j.stop))continue;
       tube(j.line,j.radii,j.thin,j.twig);
     }
     shape(wood);
     const scale=p.height/leaf.pos[highest],group=new T.Group();
     group.name=s.id+'_'+p.seed;group.userData={...p,tier};
     group.add(wood.mesh(mats[0],tier,scale,preview),leaf.mesh(mats[1],tier,scale,preview));
     group.children[1].geometry.userData.cards=leaf.index[tier].length/6;
     return group;
   }};
  }
 return {V,Y,D,add,mix,step,stroke,arc,ground,leafCard,woodJobs,leaf,r,f,finish};
}

export function boughTree(s,p){
 const coast=s.id==='coast',snow=s.id==='snow';
 const {stroke,arc,ground,leafCard,woodJobs,leaf,r,f,finish}=branchKit(s,p);
 if(coast){
   // 岸风从左向右，迎风枝短而回折，背风枝伸长。横枝留出透空的风口。
   const line=stroke([[0,-.09,0],[-.22,.54,.13],[.04,1.33,.23],[.52,2.04,.37],[1.44,2.67,.16],[1.85,3.22,-.15],[1.93,3.92,-.39],[2.31,4.56,-.37],[3.38,5.09,.05],[3.96,5.48,.11],[4.24,6.17,.12],[4.99,6.55,.28]].map(v=>V(...v)),.362,.04,24);
   ground(line,.407,1.29,8);
   function spray(q,size,angle){
     const phase=f(0,6.28),k=size<.71?3:4;
     for(let j=0;j<k;j++){
       const a=phase+j*step+f(-.28,.28),out=D(a);
       const grow=add(out,V(1,0,0),1.01+(j%2)*.36,f(.04,.93)).normalize();
       const end=add(q,grow,size*f(.42,.84));
       const mid=add(mix(q,end,.53),D(angle+1.57),size*f(-.12,.12),-.062*size);
       // 低模同时略去内侧短梢与它承载的针束，保留最高枝片的承托枝。
       const interior=j===3;
       const current={line:[q,mid,end],radii:[.024*size,.016*size,.006],thin:true,twig:true,interior,start:leaf.pos.length/3};
       woodJobs.push(current);
       const count=Math.round(6.8*p.density*f(.86,1.13));
       for(let m=0;m<count;m++){
         const t=m===0?1:.08+.91*((m*.618+j*.32)%1);
         const origin=t<=.53?mix(q,mid,t/.53):mix(mid,end,(t-.53)/.47);
         const ray=add(add(grow,D(m*step+a),f(.39,1.18),f(.31,.95)),V(1,0,0),.52).normalize();
         const across=ray.clone().cross(Y).normalize().applyAxisAngle(ray,m*1.82+phase);
         const length=size*f(.67,1.13);
         leafCard(origin,ray,across,add(out,Y,1.4).normalize(),length,length*f(.77,1.04),f(.81,1.06)*(.82+.031*q.y),f()<.5?0:1,m,interior);
       }
       current.stop=leaf.pos.length/3;
     }
   }
   const primary=[[7,.18,3.45,.06,.97],[9,3.5,1.52,.75,.79],[11,5.87,3.72,.18,.94],[14,1.16,2.39,.44,.84],[15,3.45,1.41,.68,.82],[18,.19,3.02,.53,1.03],[19,5.39,2.46,.26,.86],[21,2.61,1.17,.49,.78],[22,.42,2.19,.44,.86]];
   const groups=Math.max(3,Math.round(p.arms*.75));
   for(let j=0;j<groups;j++){
     const [k,ang,len,height,size]=primary[j]||[22,j*step,1.46,.41,.67];
     const a=ang+r(-.21,.21),d=D(a),q=line[k],side=D(a+Math.PI/2);
     const tip=add(q,d,len*r(.9,1.1),height+r(-.17,.26));
     const arm=stroke([q,add(mix(q,tip,.28),side,-.25,-.16),add(mix(q,tip,.54),side,.12,-.41),add(mix(q,tip,.82),side,.13,-.12),tip],.151-.008*j,.02,6);
     for(let k=0;k<p.forks;k++){
       const start=arm[2+Math.floor(k*3/p.forks)],b=a+(k%2?1:-1)*r(.57,1.41);
       const dest=add(add(start,D(b),r(.48,.89)*size,r(.33,.88)),V(1,0,0),.26);
       arc(start,dest,.047,-.16,.09,2,true);spray(dest,size*r(.71,.96),b);
     }
     spray(tip,size,a);
     if(j===1||j===6)arc(q,add(q,D(2.64),.76,.44),.062,.12,.09,4,true);
   }
   spray(line.at(-1),1.04,.14);
 }else if(snow){
   // 雪杉的轮生大枝负重下弯，梢尖回升；侧梢分别承担积雪和针叶的阴影。
   const line=stroke([[0,-.08,0],[.06,2.47,.07],[-.087,5.6,-.05],[.06,8.58,.03],[-.09,10.52,0]].map(v=>V(...v)),.315,.017,28);
   ground(line,.35,1.29,7);
   function fan(o,a,grade,span,tint,order){
     const n=Math.max(3,Math.round(4.24*p.density));
     for(let j=0;j<n;j++){
       const b=a+([0,-.72,.77,.31,-.45,.98,-.98][j]??0)+f(-.31,.31);
       const slope=grade+[.05,-.32,-.19,.4,.15,-.68,.6][j]+f(-.21,.21);
       const ray=add(D(b),Y,slope).normalize(),across=D(b+1.57).applyAxisAngle(ray,f(-1.26,1.26));
       const light=add(D(b),Y,.015+slope*.72+o.y*.057).normalize();
       const len=span*f(.86,1.31);
       leafCard(o,ray,across,light,len,len*f(.88,1.16),tint*f(.81,1.16),Math.floor(f(0,6)),j+order);
     }
   }
   const rings=Math.max(5,Math.round(p.arms*.84));
   for(let j=0;j<rings;j++){
     const t=j/rings,cnt=j<rings*.65?5:4;
     for(let k=0;k<cnt;k++){
       const a=j*step+k*6.283/cnt+r(-.21,.21),d=D(a);
       const q=line[5+Math.round(21*t)+(k%2)];
       const len=(.27+3.12*(1-t)**.82)*r(.81,1.12);
       const end=add(q,d,len,len*(-.095+.335*t)+r(-.087,.085));
       const arm=arc(q,end,.102-.066*t,-len*(.1+.05*(1-t)),r(-.13,.13),6);
       const span=.56+.61*(1-t);
       for(let m=0;m<p.forks;m++){
         const ix=2+Math.round(2*m/Math.max(1,p.forks-1)),base=arm[ix];
         for(const sign of [-1,1]){
           const b=a+sign*r(.7,1.37),l=span*r(.53,.83);
           const dest=add(base,D(b),l,l*(-.38+.42*t));
           arc(base,dest,.026,-.087,.06,2,true);
           fan(dest,b,-.42+.55*t,span*.89,.92+.15*t,m%2);
         }
         fan(base,a,.09+.28*t,span,.99+.1*t,0);
       }
       fan(end,a,.21+.45*t,span,.98+.08*t,0);
     }
   }
   for(let j=0;j<10;j++)fan(line[26+j%3],j*step,1.21,.65,1.09,0);
 }else{
   // 梅花留出斜干和疏枝。花枝直接从木质弯折点生长，末梢朝上。
   const line=stroke([[0,-.075,0],[.18,.56,-.03],[.15,1.17,.19],[-.24,1.76,.38],[-1.05,2.13,.25],[-1.39,2.69,-.02],[-1.27,3.15,-.17],[-1.52,3.66,-.31],[-1.92,4.21,-.37],[-1.93,4.91,-.15]].map(v=>V(...v)),.304,.023,21);
   ground(line,.305,1.04,7);
   function flowers(q,a,span,grade,order=0){
     const count=Math.max(3,Math.round(4.65*p.density*f(.69,1.21)));
     const light=f(.81,1.12)*(.68+.071*q.y);
     for(let j=0;j<count;j++){
       const angle=a+j*step+f(-.35,.35);
       const ray=add(add(D(angle),D(a),.77),Y,grade+f(-.28,1.53)).normalize();
       const side=ray.clone().cross(Y).normalize().applyAxisAngle(ray,f(-1.29,1.29));
       const N=add(D(angle),Y,.64+ray.y*.74).normalize();
       const L=span*f(.63,1.24);
       leafCard(q,ray,side,N,L,L*f(.76,1.07),light,Math.floor(f(0,6)),j+order);
     }
   }
   const arms=[[6,.15,3.36,2.5],[8,2.85,2.4,2.48],[8,5.65,2.86,3.35],[10,1.62,2.44,3.02],[11,3.44,2.88,3.68],[12,.55,2.7,4.68],[13,4.46,1.91,3.72],[15,2.72,1.83,4.45],[16,5.97,2.16,5.32],[18,3.83,1.16,5.17]];
   for(let j=0;j<p.arms;j++){
     const [k,ang,len,y]=arms[j]||[16,j*step,1.56,4.81];
     const a=ang+r(-.22,.22),d=D(a),q=line[k],side=D(a+1.57);
     const end=add(q,d,len*r(.94,1.11),y-q.y+r(-.21,.18));
     const arm=stroke([q,add(mix(q,end,.27),side,.18,.13),add(mix(q,end,.48),side,-.06,-.23),add(mix(q,end,.69),side,-.12,-.39),add(mix(q,end,.84),side,.11,-.15),end],j<4?.166:.099,.017,12);
     for(let m=0;m<=p.forks;m++){
       const anchor=arm[4+Math.round(8*m/p.forks)],b=a+(m%2?1:-1)*r(.57,1.47);
       const rise=r(.52,1.37),dest=add(anchor,D(b),r(.38,.99),rise);
       const shoot=arc(anchor,dest,r(.035,.056),-.128,r(-.17,.17),6);
       for(let k=1;k<=5;k++){
         const phi=b+(k%2?1:-1)*1.37;
         flowers(shoot[k],phi,r(.26,.55),.49,k%2);
         if(k===2||(k===4&&m%2===0)){
           const q=shoot[k],tip=add(q,D(phi),r(.25,.61),r(.23,.74));
           arc(q,tip,.02,-.057,.044,2,true);flowers(tip,phi,r(.46,.74),.77);
         }
       }
       flowers(dest,b,r(.54,.89),1.19);
       flowers(anchor,b,.48,.47);
     }
     if(j%3===0){
       const point=arm[8],tip=add(point,d,.55,-.53);arc(point,tip,.032,.047,.058,3);
       flowers(tip,a,.61,-.67);
     }
   }
   flowers(line.at(-1),2.63,.91,1);
 }
 return finish();
}

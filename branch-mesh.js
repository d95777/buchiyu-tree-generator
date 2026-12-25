import * as T from 'three';
import {random} from './textures.js';

const V=(...a)=>new T.Vector3(...a),Y=V(0,1,0),X=V(1,0,0);
const tau=Math.PI*2,dir=a=>V(Math.cos(a),0,Math.sin(a));
const move=(v,d,k,h=0)=>v.clone().addScaledVector(d,k).addScaledVector(Y,h);
const lerp=(a,b,t)=>a.clone().lerp(b,t);
const clip=T.MathUtils.clamp;

// 只处理木质网格。造型、木纹和树冠使用互不影响的随机序列。
export function refine(wood,id,p,tier){
 const pine=id==='cliff',fig=id==='banyan',r=random(p.seed+3806);
 const tri=wood.index[tier],quality=(a,b,c)=>[a,b,c][tier];
 let first=true;
 // 顺枝条传递截面方向；细梢直接收为尖端，省下最后一圈及端盖。
 function skin(line,widths,sides,opts={}){
   const n=line.length-1,phase=r(0,tau),color=opts.color??1;
   let axis=opts.axis||V(0,0,1),length=0,prev;
   const tip=opts.sharp!==false;
   const count=()=>wood.pos.length/3;
   for(let i=0;i<=n;i++){
     const q=line[i],t=i/n;
     const tangent=line[Math.min(n,i+1)].clone().sub(line[Math.max(0,i-1)]).normalize();
     if(i)length+=q.distanceTo(line[i-1]);
     if(Math.abs(axis.dot(tangent))>.96)axis=Math.abs(tangent.y)>.85?X:Y;
     axis=axis.clone().projectOnPlane(tangent).normalize();
     const j0=count(),v=length/Math.max(.56,.22+widths[0]*3.45);
     const end=tip&&i===n;
     const start=opts.spindle&&i===0;
     const rad=widths[i];
     if(end||start)wood.push(q,tangent.clone().multiplyScalar(end?1:-1),.5,v,[color,color,color]);
     else for(let j=0;j<=sides;j++){
       const a=j*tau/sides,twist=opts.ridge?.26*Math.sin(t*5)+.36*t:0;
       const ray=axis.clone().applyAxisAngle(tangent,a+twist);
       const wave=Math.sin(a*3+phase+t*4)+.46*Math.cos(a*5-1.4*t+phase);
       const ridge=opts.ridge?(.115*wave+.044*Math.sin(6*a+t*8)):.045*wave;
       const point=move(q,ray,rad*(1+ridge));
       const delta=(widths[Math.max(i-1,0)]-widths[Math.min(i+1,n)])/Math.max(.01,line[Math.max(i-1,0)].distanceTo(line[Math.min(n,i+1)]));
       const normal=move(ray,tangent,clip(delta,-.48,.55)).normalize();
       if(opts.ridge)normal.applyAxisAngle(tangent,-.16*Math.cos(3*a+phase+t*4));
       const light=color*(1+.76*ridge);
       wood.push(point,normal,j/sides,v,[light,light,light]);
     }
     if(i)for(let j=0;j<sides;j++){
       const a=prev+j,b=j0+j;
       if(i===1&&opts.spindle)tri.push(prev,b+1,b);
       else if(end)tri.push(a,a+1,j0);
       else tri.push(a,a+1,b,a+1,b+1,b);
     }
     prev=j0;
   }
   if(!tip)for(let i=1;i<sides-1;i++)tri.push(prev,prev+i,prev+i+1);
 }
 // 依据中心线与径向误差保留拐点。分枝处的样本不可随意跳过。
 function select(line,radii,anchors,epsilon){
   const keep=new Set([0,...anchors,line.length-1]);
   function interval(a,b){
     if(b<=a+1)return;
     const chord=new T.Line3(line[a],line[b]);let middle=-1,worst=1;
     for(let i=a+1;i<b;i++){
       const t=chord.closestPointToPointParameter(line[i],true);
       const dev=chord.at(t,V()).distanceTo(line[i]);
       const err=(dev+.46*Math.abs(radii[i]-T.MathUtils.lerp(radii[a],radii[b],t)))/(epsilon+.32*radii[i]);
       if(err>worst){worst=err;middle=i}
     }
     if(middle>=0){keep.add(middle);interval(a,middle);interval(middle,b)}
   }
   const sorted=Array.from(keep).sort((a,b)=>a-b);
   for(let i=1;i<sorted.length;i++)interval(sorted[i-1],sorted[i]);
   return Array.from(keep).sort((a,b)=>a-b);
 }
 function agedPine(original,radii){
   // 下段先横探再折回，保留根颈和所有主枝的原始接点。
   const line=original.map(q=>q.clone());
   const leg=[[-.34,.53,.12],[-.63,.65,.19],[-1.03,.7,.3],[-1.41,.71,.38],[-1.73,.81,.46],[-2.02,1.04,.48],[-2.22,1.27,.43],[-2.49,1.45,.33],[-2.67,1.73,.25]];
   leg.forEach((v,i)=>line[i+3]=V(...v));
   line[13].x-=.047;line[14].x-=.023;line[15].x+=.021;
   line[18].x+=.032;line[19].x+=.037;
   const knots=[2,7,12,16,20,24,29],sizes=radii.map((v,i)=>{
     const collar=Math.max(...knots.map(k=>Math.exp(-1.33*(k-i)**2)));
     return v*(.94+.164*collar+.053*Math.sin(i*1.29)+.11*Math.exp(-i*.4));
   });
   const ids=select(line,sizes,[2,4,5,7,8,10,11,12,13,16,17,20,23,25,27,29,31,32],quality(.003,.029,.046));
   const centers=ids.map(i=>line[i]),scale=ids.map(i=>sizes[i]);
   if(!tier){
     const cv=new T.CatmullRomCurve3(centers);
     const smooth=[],widths=[];
     for(let j=0;j<centers.length;j++){
       smooth.push(centers[j]);widths.push(scale[j]);
       if(j<centers.length-1&&ids[j]<21){
         smooth.push(cv.getPoint((j+.5)/(centers.length-1)));widths.push(.5*(scale[j]+scale[j+1]));
       }
     }
     skin(smooth,widths,10,{ridge:true,sharp:false,color:.96});
   }else skin(centers,scale,tier===1?7:6,{ridge:true,sharp:false,color:.96});
   // 老伤旁形成愈合的扭脊。短枯桩从树节处收尖，留出树冠轮廓。
   for(const [i,j,a,span] of [[1,9,1.61,.72],[6,15,1.04,-.91],[11,18,2.07,-1.12],[16,24,1.57,.64]]){
     if(tier===2&&i>10)continue;
     let pts=[],rs=[];
     for(let k=i;k<=j;k++){
       const t=(k-i)/(j-i),vec=line[k+1].clone().sub(line[k-1]).normalize();
       const axis=dir(a+span*(t-.5)).projectOnPlane(vec).normalize();
       pts.push(move(line[k],axis,sizes[k]*(.7+.26*Math.sin(Math.PI*t))));
       rs.push(sizes[k]*(.08+.137*Math.sin(Math.PI*t)));
     }
     skin(pts,rs,quality(4,3,3),{spindle:true,color:1.16});
   }
   for(const [k,theta,len,dy] of [[8,3.22,.58,.45],[14,.36,.54,.32],[18,2.08,.37,.41]]){
     const b=line[k],d=dir(theta),end=move(b,d,len,dy);
     skin([b,move(b,d,len*.69,dy*.33),move(end,d,-.076,-.125),end],[.126,.082,.041,.01],quality(5,4,3),{color:.92});
   }
 }
 function tube(line,rs,thin=false,twig=false){
   const main=first;first=false;
   if(main&&pine){agedPine(line,rs);return}
   const n=line.length-1,R=rs[0];
   if(twig||thin&&n===2){
     // 两端在母枝内部或枝片根点上。微枝保留中间支点，不移走任何一束针。
     const k=twig?1.27:1.12;
     skin(line,[rs[0],rs[1]*k,rs[2]],3,{spindle:true});return;
   }
   const wide=R>.23;
   let radial=main?quality(10,7,5):wide?quality(7,5,4):R>.145?quality(5,4,3):R>.082?quality(4,3,3):3;
   const full=main||!thin&&n>=6&&n!==8&&n!==14;
   const joints=full&&n===6?[2,3,4]:[];
   if(main)for(let k=(fig?7:6);k<n;k++)joints.push(k);
   if(n===10&&pine)for(let k=0;k<p.forks;k++)joints.push(3+Math.round(6*k/p.forks));
   if(n===12)for(let k=0;k<=p.forks;k++)joints.push(fig?7+Math.round(5*k/p.forks):4+Math.round(8*k/p.forks));
   if(n===12&&fig)joints.push(3,4,5,6);
   if(n===4&&pine&&!thin)joints.push(2);
   const ids=select(line,rs,joints,main?quality(.001,.016,.028):thin?quality(.046,.075,.11):quality(.019,.042,.08));
   if(!thin&&n>3&&ids.length===2)ids.splice(1,0,Math.round(n*.52));
   skin(ids.map(i=>line[i]),ids.map(i=>rs[i]),radial,{sharp:!main,spindle:thin&&ids.length>2&&R<=.045,ridge:fig&&main});
 }

 // 垂根有游离细须、并生根束、落地后长粗的支柱。单独取随机数，不影响树梢。
 let pillar=0,thread=0;
 function roots(base,angle,w,ground,foot,toes){
   const outward=dir(angle),side=dir(angle+Math.PI*.5),height=base.y;

   if(!ground){
     const j=thread++;
     const h=height-foot.y,shift=r(-.12,.16),curve=r(-.16,.16);
     const pick=[.42,.91,.59,1,.82,1][j%6],fall=h*pick;
     const end=move(move(base,side,shift,-fall),outward,.07);
     const pts=[base,move(move(base,side,curve,-fall*.18),outward,.073),move(lerp(base,end,.52),side,curve*.21),end];
     const sz=w*r(1.19,1.69);
     if(tier===2&&j%3===0)return;
     skin(pts,[sz*1.4,sz,sz*.59,.001],3,{color:1.15});
     if(j%3===1&&tier===0){
       const split=move(end,side,curve+.073,fall*.24);
       skin([pts[1],move(lerp(pts[1],split,.34),side,.065),split],[sz*.61,sz*.49,0],3,{color:1.13});
     }
     return;
   }
   const n=pillar++,sgn=[1,-1,-1,1,1][n%5];
   const size=[.236,.218,.163,.132,.184][n%5]*p.girth;
   const drift=[.39,.39,.68,.32,.15][n%5]*sgn;
   const bend=r(-.12,.11)+sgn*.26;
   const point=(t,x,y)=>move(move(base,side,x,-height*t),outward,y);
   const heel=point(1.023,drift,[.31,.16,.37,.04,-.22][n%5]);
   // 同一组有粗有细。尚未接地的小根贴着老根向下生长。
   if(!tier&&n!==2)for(let j=0;j<3;j++){
     const off=dir(angle+n*1.46+j*2.4),length=height*(.23+.39*(.5+.5*Math.cos(23*n+j*11)));
     const end=move(base,off,.16+.05*j,-length);
     skin([base,move(base,off,.12,-length*.2),move(lerp(base,end,.71),side,.063),end],[.039,.026,.016,0],3,{color:1.23});
   }
   const sp=[base,point(.11,bend*.55,.13),point(.28,bend,.16),point(.49,drift*.46,.075+Math.sin(n*4.7)*.16),move(lerp(base,heel,.76),side,-bend*.38),move(heel,side,-.04,height*.14),heel];
   const m=quality(12,8,6),curve=new T.CatmullRomCurve3(sp),line=curve.getPoints(m);
   const rs=line.map((q,i)=>{
     const t=i/m;
     return size*(.44+.79*Math.exp(-10*t)+.93*t**5+.082*Math.sin(t*9+n));
   });
   skin(line,rs,quality(6,4,3),{sharp:false,color:.93,ridge:true});
   for(let j=0;j<2;j++){
     const phi=angle+j*Math.PI+.46;
     const coiled=line.map((v,i)=>{
       const t=i/m,twist=phi+Math.sin(4.3*t+n)*.49+t*(n%2?1.82:-2.36);
       const amp=rs[i]*(.84+.33*Math.sin(t*11+j))+(j===0?.11:.025)*Math.sin(Math.PI*t)**2;
       return move(v,dir(twist),amp);
     });
     if(tier===2&&j)continue;
     skin(coiled,coiled.map((v,i)=>size*(.22+.196*(1-i/m))),3,{spindle:true,color:j?1.22:1.08});
   }
   // 在枝条上选第二个接点，由两侧向下汇入老根。
   for(const sign of [-1,1]){
     const origin=toes[sign<0?0:1][2];
     const v=sign*(.18+.027*n);
     const target=line[Math.round(m*(sign<0?.52+.12*Math.sin(n):.32+.07*Math.cos(3*n)))];
     const mid=move(lerp(origin,target,.31),side,v*.43);
     skin([origin,move(lerp(origin,mid,.27),outward,.048),mid,move(lerp(mid,target,.61),outward,.115*sign),target],
       [size*.55,size*.44,size*.31,size*.26,.002],3,{color:1.08});
     if(tier!==2){
       const span=move(lerp(origin,target,.86),side,sign*.11);
       skin([origin,move(lerp(origin,span,.28),outward,sign*.05),span,move(span,Y,-.32-.076*n)],[.037,.032,.019,.002],3);
     }
   }
   for(let i=0;i<3;i++){
     const d=dir(toes[i][0]+.14*n);
     const len=toes[i][1]*(1.03+.24*(i===0));
     const distal=move(heel,d,len*1.46);
     const start=curve.getPoint(.65+.07*i);
     const points=[start,move(curve.getPoint(.896),d,size*.56),move(move(heel,d,len*.48),side,.062,.205),move(distal,d,-len*.33,.128),distal];
     skin(points,[size*.32,size*.78,size*.58,.043,.001],quality(4,3,3),{color:1.04});
   }
 }
 return {tube,roots};
}

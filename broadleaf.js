import {branchKit} from './boughs.js';

// 骨架和枝叶使用不同随机序列，改变疏密时保留树形。
export function broadleafTree(s,p){
 const {V,Y,D,add,step,stroke,arc,ground,leafCard,r,f,finish}=branchKit(s,p);
 const elm=s.id==='elm',spin=r(-.34,.34);
 const trunk=elm?
 [[0,-.09,0],[-.16,.83,.12],[-.12,1.8,.13],[.11,2.59,.03],[.14,3.29,-.13],[.48,4.04,-.33],[.42,4.91,-.6],[.23,5.8,-.54],[.44,6.72,-.32],[.83,7.53,-.26]]:
 [[0,-.07,0],[.14,.52,.07],[.11,1.08,.11],[-.12,1.65,.06],[-.24,2.35,-.13],[-.1,3.17,-.26],[.15,3.93,-.34],[.28,4.66,-.12],[.09,5.43,.19]];
 const stem=stroke(trunk.map(q=>V(...q)),elm?.393:.307,.027,20);
 ground(stem,elm?.398:.31,elm?1.42:1.04,elm?8:6);
 // 第一片沿枝条延长，低档优先保留外轮廓，不把花和叶拆开。
 function spray(q,a,grade,size,count,light=1){
   const phase=f(0,6.28);
   const bias=f(.72,1.14)*light*(elm?.48+.068*q.y:.43+.089*q.y);
   const cards=Math.max(3,Math.round(p.density*count*f(.9,1.08)));
   for(let j=0;j<cards;j++){
     const b=j?a+j*step+f(-.21,.21):a;
     const ray=add(add(D(b),D(a),j?.66:0),Y,grade+(j?f(-.77,1.04):0)).normalize();
     const side=ray.clone().cross(Y).normalize().applyAxisAngle(ray,phase+j*1.04);
     const N=add(add(D(b),D(a),.51),Y,.12+.91*ray.y+q.y*(elm?.066:.075)).normalize();
     const L=size*(j?f(.62,1.06):1.06);
     leafCard(q,ray,side,N,L,L*f(.79,1.12),bias,Math.floor(f(0,6)),j);
   }
 }
 for(let j=0;j<p.arms;j++){
    const t=j/p.arms,a=spin+j*step+r(-.24,.24);
    const d=D(a),side=D(a+Math.PI/2);
    const q=stem[(elm?6:4)+Math.floor(t*(elm?12:14))];
    // 榆树先上扬再外展，桂花枝条低位分叉。
    const L=(elm?4.21-3.09*t:2.02+1.93*t-3.17*t*t)*(elm?r(.89,1.13):r(.93,1.045));
    const h=(elm?5.08+2.77*t+.36*Math.sin(3*a):2.56+3.09*t)+r(-.34,.39);
    const tip=add(q,d,L,h-q.y);
    const point=(x,y,offset)=>add(add(q,d,x*L,y*(h-q.y)),side,offset);
    const bend=r(-.48,.48);
    const arm=stroke(elm?[q,point(.16,.36,bend*.53),point(.38,.68,bend),point(.68,.94,bend*.47),point(.89,1.02,-.12),tip]:
        [q,point(.24,.35,bend*.61),point(.49,.46,bend),point(.73,.69,bend*.42),tip],
        (elm?.206:.151)*(1-.66*t),.02,12);
    const size=(elm?1.31:1.1)*r(.94,1.13);
    spray(tip,a,elm?-.72+1.14*t:.49+.43*t,size,11);
    for(let k=0;k<p.forks;k++){
       const v=k/p.forks,origin=arm[4+Math.round(8*v)],sign=(k%2?1:-1)*(j%2?1:-1);
       const b=a+sign*r(.62,1.54);
       const len=(elm?1.56:.85)*r(.74,1.19)*(1-.34*v);
       const rise=(elm?1.85:1.22)*(1-.59*v)*r(.69,1.16);
       const end=add(origin,D(b),len,rise);
       const twig=arc(origin,end,(elm?.073:.058)*(1-.46*v),elm?.19:-.08,r(-.25,.25),6);
       const grade=elm?.48-1.04*v+.32*t:.53+.34*t;
       spray(end,b,grade,size,10);
       const c=b-sign*r(.99,1.62);
       const base=twig[3],shoot=add(base,D(c),size*r(.4,.76),size*r(.08,.61));
       arc(base,shoot,.027,.05,r(-.1,.1),2,true);
       spray(shoot,c,grade-.13,size*.88,8,.95);
       spray(twig[2],b+sign*.9,grade-.41,size*.82,6,.78);
       if(!elm||k%2===0)spray(origin,b,.37,size*.85,6,.81);
    }
 }
 for(let j=0;j<5;j++)spray(stem[16+j],spin+step*j,1.1,elm?1.36:1.12,9);
 return finish();
}

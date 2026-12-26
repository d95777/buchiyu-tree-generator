import {branchKit} from './boughs.js';

// 以米为单位的树冠骨架。主枝着生点、末端方位和拱高分别控制，给左右伸出的叶层留白。
const arms=[
 [6,-3.01,2.09,.56,.89,.158], [8,2.64,2.76,-.74,.72,.175],
 [9,-1.28,2.76,-2.42,.51,.115], [10,.95,3.08,2.44,.54,.105],
 [11,-2.46,3.31,-.42,.74,.144], [12,2.27,3.68,.85,.78,.13],
 [14,1.54,4.10,-2.14,.56,.091], [15,-1.58,4.35,1.45,.56,.092],
 [16,-2.01,4.65,-1.11,.32,.087], [18,1.19,4.93,.49,.34,.085],
 [20,.12,5.14,-1.22,.25,.072], [21,-.84,5.27,.48,.24,.052]
];
export function gardenMaple(s,params){
 const p={...params};
 const {V,Y,D,add,mix,step,stroke,arc,ground,leafCard,woodJobs,leaf,r,f,finish}=branchKit(s,p);
 const turn=-.61+r(-.074,.074);
 const at=(x,y,z)=>add(D(turn).multiplyScalar(x),D(turn+Math.PI/2),z,y);
 const trunk=stroke([
  [0,-.06,0],[.09,.42,-.05],[-.03,.94,.03],[-.435,1.47,.16],
  [-.51,1.97,.07],[-.29,2.37,-.19],[.37,2.94,-.24],[.62,3.38,.06],
  [.43,3.85,.24],[-.17,4.22,.19],[-.46,4.61,.01],[-.47,5.04,-.12],[-.28,5.41,-.22]
 ].map(q=>at(...q)),.334,.021,24);
 ground(trunk,.36,1.13,8);
 // 一叶一个带柄的四边形。叶柄从细枝的真实折线上长出，对生叶错开倾斜角。
 function leafShoot(start,heading,len,drop,size,inside){
   const aim=D(heading),end=add(start,aim,len,drop);
   const mid=add(mix(start,end,.49),D(heading+1.57),r(-.092,.092),r(.044,.144));
   const axis=[start,mid,end];
   const job={line:axis,radii:[.022,.014,.003].map(x=>x*p.girth),thin:true,twig:true,
     interior:inside,start:leaf.pos.length/3};
   woodJobs.push(job);
   const amount=Math.max(3,Math.round(p.density*f(5.2,7.4)));
   const tint=f(.84,1.15)*(.73+.064*start.y),phase=f(-.37,.37);
   for(let k=0;k<=amount;k++){
     const t=k===0?1:.11+.83*(1-k/amount)+f(-.027,.027);
     const q=t<.5?mix(start,mid,t*2):mix(mid,end,t*2-1);
     const pitch=drop/len*.48-.33*t+f(-.12,.25);
     for(const sign of k?[-1,1]:[0]){
       const a=heading+sign*(1.25-.51*t)+phase+(k%2?.26:-.26)+f(-.2,.2);
       const ray=add(D(a),Y,pitch+f(-.44,.28)).normalize();
       const side=D(a+Math.PI/2).applyAxisAngle(ray,f(-.85,.85)+.23*sign);
       const normal=add(D(a),Y,1.02+ray.y*.77).normalize();
       const L=size*f(.81,1.15)*(.92+.17*t);
       const warm=.14+.41*t+.052*q.y+f(-.32,.28);
       const tile=Math.min(5,Math.max(0,Math.floor(warm*5.3)));
       const order=k===0?0:2*(k-1)+(sign===(k%2?1:-1)?1:2);
       leafCard(q,ray,side,normal,L,L*f(1.02,1.23),tint*f(.85,1.12),tile,order,inside);
     }
   }
   job.stop=leaf.pos.length/3;
 }
 for(let i=0;i<p.arms;i++){
   const idx=p.arms<arms.length?Math.round(i*(arms.length-1)/(p.arms-1)):i;
   const [k,x,y,z,arch,w]=arms[idx]??[12+(i%8),1.91*Math.cos(i*step),3.8+(i%4)*.28,1.98*Math.sin(i*step),.51,.083];
   const q=trunk[k],end=at(x*r(.92,1.09),y+r(-.12,.12),z*r(.89,1.13));
   const a=Math.atan2(end.z-q.z,end.x-q.x),side=D(a+Math.PI/2);
   const bend=r(-.34,.34),lift=arch*r(.91,1.1);
   const arm=stroke([q,add(mix(q,end,.22),side,bend,.55*lift),
     add(mix(q,end,.5),side,bend*.72-.16,lift),
     add(mix(q,end,.79),side,.13,.52*lift),end],w,.012,12);
   const span=r(.93,1.04)*(idx>=8?.82:1);
   for(let j=0;j<=p.forks;j++){
     const t=j/p.forks,base=arm[4+Math.round(8*t)];
     const b=a+(j===p.forks?r(-.21,.21):(j%2?-1:1)*r(.78,1.36));
     const reach=r(.65,1.01)*span;
     const tip=add(base,D(b),reach,r(.23,.69)-.46*t);
     const twig=arc(base,tip,w*(.45-.21*t),r(.09,.27),r(-.19,.19),6);
     for(const [m,sign] of [[2,-1],[4,1],[6,0]]){
       const angle=b+sign*r(.78,1.34)+r(-.21,.21);
       const drop=r(-.22,.22)-.28*t-.11*(m===6)+.12*(idx>8);
       leafShoot(twig[m],angle,r(.49,.78)*span,drop,r(.364,.491),m===2&&j%2===0);
     }
     // 檐口以短叉收尾，让末梢少量回挑，降低从侧面看到稀疏细线的概率。
     if(j===p.forks&&idx<8){
       leafShoot(twig[4],b-1.11,.58*span,-.19,.47,true);
       leafShoot(tip,b+.91,.49*span,.07,.42,false);
     }
   }
 }
 for(let k=0;k<5;k++)leafShoot(trunk[22+k%3],turn+step*k,r(.44,.74),r(-.07,.27),.39,false);
 const base=finish();
 // 远处保留的叶子沿自身叶柄放大，补回抽稀的覆盖面积，避免挪动着生点。
 return {mesh(tier,mats,preview){
   const group=base.mesh(tier,mats,preview);
   if(!tier)return group;
   const pos=group.children[1].geometry.attributes.position;
   const point=V(),root=V(),tip=V(),factor=tier===1?1.115:1.32;
   const pivot=(.99-505/512)/.98;
   for(let i=0;i<pos.count;i+=4){
     root.fromBufferAttribute(pos,i).lerp(point.fromBufferAttribute(pos,i+1),.5);
     tip.fromBufferAttribute(pos,i+2).lerp(point.fromBufferAttribute(pos,i+3),.5);
     root.lerp(tip,pivot);
     const top=Math.max(pos.getY(i),pos.getY(i+1),pos.getY(i+2),pos.getY(i+3));
     const unit=top>root.y?Math.min(factor,(p.height-root.y)/(top-root.y)):factor;
     for(let k=0;k<4;k++){
       point.fromBufferAttribute(pos,i+k).sub(root).multiplyScalar(unit).add(root);
       pos.setXYZ(i+k,point.x,point.y,point.z);
     }
   }
   return group;
 }};
}

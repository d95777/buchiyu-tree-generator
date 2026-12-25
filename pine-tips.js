import * as T from 'three';
const Y=new T.Vector3(0,1,0);
const V=(x,y,z)=>new T.Vector3(x,y,z);
const tau=Math.PI*2;
// 每一束针都落在一根由母枝延伸出来的小枝上。原针叶图集每半幅的根点为 (256,480)。
export function pineTips({clusters,leaf,tube,vtx,band,p,r}){
  const rootT=(1-.009-480/512)/.982;
  for(const {pt,size,light} of clusters){
    const phase=r(0,tau);
    const count=Math.max(6,Math.round(10*size));
    for(let j=0;j<count;j++){
      const angle=phase+j*2.39996+r(-.22,.22);
      const d=V(Math.cos(angle),0,Math.sin(angle)),lateral=d.clone().cross(Y);
      const lift=(j+.4)/count,reach=size*(.8-.57*lift)*r(.88,1.17);
      const end=pt.clone().addScaledVector(d,reach).addScaledVector(Y,size*(lift*.74-.18));
      const mid=pt.clone().lerp(end,.54).addScaledVector(Y,-size*.057).addScaledVector(lateral,r(-.065,.065));
      tube([pt,mid,end],[.024*size,.016*size,.009*size],3);
      const shoots=Math.max(5,Math.round(14*p.density*r(.81,1.16)));
      for(let i=0;i<shoots;i++){
        const along=i===0?1:.18+.8*((i*.61803398+j*.319)%1);
        const a=along<.5?pt:mid,b=along<.5?mid:end;
        const origin=a.clone().lerp(b,along<.5?2*along:2*along-1);
        const axis=b.clone().sub(a).normalize();
        const side=axis.clone().cross(Y).normalize();
        const radial=side.clone().applyAxisAngle(axis,i*2.4+j*.38);
        const grow=axis.clone().multiplyScalar(.46).addScaledVector(radial,r(.25,.89)).addScaledVector(Y,r(.24,.98)).normalize();
        const across=grow.clone().cross(side).normalize().applyAxisAngle(grow,i*1.93+phase);
        const scale=size*r(.52,.89),width=scale*r(.79,1.03),tile=r()<.5?0:1;
        const start=leaf.pos.length/3;
        const normal=grow.clone().multiplyScalar(.36).addScaledVector(d,.44).addScaledVector(Y,.48+lift*.38).normalize();
        const shade=light*r(.87,1.12)*(.81+.23*lift);
        for(const t of [0,1])for(const u of [0,1]){
          const v=origin.clone().addScaledVector(grow,(t-rootT)*scale).addScaledVector(across,(u-.5)*width);
          vtx(v,normal,u,1-t,shade,tile,t?1.19:.74);
        }
        band(start,1,i);
      }
    }
  }
}

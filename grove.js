import {pineTips} from './pine-tips.js';
import * as T from 'three';
import {Surface,trunk} from './pine.js';
import {random} from './textures.js';

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const Y=V(0,1,0),tau=Math.PI*2;
const dir=a=>V(Math.cos(a),0,Math.sin(a));
const shift=(o,...pairs)=>pairs.reduce((v,[d,k])=>v.addScaledVector(d,k),o.clone());
const clamp=T.MathUtils.clamp;
const smooth=T.MathUtils.smoothstep;
export const groveIds=new Set(['pine','willow','oak','birch']);

export function groveTree(p,s){
  const pine=s.id==='pine',willow=s.id==='willow',oak=s.id==='oak',birch=s.id==='birch';
  const wood=new Surface(),leaf=new Surface(),r=random(p.seed+58),fol=random(p.seed+1801);
  const tube=trunk(wood,random(p.seed+44)),girth=p.girth/s.base.girth,width=p.width/s.base.width;
  const radius=(pine?.28:oak?.31:willow?.29:.181)*girth;
  const lean=Math.tan((p.lean-s.base.lean)*Math.PI/180),nudge=r(-.16,.16);
  const clusters=[];
  // 所有位置在局部树高约十个单位的空间生成，最后以根颈为零点换算米。
  function stroke(a,b,w,arc,steps=6,end=.014){
    const side=b.clone().sub(a).cross(Y).normalize(),line=[],radii=[];
    const kink=r(-.15,.15),phase=r(0,6.28);
    for(let j=0;j<=steps;j++){
      const t=j/steps,bend=Math.sin(Math.PI*t);
      const pt=shift(a.clone().lerp(b,t),[Y,arc*bend],[side,bend*(kink+.067*Math.sin(9*t+phase))]);
      line.push(pt);radii.push(end+(w-end)*(1-t)**1.1*(1+.23*Math.exp(-t*10)));
    }
    tube(line,radii,w>.13?9:w>.055?6:3);
    return line;
  }
  function leader(path,w){
    const curve=new T.CatmullRomCurve3(path.map(q=>V(...q)));
    const line=curve.getPoints(21);
    for(let i=1;i<line.length-1;i++){
      line[i].x+=r(-.038,.038);line[i].z+=r(-.045,.045);
    }
    tube(line,line.map((q,j)=>w*(.065+.935*(1-j/21)**.88)*(1+.38*Math.exp(-j*.98))),12);
    return line;
  }
  const bend=r(-.25,.25);
  const path=pine?[[0,0,0],[-.42,.76,.26],[-1.13,1.54,.68],[-2.24,2.16,1.26],[-2.74,3.64,1.0],[-3.08,5.19,.59],[-2.78,6.58,1.02],[-2.54,7.61,1.30],[-2.68,8.62,.92]]:
    birch?[[0,0,0],[-.22,1.55,-.06],[-.48,3.11,.19],[-.47,4.55,-.11],[-1.08,5.88,.15],[-1.54,7.48,.36],[-1.88,8.73,.19]]:
    willow?[[0,0,0],[.02,1.76,.11],[-.26,3.62,.14],[-.72,5.16,.24],[-.29,6.47,.6],[-.72,8.48,.85]]:
    [[0,0,0],[.14,1.83,-.2],[-.21,3.5,.18],[-.19,4.72,-.08],[.36,6.31,-.25],[.47,7.37,.09],[-.2,8.49,.29]];
  const line=leader(path.map(([x,y,z])=>[x+bend*Math.sin(y*.74),y,z+nudge*Math.sin(y)]),radius);
  const base=birch?line[4]:null;
  const twin=birch?leader([base.toArray(),[.48,3.02,.18],[1.34,3.96,.32],[1.96,5.88,.23],[2.26,7.05,.16]],radius*.89):null;
  // 地表根从树干过渡到分叉，根梢贴地，避免星形锥体。
  for(let j=0;j<(birch?4:7);j++){
    const angle=j*2.4+r(-.2,.2),d=dir(angle),side=dir(angle+1.57),w=radius*r(.31,.58);
    const end=shift(V(0,birch?-.12:-.27,0),[d,radius*r(2.38,3.65)]);
    const mid=shift(V(0,.06,0),[d,radius*1.75],[side,r(-.105,.105)]);
    tube([line[1],shift(V(0,.21,0),[d,radius*.85]),mid,mid.clone().lerp(end,.63).addScaledVector(side,.09),end],
      [w*.98,w,w*.63,w*.31,birch?.009:w*.32],6);
    if(!birch){
      const rootTip=shift(end,[Y,-r(.37,willow||oak?1.45:.78)],[side,r(-.24,.24)],[d,.12]);
      const elbow=end.clone().lerp(rootTip,.35).addScaledVector(side,.09);
      tube([end,elbow,rootTip.clone().lerp(elbow,.37).addScaledVector(side,-.073),rootTip],[w*.32,w*.23,w*.11,.005],6);
      if(j%2===0)stroke(elbow,shift(rootTip,[side,radius],[Y,.1]),w*.18,.05,3,.005);
    }
  }
  function tuft(pt,size,stretch=1){
    clusters.push({pt:pt.clone(),size,stretch,light:r(.84,1.12)});
  }
  function limb(origin,end,w,amp,scale,number){
    const main=stroke(origin,end,w,amp,7,.025);
    const outward=end.clone().sub(origin);outward.y=0;outward.normalize();
    const a=Math.atan2(outward.z,outward.x);
    const spread=willow?.77:pine?.65:birch?.91:.96;
    for(let k=0;k<number;k++){
      const f=(k+.5)/number,point=main[2+Math.floor(4.99*f)];
      const d=dir(a+(k%2?1:-1)*r(.52,1.64));
      const tip=shift(point,[d,scale*spread*r(.61,1.32)],[Y,scale*(willow?-.24:pine?1.01:.84)*r(.63,1.24)]);
      const lateral=stroke(point,tip,w*(.53-.22*f),willow?.13:-.11,4);
      const l=scale*r(.62,.89);
      if(!willow)tuft(tip,l,pine?1.03:1);
      if(!willow&&!pine&&k%2===0){
        const sideTip=shift(lateral[2],[Y,l*.62],[outward,l*r(.52,.9)]);
        stroke(lateral[2],sideTip,.032,-.05,3,.008);
        tuft(sideTip,l*.75,pine?.65:1);
      }
    }
    tuft(end,pine?scale*.86:scale,pine?1.05:1);
  }
  // 松树在弯折处留出长段空干，枝梢收成不连片的针簇。
  if(pine){
    const groups=Math.max(3,Math.round(p.arms*.67));
    for(let j=0;j<groups;j++){
      const f=j/(groups-1),idx=j===0?6:Math.round(10+f*9);
      const anchor=line[idx],a=j===0?1.22:j===groups-1?-.44:2.4*j+.65+r(-.27,.27);
      const length=j===0?2.94:j===groups-1?2.03:(2.55-1.16*f)*r(.83,1.15);
      const end=shift(anchor,[dir(a),length],[Y,j===0?1.27:j===groups-1?1.48:r(1.24,1.87)]);
      limb(anchor,end,radius*(.48-.3*f),-.15,j===0?.94:r(.97,1.11),p.forks);
      if(j%2===0){
        const stub=shift(anchor,[dir(a+2.8),.45],[Y,.24]);
        stroke(anchor,stub,.042,-.05,3,.011);
      }
    }
    tuft(line.at(-1),.86,.99);
  }else{
    const arms=willow?Math.max(4,Math.round(p.arms*.73)):p.arms;
    for(let j=0;j<arms;j++){
      const f=j/(arms-1),a=2.39996*j+r(-.34,.34);
      const secondary=birch&&j%3===0;
      const index=secondary?Math.round(8+10*f):Math.round((willow?9:oak?7:6)+(willow?10:oak?12:14)*f);
      const pt=(secondary?twin:line)[index];
      const length=(willow?2.86-1.61*f:oak?3.44-1.97*f:secondary?1.65:2.39-1.42*f)*r(.79,1.13);
      const rise=willow?1.87-1.4*f+Math.sin(j*4)*.67:oak?r(.98,1.81)-.18*f:secondary?r(.94,1.6):r(1.24,1.95)-.51*f;
      const tip=shift(pt,[dir(a),length],[Y,rise]);
      if(birch&&secondary)tip.y+=.72;
      if(oak&&j===0)tip.add(V(.88,-.19,-1.56));
      if(oak&&j===1)tip.add(V(.15,.17,1.58));
      const size=willow?r(1.17,1.48):oak?r(1.27,1.54):r(.94,1.27);
      limb(pt,tip,radius*(.55-.38*f)*(secondary?.67:1),willow?.69:birch?-.24:-.085,size,p.forks);
    }
    tuft(line.at(-1),birch?1.36:1.55);
    if(twin)tuft(twin.at(-1),1.01);
    if(oak)tuft(line[8],1.06);
    if(oak||birch)for(let j=0;j<3;j++){
      const pt=line[3+j],tip=shift(pt,[dir(j*2.41),r(.52,1.34)],[Y,r(.15,.59)]);
      stroke(pt,tip,.042,-.08,4);tuft(tip,r(.49,.68));
    }
  }
  // 共用的树干网格按高度和半径控制颜色，白桦保留亮色的皮孔纹理。
  for(let j=0;j<wood.pos.length;j+=3){
    const h=wood.pos[j+1],moss=birch?0:1-smooth(h+.145*Math.sin(wood.pos[j]*12),.08,.83);
    const tone=(birch?.77:.79)*(.96+.085*Math.sin(wood.pos[j+2]*7+h))*(.97+.05*wood.norm[j+1]);
    wood.color[j]=tone*(1-.58*moss);wood.color[j+1]=tone*(1+.54*moss);wood.color[j+2]=tone*(1-.27*moss);
  }
  function vtx(p,n,u,v,light,tile,shade){
    const k=light*shade;
    leaf.push(p,n,(tile+.008+u*.984)*.5,.009+.982*v,[k,k,k]);
  }
  function band(first,rows,j){
    for(let tier=0;tier<3;tier++){
      if(j%[1,2,4][tier])continue;
      const step=rows===1?1:[1,2,5][tier];
      const ids=leaf.index[tier];
      for(let t=0;t<rows;t+=step){
        const a=first+2*t,b=first+2*Math.min(rows,t+step);
        ids.push(a,a+1,b,b,a+1,b+1);
      }
    }
  }
  if(pine)pineTips({clusters,leaf,tube,vtx,band,p,r:fol});
  else for(const {pt,size,stretch,light} of clusters){
    const count=Math.max(5,Math.round((pine?164:willow?69:oak?26:24)*p.density*size**.86));
    for(let j=0;j<count;j++){
      const start=leaf.pos.length/3,tile=fol()<.5?1:0;
      const a=j*2.4+fol(-.42,.42),out=dir(a),e=fol(-.86,1);
      const ring=Math.sqrt(1-e*e),offset=shift(V(),[out,ring],[Y,e*stretch]);
      const lum=light*fol(.86,1.1)*(.86+.18*e+.012*pt.y);
      if(willow){
        const d=dir(a+fol(-.13,.13)),across=V(d.z,0,-d.x);
        const curtain=.72+.23*Math.sin(pt.x*1.74+pt.z*.63)+.09*Math.sin(a*3+pt.y);
        const run=Math.min(pt.y-1.32,fol(2.83,5.14)*(.75+.21*size)*curtain),extent=size*fol(.74,1.23),phase=fol(0,6.28);
        for(let k=0;k<=5;k++){
          const t=[0,.1,.25,.45,.7,1][k],curve=[.02,.48,.84,.985,1.035,1.04][k];
          const mid=shift(pt,[d,extent*curve+.054*Math.sin(phase+6*t)*t],[Y,extent*[.29,.235,.015,-.33,-.47,-.5][k]-run*[0,0,.018,.161,.55,1][k]]);
          const normal=shift(d,[Y,[3,1.7,.71,.16,-.024,-.105][k]]).normalize();
          const w=size*(.4+.062*Math.sin(t*4+phase))*(k===0?.36:1);
          for(const u of [0,1])vtx(shift(mid,[across,(u*2-1)*w]),normal,u,[0,.14,.32,.52,.77,1][k],light*(1.09-.32*t),tile,.96+.093*d.x);
        }
        band(start,5,j);
      }else{
        const pos=shift(pt,[offset,size*fol(.18,pine?.75:.84)]);
        const normal=shift(offset,[Y,.32]).normalize();
        const side=dir(a+1.571+fol(-1,1)),rise=shift(Y,[out,fol(-1.4,1.4)]).normalize();
        const w=size*fol(.61,1.01)*(pine?1.06:1.14),h=w*(pine?1.09:1);
        for(const t of [0,1])for(const u of [0,1]){
          const point=shift(pos,[side,(u-.5)*w],[rise,(t-.5)*h]);
          const n=shift(normal,[side,(u-.5)*.53],[rise,(t-.5)*.62]).normalize();
          vtx(point,n,u,1-t,lum,tile,.9+.14*t);
        }
        band(start,1,j);
      }
    }
  }
  let top=0;
  for(const a of [wood.pos,leaf.pos])for(let i=0;i<a.length;i+=3){
    
    a[i]=a[i]*width+lean*a[i+1]*.7;
    a[i+2]=a[i+2]*width*(oak?.91:1);
    top=Math.max(top,a[i+1]);
  }
  // 降档时保留最高针束的原顶点，不移动枝条或重排随机数。
  if(pine){
    const peak=leaf.pos.findIndex((v,i)=>i%3===1&&v===top);
    if(peak>=0){
      const start=Math.floor(peak/12)*4;
      for(const tier of [1,2])if(!leaf.index[tier].includes(start)){
        leaf.index[tier].push(start,start+1,start+2,start+2,start+1,start+3);
      }
    }
  }
  return {mesh(tier,mats,preview){
    const group=new T.Group();group.name=s.id+'_'+p.seed;group.userData={...p,tier};
    group.add(wood.mesh(mats[0],tier,p.height/top,preview),leaf.mesh(mats[1],tier,p.height/top,preview));
    group.children[1].geometry.userData.cards=group.children[1].geometry.index.count/(willow?[30,18,6][tier]:6);
    return group;
  }};
}

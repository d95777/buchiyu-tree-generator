import * as T from 'three';
import {Surface,trunk} from './pine.js';
import {random} from './textures.js';
const mix=T.MathUtils.lerp;
const vec=(...a)=>new T.Vector3(...a),Y=vec(0,1,0);
const dir=a=>vec(Math.cos(a),0,Math.sin(a));
const at=(base,...pairs)=>pairs.reduce((p,[d,k])=>p.addScaledVector(d,k),base.clone());
export function springTree(p,willow){
  const r=random(p.seed+27),f=random(p.seed+641),wood=new Surface(),crown=new Surface();
  const tube=trunk(wood,random(p.seed+1466)),w=willow;
  const rootR=(w?.35:.39)*p.girth,spots=[];
  function path(points,radius,end,steps=7,sides=6){
    const line=new T.CatmullRomCurve3(points).getPoints(steps);
    const radii=line.map((_,i)=>end+(radius-end)*((1-i/steps)**.84)*(1+.15*Math.exp(-i)));
    tube(line,radii,sides);return line;
  }
  function limb(a,b,R,end,bow,sway,n=7){
    const side=b.clone().sub(a).cross(Y).normalize();
    const c=at(a.clone().lerp(b,.33),[side,sway],[Y,bow*.86]);
    const d=at(a.clone().lerp(b,.69),[side,r(-.18,.21)],[Y,bow]);
    return path([a,c,d,b],R,end,n,R>.165?9:R>.056?6:3);
  }
  const core=w?[[0,-.09,0],[.17,.81,.08],[.03,1.57,.16],[-.45,2.7,.1],[-.86,3.64,-.22],[-.86,4.95,-.45],[-.41,5.78,-.49],[-.05,7.02,-.26]]:
    [[0,-.08,0],[-.24,.66,.12],[-.27,1.31,.2],[.15,2.01,.14],[.57,2.62,-.15],[.56,3.52,-.08],[.2,4.25,.27],[.54,5.26,.34],[1.3,6.12,.14]];
  const base=path(core.map(a=>vec(...a)),rootR,.058,22,12);
  for(let j=0;j<7;j++){
    const d=dir(j*2.4+r(-.24,.24)),side=d.clone().cross(Y);
    const end=at(vec(0,-.1,0),[d,r(.77,1.45)]);
    path([base[2],at(base[1],[d,.39]),at(end.clone().multiplyScalar(.64),[Y,.18],[side,r(-.16,.16)]),end],r(.11,.22),.018,6,6);
  }
  function put(point,N,tile,u,v,shade){
    const c=w?[shade*.96,shade,.9*shade]:[shade,shade*.97,shade];
    crown.push(point,N,((tile%3)+.009+.982*u)/3,(Math.floor(tile/3)+.01+.98*v)*.5,c);
  }
  // 固定每条枝片的顶点范围。低模保留同一接枝点，柳条减少弧线分段。
  const strips=[];
  function strip(n,order){
    const start=crown.pos.length/3-2*(n+1);
    strips.push({start,n,order});
  }
  // 枝根、拱顶和垂梢沿同一条三次曲线过渡。拱顶两边切线连续，顶部加密取样。
  const willowRows=[
    [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15],
    [0,2,4,6,7,9,11,13,15],
    [0,3,5,8,12,15]
  ];
  const sample=[0,.085,.17,.26,.35,.43,.50,.57,.64,.71,.80,.91,1,1.15,1.32,1.5];
  function tassel(origin,angle,reach,fall,shine,outer,order){
    const d=dir(angle),side=dir(angle+Math.PI/2),twist=f(-.46,.46),flutter=f(0,6.28);
    const tile=outer?Math.floor(f(3,6)):Math.floor(f(0,4));
    const breadth=(outer?f(.26,.46):f(.52,.86))*(tile===5?.73:1);
    const lift=reach*f(.26,.45),end=Math.min(fall,origin.y-.16);
    const turn=f(-.37,.37),breeze=f(.09,.34);
    const tip=at(origin,[d,reach],[Y,-end],[side,turn],[vec(1,0,.4),breeze]);
    const apex=at(origin,[d,reach*.64],[Y,lift],[side,turn*.38]);
    const tangent=at(d.clone().multiplyScalar(reach*.234),[side,turn*.075]);
    const crownArc=new T.CubicBezierCurve3(origin,at(origin,[d,reach*.28],[Y,lift*.79]),apex.clone().sub(tangent),apex);
    const elbow=at(origin,[d,reach*.99],[Y,-.29*end],[side,turn*.64]);
    const middle=new T.CubicBezierCurve3(apex,apex.clone().add(tangent),at(elbow,[Y,(end*.29+lift)*.59]),elbow);
    const tail=new T.CubicBezierCurve3(elbow,at(elbow,[Y,-.26*end]),at(tip,[Y,.19*end],[side,.07*Math.cos(flutter)]),tip);
    const split=(83+tile*6)/512;
    for(const t of sample){
      const u=t<.5?t*2:t<1?(t-.5)*2:(t-1)*2;
      const curve=t<.5?crownArc:t<1?middle:tail;
      const mid=curve.getPoint(u);
      if(t>=1)mid.addScaledVector(side,.029*Math.sin(u*6.28+flutter)*u);
      const v=t<.5?mix(.01,split+.028,u):t<1?mix(split+.028,.52,u):mix(.52,.99,u);
      const cross=side.clone().applyAxisAngle(Y,twist*Math.sin(t*3+flutter));
      const normal=at(d,[Y,2.4*Math.exp(-t*4.6)-.12],[side,.17*Math.cos(flutter)]).normalize();
      const multiplier=shine*(.70+.35*Math.exp(-3*t)+.14*t);
      const half=.5*breadth*(.93+.12*Math.sin(t*2.65))*(1-.22*Math.max(0,t-.68));
      for(const x of [0,1])put(at(mid,[cross,half*(2*x-1)]),normal,tile,x,(v-.01)/.98,multiplier);
    }
    strip(sample.length-1,order);
  }
  if(w){
    for(let j=0;j<p.arms;j++){
      const t=j/(p.arms-1),a=j*2.39996+.46+r(-.21,.21);
      const src=base[Math.round(7+13*t)],d=dir(a);
      const len=p.width*r(.83,1.13)*(3.32-1.87*t);
      const tip=at(src,[d,len],[Y,2.69-1.97*t+r(-.51,.37)]);
      const branch=limb(src,tip,rootR*(.57-.4*t),.041,.29,r(-.42,.43),10);
      for(let k=0;k<=p.forks;k++){
        const isEnd=k===p.forks;
        const from=branch[4+Math.floor(k*5/p.forks)],b=a+(k%2?1:-1)*r(.5,1.46);
        const goal=isEnd?tip:at(from,[dir(b),r(.53,1.34)*p.width],[Y,r(.26,.99)]);
        if(!isEnd)limb(from,goal,.059-.031*t,.011,.12,r(-.15,.15),4);
        const light=r(.80,1.08)+.11*t;
        const length=(2.36+.37*len+r(-.34,.7))*(.91+.16*Math.sin(2.8*a+1.3*k));
        // 同一条主枝上的柳丝长短相关，长短交替让主枝可见。
        const skirt=.82+.22*Math.cos(a*2+.2)+.14*Math.sin(3*a-.85);
        const drape=(j%3===1&&isEnd?1.47:1)*length*skirt;
        const total=Math.round((isEnd?16:7)*p.density);
        for(let q=0;q<total;q++){
          const phi=(isEnd?a:b)+q*2.399+f(-.23,.23);
          const outer=q%3===0;
          const reach=f(.6,1.34)*(isEnd?1.27:.98);
          tassel(goal,phi,reach,drape*f(.72,outer?1.28:1.08)*(outer?1.07:.96),light*f(.92,1.12),outer,q);
        }
      }
    }
    for(let k=0;k<30;k++)tassel(base.at(-1),k*2.4,r(.68,1.67),r(1.34,2.78),1.14,k%4===0,k);
  }else{
    // 先确立老树的主枝，再在短枝上布花。高低、横向长度与上扬角分开控制。
    const scaffold=[
      [6,3.06,5.1,3.84],[7,-.2,4.7,4.43],[8,1.31,3.9,4.05],[10,4.35,3.89,4.64],
      [10,2.66,3.95,5.15],[12,.42,3.81,5.29],[13,5.35,3.49,5.44],
      [14,1.96,2.91,5.37],[15,3.77,2.84,6.42],[17,.15,2.62,6.65],[20,2.3,1.92,6.92]
    ];
    const tuft=(point,span,a)=>spots.push([point,span,a,r(.88,1.1)]);
    for(let j=0;j<p.arms;j++){
      const [idx,theta,len,y]=scaffold[j]||[r(11,19)|0,j*2.4,r(2.1,3.7),r(4,6.64)];
      const src=base[idx],a=theta+r(-.2,.2),d=dir(a),right=dir(a+1.57);
      const tip=at(src,[d,len*p.width*r(.92,1.08)],[Y,y-src.y+r(-.37,.36)]);
      const amp=rootR*(.67-.49*j/p.arms);
      const arc=r(-.44,.48),sway=r(-.73,.7);
      const branch=path([src,
         at(src.clone().lerp(tip,.23),[Y,.24+arc],[right,sway*.87]),
         at(src.clone().lerp(tip,.48),[Y,-.22+arc*.5],[right,sway]),
         at(src.clone().lerp(tip,.76),[Y,.10+arc*.51],[right,-sway*.28]),tip],amp,.035,10,amp>.165?9:6);
      for(let k=0;k<=p.forks;k++){
        const outer=k===p.forks,origin=branch[outer?10:4+Math.floor(5*k/p.forks)];
        const phi=a+(k%2?1:-1)*r(.43,1.54);
        const reach=r(.72,1.53)*(outer?.67:1),v=dir(phi);
        const end=at(origin,[v,reach],[Y,r(.25,1.31)]);
        const twig=limb(origin,end,amp*.39,.012,r(-.23,.24),r(-.21,.21),5);
        for(let b=0;b<3;b++){
          const start=twig[b+2],ax=phi+(b===0?1.45:b===1?-1.15:0)+r(-.32,.32);
          const bud=at(start,[dir(ax),r(.31,.82)],[Y,r(.13,.59)]);
          limb(start,bud,.026,.006,-.061,r(-.09,.09),3);
          tuft(bud,r(.63,1.08),ax);
        }
        tuft(end,r(.76,1.08),phi);
        tuft(origin,r(.39,.67),a);
      }
      tuft(branch[3],.58,a);
      if(j<6){
        // 外缘附着在短弯枝上的低垂花穗，留下枝间天光。
        for(const k of [6,8,10]){
          const from=branch[k],v=dir(a+r(-1.2,1.2));
          const bud=at(from,[v,r(.49,1.01)],[Y,r(-.61,.17)]);
          const little=limb(from,bud,.035,.006,.11,.08,4);
          tuft(little[2],.43,a);tuft(bud,.58,a);
        }
      }
    }
    tuft(base.at(-1),1.08,0);
    for(const [pt,size,a,light] of spots){
      const n=Math.round(12*p.density*size);
      for(let j=0;j<n;j++){
        const b=a+2.39996*j+f(-.29,.29),e=f(-.52,1.12),d=dir(b);
        const grow=at(d,[Y,e]).normalize(),across=dir(b+1.57).applyAxisAngle(grow,f(-1.34,1.34));
        const upward=at(d,[Y,.57+e*.73]).normalize();
        const span=size*f(.55,1.12),width=span*f(.83,1.19),tile=Math.floor(f(0,6));
        const tone=light*(.53+.24*e+.065*pt.y)*f(.85,1.13);
        for(const t of [0,1])for(const u of [0,1]){
          const v=at(pt,[grow,(t+.004)*span],[across,(u-.5)*width]);
          const N=at(upward,[across,(u-.5)*.65],[Y,.43*t]).normalize();
          put(v,N,tile,u,1-t,tone*(.73+.37*t));
        }
        strip(1,j);
      }
    }
  }
  let top=0;
  for(const surface of [wood,crown])for(let i=0;i<surface.pos.length;i+=3){
    const y=surface.pos[i+1];
    surface.pos[i]+=y*(p.lean-(w?9:5))*.014;
    top=Math.max(top,y);
    if(surface===wood){
      const L=.86+.12*Math.sin(surface.pos[i]*4+surface.pos[i+2]*2.7),m=w?Math.max(0,1-y/.68):0;
      wood.color[i]=L*(1-.41*m);wood.color[i+1]=L*(1+.34*m);wood.color[i+2]=L*(1-.13*m);
    }
  }
  const peak=crown.pos.findIndex((v,i)=>i%3===1&&v===top);
  const cards=[0,0,0];
  for(const {start,n,order} of strips){
    const hasPeak=peak>=start*3&&peak<(start+2*(n+1))*3;
    for(let tier=0;tier<3;tier++){
      if(!hasPeak&&order%(1<<tier))continue;
      cards[tier]++;
      const rows=n===1?[0,1]:willowRows[hasPeak?0:tier];
      for(let i=1;i<rows.length;i++){
        const a=start+rows[i-1]*2,b=start+rows[i]*2;
        crown.index[tier].push(a,a+1,b,b,a+1,b+1);
      }
    }
  }
  return {mesh(tier,mats,preview=false){
    const group=new T.Group();
    group.name=(willow?'Willow_':'Sakura_')+p.seed;
    group.userData={...p,tier};
    group.add(wood.mesh(mats[0],tier,p.height/top,preview),crown.mesh(mats[1],tier,p.height/top,preview));
    group.children[1].geometry.userData.cards=cards[tier];
    return group;
  }};
}

import * as T from 'three';
import {Surface,trunk} from './pine.js';
import {random} from './textures.js';
import {branchTiers} from './treegen.js';

const V=(...a)=>new T.Vector3(...a),up=V(0,1,0);
const dir=a=>V(Math.cos(a),0,Math.sin(a));
const move=(p,...offsets)=>offsets.reduce((v,[d,k])=>v.addScaledVector(d,k),p.clone());
const golden=2.3999632297;

export function woodland(p,s){
  const maple=s.id==='maple',spruce=s.id==='spruce';
  // 分离木质和枝叶的随机序列。改变疏密不会移动枝杈。
  const r=random(p.seed+1301),f=random(p.seed+7311);
  const wood=new Surface(),leaf=new Surface(),tube=trunk(wood,random(p.seed+467));
  const radius=(maple?.355:spruce?.213:.377)*p.girth/s.base.girth;
  const width=p.width/s.base.width,tilt=Math.tan((p.lean-s.base.lean)*Math.PI/180);
  const pads=[],cards=[];
  function branch(origin,tip,base,end,sag,side,steps=6,radial=6){
    const lateral=tip.clone().sub(origin).cross(up).normalize();
    const first=move(origin.clone().lerp(tip,.31),[lateral,side],[up,sag*.67]);
    const mid=move(origin.clone().lerp(tip,.67),[lateral,-side*.24],[up,sag]);
    const points=new T.CatmullRomCurve3([origin,first,mid,tip]).getPoints(steps);
    const radii=points.map((_,i)=>end+(base-end)*(1-i/steps)**.94*(1+.18*Math.exp(-1.6*i)));
    const start=wood.pos.length/3,low=wood.index[2],prior=low.length;
    tube(points,radii,radial);
    // 只简化不再分叉的末梢，首尾截面不动，叶柄在低模仍落在枝尖。
    if(radial===3){
      low.length=prior;
      const tip=start+steps*4;
      for(let k=0;k<3;k++)low.push(start+k,start+k+1,tip+k,start+k+1,tip+k+1,tip+k);
      low.push(tip,tip+1,tip+2);
    }
    return points;
  }
  function pad(pt,a,span,grade,kind=0){
    pads.push({pt,a,span,grade,kind,tint:r(.81,1.12)});
  }
  const spine=maple?[[0,-.07,0],[-.04,.72,.07],[-.41,1.61,.15],[-.57,2.24,.10],[-.22,3.04,-.21],
      [.41,3.61,-.28],[.64,4.42,.09],[.41,5.21,.41],[-.16,5.82,.52],[-.25,6.66,.4],[.22,7.26,.21]]:
    spruce?[[0,-.09,0],[.04,2,.02],[-.04,4.62,.07],[.02,7.28,.025],[.04,9.82,.04]]:
    [[0,-.08,0],[.08,1.16,.03],[-.08,2.67,-.14],[.13,3.98,.03],[.58,5.4,.18],[.54,6.88,-.22],[.18,8.91,-.31]];
  const curve=new T.CatmullRomCurve3(spine.map(([x,y,z])=>V(x,y,z)));
  const line=curve.getPoints(26);
  for(let i=1;i<26;i++){
    const amp=spruce?.013:maple?.063:.042;
    line[i].x+=r(-amp,amp);line[i].z+=r(-amp,amp);
  }
  tube(line,line.map((_,i)=>radius*(.036+.964*(1-i/26)**.83)*(1+.46*Math.exp(-i*1.4))),12);
  for(let i=0;i<8;i++){
    const a=i*golden+r(-.27,.27),d=dir(a),side=dir(a+Math.PI/2);
    const length=radius*r(2.25,3.71),w=radius*r(.37,.63);
    const shoulder=move(V(0,.105,0),[d,radius*1.31],[side,r(-.085,.085)]);
    const bend=move(V(0,.029,0),[d,length*.71],[side,r(-.16,.16)]);
    tube([line[1],shoulder,bend,move(V(0,-.081,0),[d,length])],[w,w*.87,w*.47,.009],6);
  }
  if(spruce){
    // 每轮主枝的方位交错。下层老枝下垂，顶端新梢逐渐上扬。
    const tiers=branchTiers({seed:p.seed,branches:4*p.arms});
    for(const [j,tier] of tiers.entries()){
      const t=tier.t,a=tier.angle+r(-.115,.115),d=dir(a);
      const point=line[6+Math.round(19*t)];
      const length=(.28+2.78*(1-t)**.95)*r(.86,1.09);
      const rise=length*(-.086+.26*t)+r(-.09,.13);
      const tip=move(point,[d,length],[up,rise]);
      const limb=branch(point,tip,radius*(.41-.29*t),.011,-length*(.07+.055*(1-t)),r(-.12,.12),7);
      const span=.58+.58*(1-t),n=p.forks+1;
      for(let i=0;i<n;i++){
        const k=1+Math.floor(i*6.8/n),q=i/n;
        for(const side of [-1,1]){
          const phi=a+side*(1.21-.51*q+r(-.18,.18));
          const v=dir(phi),size=(.19+.78*(1-t))*(1-.51*q)*r(.74,1.06);
          const end=move(limb[k],[v,size*.81],[up,-size*(.55-.48*t)+r(-.09,.1)]);
          branch(limb[k],end,.021*(1-.54*t),.005,-.013,r(-.06,.06),2,3);
          pad(end,phi,span*(.95-.26*q),-.62+.62*t,1);
        }
        pad(limb[k],a,span*.86,.08+.17*t,2);
      }
      pad(tip,a,span,.04+.53*t,2);
    }
    for(let j=0;j<8;j++)pad(line[24+j%3],j*golden,.52,.87+j*.12,2);
  }else if(!maple){
    // 成龄银杏：粗壮的主轴向上延伸，低位大枝横展后回升。短枝沿长枝分簇，留出树冠内膛。
    const angles=[2.65,-.44,4.36,1.38,3.08,.06,5.32,2.13,3.98,.06,1.96,5.43,2.9];
    for(let j=0;j<p.arms;j++){
      const t=j/(p.arms-1),a=(angles[j]??j*golden)+r(-.24,.24);
      const d=dir(a),side=dir(a+Math.PI/2),src=line[6+Math.round(t*17)];
      const length=(3.01-1.9*t+.96*Math.sin(t*3.78))*r(.87,1.08);
      const height=2.08+.38*Math.sin(t*Math.PI)+r(-.25,.29)-1.04*t;
      const end=move(src,[d,length],[up,height],[side,r(-.34,.34)]);
      const w=radius*(.52-.383*t);
      const limb=branch(src,end,w,.018,-.08+.18*t,r(-.41,.43),9);
      for(let k=0;k<=p.forks;k++){
        const last=k===p.forks;
        const joint=limb[last?9:3+Math.floor(6*k/p.forks)];
        const theta=a+(k%2?1:-1)*r(.62,1.49);
        const tip=move(joint,[dir(theta),r(.62,1.23)*(1-.43*t)],[up,r(.57,1.46)*(1-.32*t)]);
        const bough=branch(joint,tip,w*.4,.011,-.18,r(-.16,.18),5);
        for(let m=0;m<2;m++){
          const base=bough[2+2*m],angle=theta+(m?1:-1)*r(.59,1.48);
          const bud=move(base,[dir(angle),r(.3,.8)],[up,r(.31,.75)]);
          branch(base,bud,.024,.006,-.052,r(-.061,.068),2,3);
          pad(bud,angle,r(.66,.97),r(.12,.63));
        }
        pad(tip,theta,r(.90,1.14),.57);
        pad(bough[3],theta+1.72,.81,.34);
      }
      pad(end,a,.86,.58);
      for(let k=4;k<9;k+=2)pad(limb[k],a+k*golden,.76,.56);
    }
    for(let k=0;k<9;k++){
      const anchor=line[22+k%5],heading=k*golden;
      const tip=move(anchor,[dir(heading),r(.29,.74)],[up,r(.77,1.63)]);
      branch(anchor,tip,.037,.008,-.06,.06,3,3);pad(tip,heading,1.03,.76);
    }
  }else{
    // 红枫以偏冠和水平分层形成通透的伞形轮廓。
    for(let j=0;j<p.arms;j++){
      const t=j/(p.arms-1);
      const mapleAngle=[2.68,-.46,1.97,4.05,.26,2.37,-1.37,1.12,3.18,5.81,2.14,.09];
      const a=(maple?(mapleAngle[j]??golden*j):golden*j+.21)+r(-.19,.19);
      const d=dir(a),across=dir(a+Math.PI/2);
      const stemIndex=maple?Math.round(8+t*15):Math.round(7+t*17);
      const origin=line[stemIndex],span=maple?4.37-2.97*t:2.49-1.57*t;
      const length=span*r(.79,1.13);
      const rise=maple?1.12+.64*Math.cos(j*3.22)+r(-.13,.31):1.76-.79*t+r(-.22,.41);
      const tip=move(origin,[d,length],[up,rise],[across,r(-.29,.25)]);
      if(maple){
        tip.y+=j===2?.55:j===6?-.35:0;
        tip.x-=t*t*.73;
      }
      const thick=radius*(.55-.388*t);
      const limb=branch(origin,tip,thick,.023,maple?r(-.28,.41):r(-.39,-.09),r(-.39,.41),9);
      for(let k=0;k<=p.forks;k++){
        const end=k===p.forks,at=limb[end?9:5+Math.floor(3.99*k/p.forks)];
        const phi=a+(k%2?1:-1)*r(.69,1.49);
        const ext=(maple?r(.72,1.29):r(.59,.97))*(1-.27*t);
        const goal=move(at,[dir(phi),ext],[up,maple?r(.36,.92):r(.58,1.47)]);
        const twig=branch(at,goal,thick*(end?.29:.44),.008,maple?r(-.13,.15):-.096,r(-.13,.16),5);
        for(let m=0;m<2;m++){
          const base=twig[2+2*m],heading=phi+(m%2?1:-1)*r(.84,1.68);
          const spur=move(base,[dir(heading),maple?r(.38,.79):r(.18,.53)],[up,maple?r(-.14,.28):r(.31,.75)]);
          branch(base,spur,.028,.005,-.03,r(-.07,.07),3,3);
          pad(spur,heading,r(.66,.97),maple?.04:.61);
        }
        pad(goal,phi,r(.81,1.09),maple?.21:.73);
        if(k%2===0&&t>.18)pad(twig[2],phi+.8,.66,maple?.24:.48);
      }
      if(!maple)for(let k=3;k<8;k+=2)pad(limb[k],a+k*golden,r(.35,.64),.64);
      else if(j%2===0)pad(limb[3],a,.61,.23);
    }
    for(let i=0;i<6;i++)pad(line[24+i%3],i*golden,.84,maple?.42:1);
  }

  // 枝片的底部中点固定在枝轴上，叶尖向外。各枝团用自己的外法线，抑制纸片状亮斑。
  for(const {pt,a,span,grade,kind,tint} of pads){
    const count=Math.max(3,Math.round(p.density*(spruce?(kind===1?4:6):maple?11:12)));
    const local=dir(a),height=pt.y/10;
    for(let j=0;j<count;j++){
      const az=a+(spruce?f(-1.21,1.21):golden*j+f(-.3,.3));
      const out=dir(az),pitch=grade+(spruce?f(-.32,.41):maple?f(-.35,.5):f(-.67,.76));
      const grow=move(out,[up,pitch]).normalize();
      const across=dir(az+Math.PI/2).applyAxisAngle(grow,spruce||maple?f(-1.42,1.42):f(-1.02,1.02));
      const len=span*f(.64,1.17)*(spruce?1.02:maple?1.06:1.04);
      const breadth=len*(spruce?.84:maple?1.03:1.04);
      const tile=spruce||maple?Math.floor(f(0,6)):Math.floor(f(0,3))+(j%3===0?3:0),start=leaf.pos.length/3;
      const normal=move(local.clone().multiplyScalar(.46),[out,.64],[up,.16+pitch*.7+height*.38]).normalize();
      const light=tint*f(.86,1.08)*(.66+height*.4+.1*pitch);
      const root=(1-.009-505/512)/.982;
      for(const t of [0,1])for(const u of [0,1]){
        const pos=move(pt,[grow,len*(t-root)],[across,breadth*(u-.5)]);
        const N=move(normal,[across,.37*(u-.5)],[up,t*.27]).normalize();
        const shade=light*(.64+.46*t);
        leaf.push(pos,N,(tile%3+.01+.98*u)/3,(Math.floor(tile/3)+.991-.982*t)/2,
          [shade,shade*(maple?f(.94,1.04):1),shade]);
      }
      cards.push([start,j]);
    }
  }
  let top=0,peak=-1;
  for(const surface of [wood,leaf])for(let i=0;i<surface.pos.length;i+=3){
    const y=surface.pos[i+1];
    surface.pos[i]=surface.pos[i]*width+tilt*y*.77;surface.pos[i+2]*=width;
    if(y>top){top=y;peak=surface===leaf?Math.floor(i/12)*4:-1}
    if(surface===wood){
      const shade=.78+.13*surface.norm[i+1]+.047*Math.sin(5*surface.pos[i+2]+8*surface.pos[i]);
      const moss=1-T.MathUtils.smoothstep(y+.08*Math.sin(15*surface.pos[i]),0,.51);
      surface.color[i]=shade*(1-.38*moss);surface.color[i+1]=shade*(1+.24*moss);surface.color[i+2]=shade*(1-.22*moss);
    }
  }
  for(const [a,order] of cards)for(let k=0;k<3;k++){
    if(a!==peak&&order%(1<<k))continue;
    leaf.index[k].push(a,a+1,a+2,a+2,a+1,a+3);
  }
  return {mesh(tier,mats,preview=false){
    const group=new T.Group();group.name=s.id+'_'+p.seed;group.userData={...p,tier};
    group.add(wood.mesh(mats[0],tier,p.height/top,preview),leaf.mesh(mats[1],tier,p.height/top,preview));
    group.children[1].geometry.userData.cards=leaf.index[tier].length/6;
    return group;
  }};
}

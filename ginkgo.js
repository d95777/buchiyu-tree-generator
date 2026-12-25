import * as T from 'three';
import {Surface,trunk} from './pine.js';
import {random} from './textures.js';
import {groveMaterials} from './grove-materials.js';

// 每条主枝依次记录着生高度、方位、水平长度、抬升和半径。末三枝只在增加主枝时生长。
const V=(...xyz)=>new T.Vector3(...xyz), up=V(0,1,0);
const D=a=>V(Math.cos(a),0,Math.sin(a));
const step=(v,...pairs)=>pairs.reduce((p,[d,k])=>p.addScaledVector(d,k),v.clone());
const skeleton=[
  [2.56,-.27,4.17,1.43,.165],[3.04,2.58,3.88,1.16,.158],
  [3.36,4.19,3.78,1.85,.174],[3.56,.52,3.18,1.62,.14],
  [3.72,2.97,3.84,2.22,.175],[4.12,5.42,3.42,2.17,.13],
  [4.38,1.01,2.84,1.31,.12],[4.76,3.71,2.80,2.05,.105],
  [5.16,.12,2.53,1.38,.102],[5.72,2.48,2.30,1.37,.094],
  [6.08,5.24,1.86,1.29,.083],[6.31,.63,1.41,.89,.054],
  [6.65,3.16,1.22,.48,.045],
  [3.9,1.87,3.24,1.36,.119],[5.5,4.12,2.26,1.47,.091],[6.87,5.15,1.18,.68,.043]
];
export function ginkgoTree(p,s,season){
  const width=p.width/s.base.width,tilt=Math.tan(T.MathUtils.degToRad(p.lean-s.base.lean));
  const rng=random(p.seed+52);
  const wood=new Surface(),leaf=new Surface(),bark=trunk(wood,random(p.seed+921)),sites=[];
  const tube=(points,radii,sides)=>bark(points,radii.map(r=>r*p.girth),sides);
  const stem=[[0,-.025,0],[.018,1.43,-.045],[.104,2.6,.027],[.087,3.53,.135],[.21,4.45,.236],
    [.13,5.72,.31],[-.13,6.23,.295],[-.22,7.08,.15],[-.63,7.65,-.09],[-.82,8.73,-.08],[-1.56,9.64,.11]];
  const line=new T.CatmullRomCurve3(stem.map(([x,y,z])=>V(x+tilt*y,y,z))).getSpacedPoints(36);
  tube(line,line.map(v=>.021+.268*(1-Math.min(1,v.y/9.15))**1.55+.047*Math.exp(-Math.abs(v.y)*3)),12);

  function shoot(A,B,R,end,bow,bend,steps,sides){
    const side=B.clone().sub(A).cross(up).normalize();
    const a=step(A.clone().lerp(B,.28),[up,bow*.62],[side,bend]);
    const b=step(A.clone().lerp(B,.67),[up,bow],[side,bend*.37+rng(-.09,.09)]);
    const pts=new T.CatmullRomCurve3([A,a,b,B]).getPoints(steps);
    tube(pts,pts.map((_,i)=>end+(R-end)*(1-i/steps)**1.05*(1+.24*Math.exp(-i*1.9))),sides);
    return pts;
  }
  function tuft(twig,angle,length,tilt,tone){
    sites.push({twig,angle,length,tilt,tone});
  }
  const joint=h=>line.reduce((a,b)=>Math.abs(h-a.y)<Math.abs(h-b.y)?a:b);
  for(let i=0;i<p.arms;i++){
    const j=p.arms<s.base.arms?Math.round(i*(s.base.arms-1)/(p.arms-1)):i;
    const [h,a,base,dy,w]=skeleton[j];
    const origin=joint(h),az=a+rng(-.1,.1),d=D(az);
    const end=step(origin,[d,base*width*rng(.93,1.075)],[up,dy+rng(-.15,.18)]);
    const low=h<3.72,upper=h>=5.72;
    const points=shoot(origin,end,w,.017,low?.27:rng(-.16,.26),rng(-.38,.38),9,6);
    const n=upper?Math.max(1,p.forks-1):p.forks+1;
    const colour=rng(.88,1.11);
    for(let k=0;k<n;k++){
      const base=points[n===1?9:Math.round(4.1+4.9*k/(n-1))];
      const phi=az+(k%2?-1:1)*rng(.54,1.47);
      const size=rng(.78,1.21)*(upper?.69:1);
      const lift=low&&k%3===1?rng(-.66,-.28):rng(.19,.94);
      const tip=step(base,[D(phi),size*rng(.58,1.05)],[up,lift]);
      const secondary=shoot(base,tip,w*(.39-.045*k),.008,rng(-.12,.14),rng(-.17,.16),5,3);
      const adjust=lift<0?-.39:.17;
      for(let m=0;m<3;m++){
        const start=secondary[2+m],heading=phi+(m%2?-1:1)*rng(.7,1.9);
        const bud=step(start,[D(heading),size*rng(.22,.59)],[up,adjust+rng(-.23,.39)]);
        tuft(shoot(start,bud,.019,.004,.045,rng(-.05,.05),2,3),heading,size*rng(.66,1.06),adjust,colour);
      }
      tuft(secondary,phi,size,adjust,colour);
      tuft(secondary.slice(0,3),phi+.8,size*.79,adjust+.13,colour);
    }
    tuft(points,az,upper?.75:1.07,.38,colour);
    if(j<8&&j%3!==0){
      const branch=points[3],tip=step(branch,[D(az-1.5),.55],[up,-.09]);
      tuft(shoot(branch,tip,.03,.005,.16,.11,3,3),az-1.5,.53,-.12,colour);
    }
  }
  // 让主梢伸出冠层，保留两段细枝的负空间。
  for(const [height,angle,len] of [[7.81,.64,.33],[8.42,2.57,.51],[9.64,3.54,.57]]){
    const branch=joint(height);
    for(let k=0;k<4;k++){
      const az=angle+k*1.69,tip=step(branch,[D(az),rng(.17,.39)],[up,rng(.09,.34)]);
      tuft(shoot(branch,tip,.016,.004,.052,.036,2,3),az,len,.52,1.03);
    }
  }
  for(let i=0;i<wood.pos.length;i+=3){
    const t=.76+.11*Math.cos(wood.pos[i]*12+wood.pos[i+1]*.49)+.1*wood.norm[i+1];
    wood.color[i]=.91*t;wood.color[i+1]=1.52*t;wood.color[i+2]=2.37*t;
  }
  const counts=season===3?[0,0,0]:growFans(p,season,sites,leaf);
  let top=0;
  for(const surface of [wood,leaf])for(let i=1;i<surface.pos.length;i+=3)top=Math.max(top,surface.pos[i]);
  const scale=p.height/top;
  return {mesh(tier,mats,preview=false){
    const group=new T.Group();
    group.name=s.id+'_'+p.seed;
    group.userData={...p,tier};
    // 叶色已在线性空间内插值。导出时不再做第二次伽马变换。
    group.add(wood.mesh(mats[0],tier,scale,true),leaf.mesh(mats[1],tier,scale,true));
    group.children[1].geometry.userData.cards=counts[tier];
    if(!preview)for(const child of group.children){
      const colors=child.geometry.attributes.color.array;
      for(let i=0;i<colors.length;i++)colors[i]=Math.min(1,colors[i]);
    }
    return group;
  }};
}

const palette=[
  ['#7aaf39','#b4ce47','#dfe988'],
  ['#417532','#80a531','#c6d74a'],
  ['#a45e19','#e9a82c','#ffdc60'],
  ['#9e753f','#b89250','#ead89e']
];
// 保留两侧弧线、缺口两端和谷底。低一档时两侧各减少一个采样点。
const rim=[-1,-.85,-.69,-.54,-.4,-.265,-.132,-.055,0,.055,.132,.265,.4,.54,.69,.85,1];
const kept=new Set([0,2,4,7,8,9,12,14,16]);
const near=[3,4,5,6,7,8,9,10,11],far=[3,5,6,7,8,9,11];
function growFans(p,season,sites,leaf){
  const counts=[0,0,0],rows=[];
  let peak=-1,highest=-Infinity,extra=null;
  const r=random(p.seed+718);
  const [base,main,edge]=palette[season].map(c=>new T.Color(c));
  function vertex(v,n,u,t,color){leaf.push(v,n,u,t,[color.r,color.g,color.b])}
  for(const {angle,length,tilt,tone,twig} of sites){
    const twigDir=twig.at(-1).clone().sub(twig[0]).normalize();
    const outward=V(Math.cos(angle),0,Math.sin(angle)).lerp(twigDir,.48).normalize();
    const total=Math.round((8+8*length)*p.density);
    const phase=r(0,6.28),lift=r(-.3,.5),warmth=r(.15,.94);
    for(let j=0;j<total;j++){
      // 按枝条本身的折线插值，避免叶柄悬空。梢端的叶向外展开。
      const t=.12+.88*(j+r(.08,.92))/total;
      const pos=t*(twig.length-1),index=Math.floor(pos);
      const origin=twig[index].clone().lerp(twig[index+1],pos-index);
      const a=j*2.39996+phase+r(-.38,.38);
      const tangent=twigDir.clone().cross(up).normalize().applyAxisAngle(twigDir,a);
      const dir=outward.clone().multiplyScalar(.4+.55*t).addScaledVector(tangent,.97)
        .addScaledVector(up,tilt+lift+r(-.39,.69)).normalize();
      const span=r(.116,.218)*(.75+length*.28);
      const petiole=span*r(.83,1.74);
      const root=origin.clone().addScaledVector(dir,petiole);
      const axis=dir.clone().addScaledVector(up,-r(.15,.8)).normalize();
      const side=axis.clone().cross(up).normalize().applyAxisAngle(axis,r(-1.0,1.0));
      const front=side.clone().cross(axis).normalize();
      const sh=front.y<0?-1:1;
      const normal=front.clone().multiplyScalar(sh).addScaledVector(up,.42).normalize();
      const shade=tone*r(.79,1.05)*(.83+.18*t+.12*dir.y);
      const tint=main.clone().lerp(base,(1-warmth)*.51).multiplyScalar(shade);
      const stem=tint.clone().multiplyScalar(.57);
      const a0=leaf.pos.length/3;
      // 一片叶用一个渐窄的叶柄和两瓣薄片。保留试样的随机数步进，疏叶不改变其它叶位。
      for(const sign of [-1,1])vertex(origin.clone().addScaledVector(side,sign*.008),normal,.5,0,stem);
      vertex(root,normal,.5,0,tint.clone().multiplyScalar(.82));
      const aperture=r(.91,1.22),cut=r(.17,.4),skew=r(-.12,.12),cup=r(.05,.19);
      for(let k=0;k<rim.length;k++){
        const x=rim[k],jitter=r(-.034,.034),light=r(.27,.56);
        const use=kept.has(k);
        if(!use&&root.y+span*1.4<=highest)continue;
        const angle=aperture*x;
        const lens=span*(1+skew*x+jitter-(x===0?cut:Math.abs(x)<.06?.055:0));
        const q=root.clone().addScaledVector(side,lens*Math.sin(angle)).addScaledVector(axis,lens*Math.cos(angle))
          .addScaledVector(front,(cup*x*x-.048*Math.abs(x))*span*sh);
        if(!use&&q.y<=highest)continue;
        const n=normal.clone().addScaledVector(side,-.25*x).normalize();
        const c=tint.clone().lerp(edge,light).multiplyScalar(.77+.26*shade);
        if(use)vertex(q,n,(x+1)/2,1,c);
        if(q.y>highest){
          highest=q.y;peak=a0;
          extra=use?null:{q,n,c,k,x};
        }
      }
      if(root.y>highest){highest=root.y;peak=a0;extra=null}
      // 沿每根短枝交错抽样，三档都保留梢端和全树最高点。
      rows.push([a0,total-1-j]);
    }
  }
  // 最高点若在被省略的弧段上，用它替换同侧内点，保持原有树高标尺和缺口。
  if(extra){
    const {q,n,c,k,x}=extra;
    const i=peak+(k<=3?4:k<=6?5:k<=11?9:10);
    q.toArray(leaf.pos,i*3);n.toArray(leaf.norm,i*3);c.toArray(leaf.color,i*3);
    leaf.uv[i*2]=(x+1)/2;
  }
  for(const [a,order] of rows)for(let tier=0;tier<3;tier++){
    if(a!==peak&&(tier===1?order%3===2:tier===2&&order%3!==0))continue;
    const ids=leaf.index[tier],steps=tier&&a!==peak?far:near;
    ids.push(a,a+1,a+2);
    for(let k=1;k<steps.length;k++)ids.push(a+2,a+steps[k-1],a+steps[k]);
    counts[tier]++;
  }
  return counts;
}

// 扇形轮廓由网格给出。导出使用放射状脉纹贴图，网页近景以导数抗锯齿绘制同一组脉纹。
export function ginkgoMaterials(season){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#f3f3f3';ctx.fillRect(0,0,512,512);
  ctx.strokeStyle='#fff';
  for(let i=-13;i<=13;i++){
    const t=i%2?.4:.04;
    ctx.lineWidth=i%2?1.15:1.8;
    ctx.beginPath();ctx.moveTo(256+512*t*i/26,512*t);ctx.lineTo(256+512*i/26,512);ctx.stroke();
  }
  const veins=new T.CanvasTexture(canvas);
  veins.flipY=false;veins.colorSpace=T.SRGBColorSpace;
  const mats=groveMaterials('ginkgo',season,veins);
  const mat=mats[1];
  // 单片网格没有透明底，侧看时也保留细叶柄。
  mat.alphaTest=0;
  const lighting=mat.onBeforeCompile;
  mat.customProgramCacheKey=()=> 'independent-fan-'+season;
  mat.onBeforeCompile=shader=>{
    lighting(shader);
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','');
    shader.fragmentShader=shader.fragmentShader.replace('vec3 basePaint=diffuseColor.rgb;',`
      vec3 basePaint=diffuseColor.rgb;
      float t=vMapUv.y;
      float a=(vMapUv.x-.5)/max(t,.001);
      float stroke=abs(fract(a*13.+.5)-.5);
      float finer=abs(fract(a*26.+.5)-.5);
      float vein=(1.-smoothstep(.012,.055,stroke))+.7*smoothstep(.37,.44,t)*(1.-smoothstep(.013,.049,finer));
      float fade=1.-smoothstep(.03,.115,fwidth(a));
      basePaint*=1.+.26*vein*fade*smoothstep(.03,.22,t);
    `);
  };
  return mats;
}

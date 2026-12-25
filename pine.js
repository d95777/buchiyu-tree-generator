import * as T from 'three';
import {random} from './textures.js';
const vec=(...args)=>new T.Vector3(...args), Y=vec(0,1,0),X=vec(1,0,0),Z=vec(0,0,1);
const rad=T.MathUtils.degToRad, turn=(d,a)=>d.clone().applyAxisAngle(Y,a);
const add=(v,...args)=>args.reduce((s,[dir,t])=>s.addScaledVector(dir,t),v.clone());
const tau=2*Math.PI;
export const defaults={height:9,girth:1,width:.94,density:1,lean:7,arms:9,forks:3,seed:1024};
export class Surface{
  light=[];pos=[];uv=[];color=[];norm=[];index=[[],[],[]];
  push(v,n,u,w,k){
    this.pos.push(...v);this.norm.push(...n);this.uv.push(u,w);this.color.push(...k);
  }
  mesh(mat,tier,scale,preview){
    const g=new T.BufferGeometry();
    // 导出中低模时一并去掉未引用顶点。
    const used=[...new Set(this.index[tier])].sort((a,b)=>a-b), remap=new Map(used.map((v,i)=>[v,i]));
    for(const [name,a,n] of [['position',this.pos,3],['normal',this.norm,3],['color',this.color,3],['uv',this.uv,2]])
      {
        const packed=new Float32Array(used.length*n);
        used.forEach((v,i)=>{for(let j=0;j<n;j++)packed[i*n+j]=a[v*n+j]});
        g.setAttribute(name,new T.BufferAttribute(packed,n));
      }
    if(this.light.length){
      const col=g.getAttribute('color'),uv=g.getAttribute('uv'),pos=g.getAttribute('position');
      if(preview)g.setAttribute('branchLight',new T.Float32BufferAttribute(used.map(i=>this.light[i]),1));
      else for(let j=0;j<used.length;j++){
        const value=T.MathUtils.clamp(.36+.72*this.light[used[j]]+.14*(1-uv.getY(j))+.07*Math.sin(scale*(pos.getY(j)*3+pos.getZ(j))),.46,1.14);
        for(let c=0;c<3;c++)col.array[j*3+c]=Math.min(1,(col.array[j*3+c]*value)**2.2);
      }
    }else if(!preview){
      const col=g.getAttribute('color');
      for(let j=0;j<col.array.length;j++)col.array[j]=col.array[j]**2.2;
    }
    g.setIndex(this.index[tier].map(i=>remap.get(i)));g.scale(scale,scale,scale);
    const m=new T.Mesh(g,mat);m.name=mat.name;m.castShadow=true;m.receiveShadow=true;return m;
  }
}
// 复现 Godot 随机数流。每张枝片的嫩叶与受光采样也会影响下一张的位置。
function godotRandom(seed){
  const mul=6364136223846793005n,inc=2885390081777926815n;
  let state=BigInt.asUintN(64,(inc+BigInt(seed))*mul+inc);
  function next(){
    const s=state;
    state=BigInt.asUintN(64,s*mul+inc);
    const v=Number(BigInt.asUintN(32,((s>>18n)^s)>>27n)),rot=Number(s>>59n);
    return (v>>>rot|v<<(-rot&31))>>>0;
  }
  return (min=0,max=1)=>{
    const exp=next();
    const f=exp?Math.fround(((next()|0x80000001)>>>0)*2**(-32-Math.clz32(exp))):0;
    return Math.fround(Math.fround(f*Math.fround(max-min))+Math.fround(min));
  };
}
export function trunk(wood,rng){
  // 逐段投影横截面，保持树皮纹理顺着枝条延伸。网页采用逆时针正面。
  function tube(line,radii,sides){
    const base=wood.pos.length/3,stride=sides+1,phase=rng(0,tau);
    let axis=X,dist=0;
    line.forEach((pos,i)=>{
      const t=line[Math.min(i+1,line.length-1)].clone().sub(line[Math.max(i-1,0)]).normalize();
      axis=(!i||Math.abs(t.dot(axis))>.98?t.clone().cross(Math.abs(t.z)<.85?Z:X):axis.projectOnPlane(t)).normalize();
      if(i)dist+=pos.distanceTo(line[i-1]);
      for(let j=0;j<=sides;j++){
        const a=tau*j/sides,ray=axis.clone().applyAxisAngle(t,a);
        const wave=Math.sin(a*3+i*.2+phase)+.42*Math.sin(a*5-phase);
        wood.push(add(pos,[ray,radii[i]*(1+.084*wave)]),ray,j/sides,dist/(.34+radii[0]*3),[.5373,.3922,.2667].map(v=>v*.9586*(.85-.1*wave)));
      }
    });
    wood.index.forEach((ids,level)=>{
      const step=Math.min(1<<level,sides/3);
      for(let i=1;i<line.length;i++){
        const u=base+stride*(i-1),v=u+stride;
        for(let j=0;j<sides;j+=step){
          const b=j+step;
          ids.push(u+j,u+b,v+j,u+b,v+b,v+j);
        }
      }
      const cap=base+stride*(line.length-1);
      for(let j=step;j<sides-step;j+=step)ids.push(cap,cap+j,cap+j+step);
    });
  }
  return tube;
}
export function generate(p){
  const wood=new Surface(),leaf=new Surface(),tips=[],rng=godotRandom(p.seed),offset=godotRandom(p.seed)(-1,1);
  const tube=trunk(wood,rng);
  const stem=t=>vec(.36*(Math.sin(t*7.6+offset)-Math.sin(offset))*.105+t*Math.tan(rad(p.lean))*2.3,t*3.6,.108*.36*Math.sin(t*10));
  const r=(.185+.185*Math.sqrt(138/140))*p.girth*1.04;
  const line=[vec(0,-.14,0)],radii=[r*1.12];
  for(let i=0;i<=12;i++){line.push(stem(i/12));radii.push(r*(.075+.925*(1-i/12)**1.24))}
  tube(line,radii,12);
  for(let j=0;j<7;j++){
    const d=turn(X,j*tau/7+rng(-.18,.18)),out=d.clone().multiplyScalar(rng(.65,1.13)),w=r*.53;
    tube([stem(.09),add(stem(.04),[d,r*.88],[Y,.05832]),add(vec(),[out,.6],[Y,.04212],[d.clone().cross(Y),.08]),add(out,[Y,-.1])],[w,w*.84,w*.36,.012],6);
  }
  // 四层伞冠，主枝按黄金角展开。
  for(let j=0;j<p.arms;j++){
    const f=j/(p.arms-1),layer=Math.round(f*3)/3,t=.36+.64*(.43*f+.57*layer);
    const start=line[Math.round(t*12)+1],phase=(j*.381966+.5)%1-.5;
    const dir=turn(X,rad(335*phase)+rng(-.18,.18)),side=dir.clone().cross(Y);
    const len=1.75*p.width*rng(.82,1.13)*(1.15-.53*f),a=rad(9+rng(-7,8));
    const end=add(start,[dir,len*Math.cos(a)],[Y,len*Math.sin(a)],[X,.1125]);
    const mid=add(start.clone().lerp(end,.45),[side,rng(-.16,.16)],[Y,-.075]);
    const elbow=add(mid.clone().lerp(end,.58),[side,.08]),w=Math.min(r*.58,.117*(1-.53*f));
    tube([start,mid,elbow,end],[w,w*.75,w*.44,.014],6);tips.push([end,dir,1.07]);
    for(let b=0;b<p.forks;b++){
      const from=b<2?mid:elbow,spread=turn(dir,(b%2?1:-1)*(.52+.38*b)+rng(-.18,.18));
      const goal=add(from,[spread,.37*len],[Y,(.35+.21*f)*.37*len]);
      const m=add(from.clone().lerp(goal,.54),[Y,.055],[dir,.056]);
      tube([from,m,goal],[w*.53,w*.31,.009],6);tips.push([goal,spread,.92]);
    }
  }
  tips.push([line.at(-1),X,1]);
  // 轮流覆盖各枝梢，达到原预设的面数预算就停止。
  const rounds=Math.min(Math.round(p.density*18),Math.floor((10500-wood.index[0].length/3)/(tips.length*8)));
  for(let j=0;j<rounds;j++)for(const [at,dir,k] of tips){
    const phase=j*2.39996+rng(-.32,.32),angle=((phase+Math.PI)%tau-Math.PI)*.78;
    const a=.23+(rng(.08,1.12)-.15*.97)*.76;
    const spread=T.MathUtils.euclideanModulo(j*.5698403+at.y*.83+rng(-1.58,1.58)*.09,1);
    const roll=Math.sign(spread-.5)*Math.abs(spread*2-1)**.76*1.46;
    const out=turn(dir,angle),up=add(vec(),[out,Math.cos(a)],[Y,Math.sin(a)]);
    const right=out.clone().cross(Y).applyAxisAngle(up,roll),normal=right.clone().cross(up);
    const span=k*rng(.52,.92)*1.24,base=leaf.pos.length/3;
    const fresh=rng()<.16,light=T.MathUtils.clamp(.59+.26*a+.08*Math.sin(angle)+rng(-.26,.26)*.55,.16,1);
    const tile=(j+Math.trunc(at.y*20))%2;
    for(let y=0;y<3;y++)for(let x=0;x<3;x++){
      const u=x*.5,v=y*.5;
      const vertex=add(at,[right,span*.96*(u-.5)],[up,span*(v-.0234)],[normal,y===1?-.065*span:0]);
      leaf.light.push(Math.floor(light*255)/255);
      leaf.push(vertex,normal,(tile+.003+.994*u)*.5,1-v,fresh?[.958,1,.886]:[1,1,1]);
    }
    const patterns=[[0,1,3,1,4,3,1,2,4,2,5,4,3,4,6,4,7,6,4,5,7,5,8,7],[0,2,4,2,8,4,8,6,4,6,0,4],[0,2,6,2,8,6]];
    patterns.forEach((seq,l)=>{if(j%(1<<l)===0)for(const i of seq)leaf.index[l].push(base+i)});
  }
  let top=0;
  const box=new T.Box3();
  for(const s of [wood,leaf])for(let i=0;i<s.pos.length;i+=3){
    top=Math.max(top,s.pos[i+1]);if(s===leaf)box.expandByPoint(vec().fromArray(s.pos,i));
  }
  // 降档保留最高枝片，防止独立导入后树顶跳动。替换同一枝梢的第一片。
  let peak=-1;
  for(let i=1;i<leaf.pos.length;i+=3)if(leaf.pos[i]===top){peak=(i-1)/3;break;}
  const card=Math.floor(peak/9),round=Math.floor(card/tips.length);
  for(const tier of [1,2]){
    const ids=leaf.index[tier],count=tier===1?12:6;
    if(peak<0||round%(1<<tier)===0)continue;
    const start=(card%tips.length)*count;
    for(let i=start;i<start+count;i++)ids[i]=card*9+ids[i]%9;
  }
  const scale=p.height/top,c=box.getCenter(vec()),size=box.getSize(vec()),w=Math.max(size.x,size.z);
  const balanced=box.min.y>=top*.08 && box.max.y>=top*.94 && Math.hypot(c.x,c.z)<=top*.18 && w>=top*.55 && w<=top*1.48 && Math.min(size.x,size.z)>=w*.6;
  return {balanced,rounds,mesh(tier,mats,preview=false){
    const group=new T.Group();group.name='Buchiyu_Pine_'+p.seed;group.userData={...p,tier};
    group.add(wood.mesh(mats[0],tier,scale,preview),leaf.mesh(mats[1],tier,scale,preview));return group;
  }};
}
export function variant(anchor,nonce){
  let recipe;
  for(let attempt=0;attempt<5;attempt++){
    const rng=random(nonce+attempt);
    recipe={...anchor,seed:Math.floor(rng(1,1000000))};
    for(const [key,lo,hi] of [['height',2,14],['girth',.8,1.2],['width',.7,1.2],['density',.65,1.45]]){
      const delta=key==='height'?.06:.045,n=key==='height'?10:100;
      recipe[key]=T.MathUtils.clamp(Math.round(anchor[key]*rng(1-delta,1+delta)*n)/n,lo,hi);
    }
    if(generate(recipe).balanced)break;
  }
  return recipe;
}


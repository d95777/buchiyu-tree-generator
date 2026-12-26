import * as T from 'three';
import {ginkgoTree} from './ginkgo.js';

// 各档从同一份大叶网格抽取，切换精度和导出时复用可见性排序。
export function ginkgoLOD(p,s,season){
 const settings={...p},source=ginkgoTree({...p,density:p.density*.407},s,season);
 let rank;
 return {mesh(level,mats,preview=false){
   const group=source.mesh(0,mats,preview);
   const [wood,leaf]=group.children;
   if(season!==3){
     expandFans(leaf.geometry,1.43);
     rank??=visibility(leaf.geometry);
     if(!leaf.geometry.boundingBox)leaf.geometry.computeBoundingBox();
     fans(leaf.geometry,rank,level);
   }
   branches(wood.geometry,leaf.geometry,level);
   group.userData={...settings,tier:level};
   return group;
 }};
}

// 银杏的叶柄与扇面公共顶点是第三点，保持叶柄在原枝条上。
function expandFans(geo,factor){
 const pos=geo.getAttribute('position'),index=geo.index.array;
 const a=new T.Vector3(),v=new T.Vector3(),small=[];
 for(let i=0;i<index.length;){
   const root=index[i+2];
   a.fromBufferAttribute(pos,root);
   let end=i+3;
   while(end<index.length&&index[end]===root)end+=3;
   const corners=[index[i+4]];
   for(let k=i+5;k<end;k+=3)corners.push(index[k]);
   for(const j of corners){
     v.fromBufferAttribute(pos,j).sub(a).multiplyScalar(factor).add(a);
     pos.setXYZ(j,v.x,v.y,v.z);
   }
   // 两侧各省一个外弧采样点，保留中央缺口、叶尖及两侧外缘。
   const outline=corners.length===9?[0,2,3,4,5,6,8].map(k=>corners[k]):corners;
   small.push(index[i],index[i+1],root);
   for(let k=1;k<outline.length;k++)small.push(root,outline[k-1],outline[k]);
   i=end;
 }
 // 去掉外弧不再需要的顶点。
 pack(geo,[...new Set(small)],small);
}

// 多方向正交光栅化，每次只记录离镜头最近的叶面，优先保留轮廓和可见面积较大的叶片。
function visibility(g){
 const pos=g.attributes.position,ids=g.index.array;
 const n=g.userData.cards;
 if(pos.count!==n*10||ids.length!==n*21)throw Error('需要每片七个三角面的大叶银杏');
 if(!n)return [];
 g.computeBoundingBox();
 const ctr=g.boundingBox.getCenter(new T.Vector3()),dim=g.boundingBox.getSize(new T.Vector3());
 const w=196,k=(w-3)/dim.length(),px=new Float32Array(pos.count),py=px.slice(),pz=px.slice();
 const nearest=new Float32Array(w*w),owner=new Int32Array(w*w);
 const hits=new Float32Array(n),outline=new Float32Array(n),area=new Float32Array(n);
 const v=new T.Vector3();
 for(let view=0;view<18;view++){
   const az=view*2.399963,tilt=view<12?(view%3-1)*.26:view<16?.68:view===16?1.52:-1.18;
   const side=new T.Vector3(Math.cos(az),0,-Math.sin(az));
   const towards=new T.Vector3(Math.sin(az)*Math.cos(tilt),Math.sin(tilt),Math.cos(az)*Math.cos(tilt));
   const up=towards.clone().cross(side);
   for(let i=0;i<pos.count;i++){
     v.fromBufferAttribute(pos,i).sub(ctr);
     px[i]=w/2+v.dot(side)*k;py[i]=w/2+v.dot(up)*k;pz[i]=v.dot(towards);
   }
   nearest.fill(-Infinity);owner.fill(-1);
   for(let i=0;i<ids.length;i+=3){
     if(i%21===0)continue;
     const a=ids[i],b=ids[i+1],c=ids[i+2],who=Math.floor(i/21);
     const ax=px[a],ay=py[a],bx=px[b]-ax,by=py[b]-ay,cx=px[c]-ax,cy=py[c]-ay;
     const det=bx*cy-by*cx;
     if(Math.abs(det)<1e-6)continue;
     const x0=Math.ceil(Math.min(ax,px[b],px[c])),x1=Math.max(ax,px[b],px[c]);
     const y0=Math.ceil(Math.min(ay,py[b],py[c])),y1=Math.max(ay,py[b],py[c]);
     for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
       const u=((x-ax)*cy-(y-ay)*cx)/det,t=((y-ay)*bx-(x-ax)*by)/det;
       if(u<0||t<0||u+t>1)continue;
       const j=x+y*w,z=pz[a]+u*(pz[b]-pz[a])+t*(pz[c]-pz[a]);
       area[who]++;
       if(z>nearest[j]){nearest[j]=z;owner[j]=who}
     }
   }
   for(let j=0;j<owner.length;j++){
     const i=owner[j];if(i<0)continue;
     hits[i]++;
     if(owner[j-1]<0||owner[j+1]<0||owner[j-w]<0||owner[j+w]<0)outline[i]++;
   }
 }
 const rank=Array.from({length:n},(_,i)=>{
   const score=(hits[i]+.67*outline[i])/Math.pow(6+area[i],.62);
   return {i,score,exposed:hits[i]/(area[i]+1)};
 });
 // 保留长宽高的六个极值，并给每片局部枝梢留下代表叶，防止远处树梢变秃。
 const cells=new Map(),extreme=new Array(6).fill(-Infinity),tips=[];
 for(const item of rank){
   const i=item.i*10;
   v.fromBufferAttribute(pos,i+2).sub(ctr).multiplyScalar(15/dim.length());
   const key=[Math.round(v.x),Math.round(v.y),Math.round(v.z)].join(',');
   if(!cells.has(key)||cells.get(key).score<item.score)cells.set(key,item);
   for(let j=i+2;j<i+10;j++){
     for(let axis=0;axis<6;axis++){
       const x=pos.array[3*j+axis%3]*(axis<3?1:-1);
       if(x>extreme[axis]){tips[axis]=item;extreme[axis]=x}
     }
   }
 }
 for(const m of cells.values())m.score+=2.3;
 for(const m of tips){m.score=Infinity;m.fixed=true}
 rank.sort((a,b)=>b.score-a.score||a.i-b.i);
 return rank;
}

function pack(g,keep,tri){
 const used=new Map(keep.map((id,i)=>[id,i])),newIds=tri.map(id=>used.get(id));
 if(newIds.some(i=>i===undefined))throw Error('发现未保留的顶点');
 for(const [name,a] of Object.entries(g.attributes)){
   const s=a.itemSize,buf=new Float32Array(s*keep.length);
   keep.forEach((id,i)=>buf.set(a.array.subarray(id*s,(id+1)*s),i*s));
   g.setAttribute(name,new T.BufferAttribute(buf,s));
 }
 g.setIndex(newIds);g.boundingBox=null;g.boundingSphere=null;
}

function fans(g,rank,level){
 const count=Math.round(rank.length*[.697,.43,.245][level]);
 const keep=[],tri=[],pos=g.attributes.position,ids=g.index.array;
 const root=new T.Vector3(),point=root.clone(),box=g.boundingBox;
 const grow=[.025,.127,.235][level];
 for(const {i,exposed,fixed} of rank.slice(0,count)){
   const idx=i*10;
   root.fromBufferAttribute(pos,idx+2);
   const factor=fixed?1:1+grow*(1-.7*exposed);
   for(let j=idx;j<idx+10;j++){
     keep.push(j);
     if(j<idx+3||factor===1)continue;
     point.fromBufferAttribute(pos,j).sub(root).multiplyScalar(factor).add(root).clamp(box.min,box.max);
     pos.setXYZ(j,point.x,point.y,point.z);
   }
   for(let j=i*21;j<i*21+21;j++)tri.push(ids[j]);
 }
 pack(g,keep,tri);g.userData.cards=count;
}

// 按原树皮的纵向纹理坐标拆出各根枝干。枝杈相接的截面不能随降档移动。
function branches(g,foliage,level){
 const pos=g.attributes.position,uv=g.attributes.uv,tri=[],keep=new Set(),runs=[];
 const add=(...items)=>{for(const j of items){tri.push(j);keep.add(j)}};
 for(let i=0;i<pos.count;i++)if(uv.getX(i)===0&&uv.getY(i)===0)runs.push(i);
 runs.push(pos.count);
 // 先恢复各个树皮截面的中心。以叶柄底边中点寻找其在原枝轴上的位置。
 const vec=()=>new T.Vector3();
 const tubes=[],segments=[];
 for(let j=0;j<runs.length-1;j++){
   const start=runs[j],size=runs[j+1]-start;
   let sides=1;while(sides<size&&uv.getX(start+sides)<.9999)sides++;
   if(sides<3||size%(sides+1))throw Error('截面拓扑与预期不符');
   const step=sides+1,last=size/step-1;
   const row={start,sides,step,last,points:[],anchors:[]};
   tubes.push(row);
   for(let i=0;i<=last;i++){
     const point=vec();
     for(let k=0;k<sides;k++)point.add(vec().fromBufferAttribute(pos,start+i*step+k));
     row.points.push(point.divideScalar(sides));
     if(i)segments.push({row,i,a:row.points[i-1],b:point,len:point.distanceToSquared(row.points[i-1])});
   }
 }
 const P=foliage.attributes.position,root=vec(),other=vec(),test=vec();
 for(let k=0;k<P.count;k+=10){
   root.fromBufferAttribute(P,k).lerp(other.fromBufferAttribute(P,k+1),.5);
   let best=Infinity,attachment;
   for(const seg of segments){
     const {a,b,len}=seg;
     if(!len)continue;
     const t=Math.max(0,Math.min(1,((root.x-a.x)*(b.x-a.x)+(root.y-a.y)*(b.y-a.y)+(root.z-a.z)*(b.z-a.z))/len));
     const d=test.lerpVectors(a,b,t).distanceToSquared(root);
     if(d<best){attachment={seg,k,t};best=d}
   }
   if(!attachment)throw Error('找不到叶柄的承托枝');
   attachment.seg.row.anchors.push(attachment);
 }
 const c=new T.Vector3(),a=c.clone();
 function center(start,n){
   c.setScalar(0);for(let j=0;j<n;j++)c.add(a.fromBufferAttribute(pos,start+j));
   c.divideScalar(n);pos.setXYZ(start,c.x,c.y,c.z);
   return start;
 }
 for(const {sides,start,step,last,points,anchors} of tubes){
   const ring=i=>start+i*step;
   if(sides===3&&last<=3){
     // 冬季没有叶柄，仍保留完整的末梢轮廓。
     if(P.count&&!anchors.length)continue;
     if(last===3){
       // 少量三段弯枝保留两个中间截面。
       const x=center(start,3),m=ring(1),n=ring(2),z=center(ring(last),3);
       for(let u=0;u<3;u++){
         const b=m+u,d=m+u+1,e=n+u,h=n+u+1;
         add(x,d,b,b,d,e,d,h,e,e,h,z);
       }
       continue;
     }
     // 末梢以中间三角截面和两个端点收束，原来的 13 面改为 6 面。
     const x=center(start,3),m=ring(1),z=center(ring(last),3);
     for(let u=0;u<3;u++){
       const b=m+u,d=m+u+1;add(x,d,b,b,d,z);
     }
     continue;
   }
   const trunk=sides===12,arm=sides===6;
   const grade=level;
   let offsets=trunk?[[0,2,4,6,8,10,12],[0,2,5,7,10,12],[0,3,6,9,12]][grade]:
     arm&&!grade?[0,1,3,4,6]:arm?[0,2,4,6]:[0,1,2,3];
   const rows=[];
   for(let i=0;i<=last;i++){
     // 主干保持所有分叉点。次枝的第 2、3、4 环都连有叶梢。
     if(trunk&&i<9&&i%[2,3,4][grade])continue;
     if(arm&&i===1)continue;
     if(arm&&i===2&&grade>0)continue;
     if(!arm&&!trunk&&i===1)continue;
     rows.push(ring(i));
   }
   // 如原枝段被合并，叶柄随实际保留的中心线重新定位，只移动柄根。
   for(const {seg,k,t} of anchors){
     const u=seg.i-1+t;
     let hi=1;
     while(hi<rows.length-1&&(rows[hi]-start)/step<u)hi++;
     const loIndex=(rows[hi-1]-start)/step,hiIndex=(rows[hi]-start)/step;
     if(hiIndex-loIndex===1)continue;
     test.lerpVectors(points[loIndex],points[hiIndex],(u-loIndex)/(hiIndex-loIndex));
     root.fromBufferAttribute(P,k).lerp(other.fromBufferAttribute(P,k+1),.5);
     test.sub(root);
     for(const i of [k,k+1]){
       other.fromBufferAttribute(P,i).add(test);P.setXYZ(i,other.x,other.y,other.z);
     }
   }
   const tip=center(ring(last),sides);
   for(let k=1;k<rows.length;k++){
     const x=rows[k-1],z=rows[k];
     for(let m=0;m<offsets.length-1;m++){
       const u=offsets[m],v=offsets[m+1];
       if(k===rows.length-1)add(x+u,x+v,tip);
       else add(x+u,x+v,z+u,x+v,z+v,z+u);
     }
   }
 }
 pack(g,[...keep],tri);
}

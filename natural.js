/*!
 * 写实生成器使用 TreeGen Studio v2.25.0
 * https://github.com/SamG-Coder/ProcThreeTree/tree/v2.25.0
MIT License

Copyright (c) 2026 SamG-Coder and contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
*/
import * as T from 'three';
import {ThreeJSTreeGen,createMeshLOD,rules} from 'threejs-tree-gen';
import {library} from './species.js';

// 让外部仍使用不吃鱼参数，写实骨架内部按树种映射为成年树的生长参数。
const kinds=['Japanese Black Pine','Japanese Cherry','Red Maple','Norway Spruce','Weeping Willow','Silver Birch','Ginkgo','English Oak'];
const profiles=kinds.map(species=>rules({species}));
const clamp=T.MathUtils.clamp;
export const genLicense="MIT License\n\nCopyright (c) 2026 SamG-Coder and contributors\n\nPermission is hereby granted, free of charge, to any person obtaining a copy\nof this software and associated documentation files (the \"Software\"), to deal\nin the Software without restriction, including without limitation the rights\nto use, copy, modify, merge, publish, distribute, sublicense, and/or sell\ncopies of the Software, and to permit persons to whom the Software is\nfurnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in\nall copies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED \"AS IS\", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\nIMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\nFITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\nAUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\nLIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\nOUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN\nTHE SOFTWARE.\n";
export function recipe(p,i,time){
  const source=profiles[i],s=library[i],d=s.base;
  const r={
    species:kinds[i],seed:p.seed,resolution:512,detail:'balanced',
    height:source.height, radius:source.radius*(p.girth/d.girth),
    spread:clamp(source.spread*[.72,1.12,1.21,1.12,1.02,1,1,.95][i]*p.width/d.width,.09,1.24),
    start:[.43,.25,.235,.105,.27,.24,.205,.24][i],
    leafSize:source.leafSize*[1.28,.91,1.12,1.55,1.11,1.13,1.11,1.14][i],
    lean:clamp(source.lean+(p.lean-d.lean)*.012,-.8,.8),
    branches:clamp(Math.round(source.branches*p.arms/d.arms),3,52),
    forks:clamp(Math.round(source.forks*p.forks/d.forks),1,10),
    density:clamp(source.density*[1.15,1.33,1.23,1.28,1.05,1.03,1.12,1.12][i]*p.density/d.density,.25,1.8),
    branchCards:'off',
    trunkNoise:[.32,.18,.22,.07,.27,.08,.12,.26][i],
    surfaceRoots:[.34,.18,.22,.14,.32,.11,.17,.32][i],
    leafRounding:[.24,.38,.29,.21,.14,.23,.21,.31][i],
    crownShade:.82,irregularity:[.73,.61,.72,.37,.57,.62,.44,.73][i],
  };
  if(i===1)Object.assign(r,{branches:Math.round(r.branches*1.4),lift:.44,twist:.81,tips:'#ffb7c9',bend:.68,density:Math.min(1.8,r.density*1.075)});
  if(i===2)Object.assign(r,{lift:.42,bend:.69,twist:.84,leaf:'#90213a',tips:'#e76138',autumnColour:'#dc3011'});
  if(i===4)r.droop=.79;
  if(i===3)Object.assign(r,{leaf:'#245d3b',tips:'#8eaf62',droop:.19});
  if(i===0)Object.assign(r,{leaf:'#285a31',tips:'#9bbe5e',lean:r.lean-.12});
  if(i===1&&time!==0)Object.assign(r,{shape:'oval',organ:'none',leaf:'#527d35',tips:'#a8c85c',leafSize:.13});
  if(i===6&&time!==2)Object.assign(r,{leaf:'#618538',tips:'#bbd755'});
  if(time===0&&i!==1){
    r.leaf=new T.Color(r.leaf||source.leaf).lerp(new T.Color(i===2?'#cc4522':'#a4cd52'),.17).getHexString();
    r.leaf='#'+r.leaf;
    r.density*=.86;
  }
  if(time===2){
    if(s.evergreen){r.leaf=i===0?'#445326':'#36522e';r.tips='#b8ac55'}
    else if(i!==6){r.autumn=i===2?.93:.69;r.autumnColour=['','#de6a27','#d93015','','#cfa63b','#e4b532','','#a8511e'][i]}
  }
  if(time===3){r.habit='snow';if(!s.evergreen)r.density=0}
  return r;
}
export function naturalTree(p,i,time,tier,previous){
  const spec=recipe(p,i,time),key=[i,time,p.seed].join('/');
  let full=previous?.full;
  if(!full||previous.key!==key){
    full?.dispose();full=new ThreeJSTreeGen(spec);
  }else if(previous.spec!==JSON.stringify(spec)){
    try{full.rebuildGeometry(spec)}
    catch{full.dispose();full=new ThreeJSTreeGen(spec)}
  }
  const group=tier?createMeshLOD(full,tier===1?.16:.026):full;
  const box=new T.Box3();
  for(const child of full.children){
    if(!child.geometry.index.count)continue;
    child.geometry.computeBoundingBox();box.union(child.geometry.boundingBox);
  }
  const scale=p.height/Math.max(.001,box.max.y);
  group.scale.setScalar(scale);
  group.name=library[i].name;
  return {group,full,key,spec:JSON.stringify(spec),materials:group.children.map(m=>m.material)};
}
export function exportNatural(model,p,tier,season){
  const out=new T.Group();
  out.name=model.group.name;out.userData={...p,tier,season,style:0};
  for(const [i,child] of model.group.children.entries()){
    if(!child.geometry.index.count)continue;
    const g=child.geometry.clone();
    for(const name of Object.keys(g.attributes))
      if(!['position','normal','uv','color','tangent'].includes(name))g.deleteAttribute(name);
    g.userData={};g.scale(...model.group.scale);
    // 法线贴图以原始字节保存，导出器在翻转法线通道前需要可绘制的图源。
    const mat=model.materials[i].clone();
    const {data,width,height}=mat.normalMap.image;
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data),width,height),0,0);
    const normal=new T.CanvasTexture(canvas);normal.flipY=false;normal.wrapS=mat.normalMap.wrapS;normal.wrapT=mat.normalMap.wrapT;
    mat.normalMap=normal;
    const mesh=new T.Mesh(g,mat);mesh.name=i?'Leaves':'Bark';out.add(mesh);
  }
  return out;
}

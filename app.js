import {wildMaterials} from './wild.js';
import {ginkgoMaterials} from './ginkgo.js';
import {mapleMaterials} from './maple-materials.js';
import {springMaterials} from './flowers.js';
import {naturalTree,exportNatural,genLicense} from './natural.js';
import {groveMaterials} from './grove-materials.js';
import {groveIds} from './grove.js';
import {woodlandAtlas} from './woodland-atlas.js';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {library,buildTree} from './species.js';
import {defaults,variant} from './pine.js';

const $=s=>document.querySelector(s);
const icons={
undo:'M9 5 3 11l6 6M3 11h11a6 6 0 0 1 6 6v2',redo:'m15 5 6 6-6 6m6-6H10a6 6 0 0 0-6 6v2',
open:'M2 19V5h8l2 3h9v3M2 19l4-8h17l-4 8z',save:'M3 3h14l4 4v14H3zM8 3v6h8V3M7 21v-8h10v8',
library:'M3 4h6v16H3zM12 4h3v16h-3zM17 5l4 14',panel:'M3 4h18v16H3zM9 4v16m8-11-3 3 3 3',
search:'M17 10A7 7 0 1 1 3 10a7 7 0 1 1 14 0m-2 5 6 6',
star:'M12 2l3 6.4 7 .8-5.2 5 .9 7-5.7-3.4-6.1 3.4 1-7-5-5 7-.8z',
tiles:'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',list:'M3 5h2m4 0h12M3 12h2m4 0h12M3 19h2m4 0h12',
cube:'M12 2 2 7v10l10 5 10-5V7zM2 7l10 5 10-5M12 12v10',
sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
spring:'M12 21v-9Q12 3 22 3q0 9-10 9M12 16Q2 16 2 7q10 0 10 9M7 21h10',
autumn:'M6 19C1 13 5 7 12 6q7-1 9-4c1 14-6 21-15 17zM3 22l12-11',
snow:'M12 1v22M2.5 6.5l19 11m-19 0 19-11M9 3l3 3 3-3M9 21l3-3 3 3M3 10l4-1-1-4M18 19l-1-4 4-1M3 14l4 1-1 4M18 5l-1 4 4 1',
palette:'M12 2a10 10 0 1 0 0 20c4 0 1-4 3-5s7 0 7-6c0-5-5-9-10-9zM6 12h1m1-5h1m4-1h1m3 4h1',
layers:'m12 2 10 6-10 5L2 8zM2 12l10 5 10-5M2 16l10 6 10-6',
tri:'M12 3 2 20h20z',height:'M12 2v20M8 6l4-4 4 4M8 18l4 4 4-4',grid:'M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18',
tree:'M12 2 5 11h3l-5 7h18l-5-7h3z M12 18v4',
branch:'M12 22V8m0 8-7-7V5m0 4H2m10 5 7-7V3m0 4h3M12 9 9 6',
mesh:'M12 2 2 8v9l10 5 10-5V8z M2 8l10 5 10-5m-10 5v9M2 8l10 14L22 8 2 17M12 2v11',
camera:'M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
settings:'M3 6h5m4 0h9M3 17h10m4 0h4 M12 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
reset:'M4 10a8 8 0 1 1 1 7M4 4v6h6',
dice:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2M7 7h.7M16 7h.7M12 12h.7M7 17h.7M16 17h.7',
spin:'M6 9C0 10 0 17 12 17c12 0 12-7 6-8m-9 5 3 3-3 3 M12 3v8',
fit:'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
focus:'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6'
};
for(const el of document.querySelectorAll('[data-icon]'))el.insertAdjacentHTML('afterbegin','<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[el.dataset.icon]+'"/></svg>');
for(const btn of document.querySelectorAll('button[title]'))btn.setAttribute('aria-label',btn.title);
let timer;
function notice(msg,ms=2300){clearTimeout(timer);$('#notice').textContent=msg;if(ms)timer=setTimeout(()=>$('#notice').textContent='',ms)}
const view=$('#view'),scene=new T.Scene(),cam=new T.PerspectiveCamera(29,1,.05,250);
let renderer;
try{renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})}
catch(e){notice('无法启动三维预览，请开启浏览器硬件加速并重新打开。',0);throw e}
view.append(renderer.domElement);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFShadowMap;
const controls=new OrbitControls(cam,renderer.domElement);
controls.maxPolarAngle=Math.PI*.52;
controls.minDistance=1;controls.maxDistance=110;controls.autoRotateSpeed=1.3;
const hemi=new T.HemisphereLight(0xfffef3,0xd8dec4,1.95);
const sun=new T.DirectionalLight(0xfff5dd,2.2);
sun.position.set(.344786,.69848,.627095).multiplyScalar(30);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:.5,far:55});
sun.shadow.normalBias=.04;sun.shadow.bias=-.00045;sun.shadow.radius=3.3;

const floor=new T.Mesh(new T.PlaneGeometry(140,140),new T.ShadowMaterial({opacity:.39,color:0x172525}));
floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;
const grid=new T.GridHelper(50,50,0x394d49,0x394d49);
grid.material.transparent=true;grid.material.opacity=.21;grid.position.y=-.005;
grid.material.onBeforeCompile=s=>{
  s.vertexShader='varying float d;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n d=length(position.xz);');
  s.fragmentShader='varying float d;\n'+s.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a*=1.0-smoothstep(2.,14.,d);\n#include <opaque_fragment>');
};
scene.add(hemi,sun,grid,floor);
let natural=null,cartoon=[],wasReal=false;
const wire=new T.MeshBasicMaterial({color:0xc1edda,wireframe:true});
let p={...defaults},anchor={...p},tier=0,mode=0,data,tree,species=0,season=1,style=location.hash==='#real'?0:1,mats=[],lastKey='';
const bare=()=>season===3&&!library[species].evergreen;
function materials(index,time,look){
  const id=library[index].id,real=look===0;
  if(index>=8)return wildMaterials(id,time);
  if(!real&&id==='ginkgo')return ginkgoMaterials(time);
  if(!real&&id==='maple')return mapleMaterials(time);
  if(!real&&(id==='willow'||id==='cherry'))return springMaterials(id==='willow',time);
  if(!real&&groveIds.has(id))return groveMaterials(id,time);
  return groveMaterials(id,time,woodlandAtlas(id,time));
}
function clearMaps(set){set.forEach(m=>{m.map.dispose();m.dispose()})}
const fields=[
 ['height','树高',2,14,.1,' m'],['girth','树干粗细',.8,1.2,.01,'×'],['width','冠幅',.7,1.2,.01,'×'],['density','枝叶疏密',.65,1.45,.01,'×'],
 ['lean','树干倾斜',-35,35,1,'°'],['arms','主枝数量',3,16,1,''],['forks','每枝分叉',1,5,1,'']];
const undo=[],redo=[];
const snapshot=()=>({species,season,style,tier,p:{...p},anchor:{...anchor}});
function historyUI(){$('#undo').disabled=!undo.length;$('#redo').disabled=!redo.length}
function saveStep(){
  undo.push(snapshot());if(undo.length>60)undo.shift();redo.length=0;historyUI();
}
function apply(state){
  const sameTree=state.species===species&&state.style===style&&state.season===season;
  const tierOnly=sameTree&&state.tier!==tier&&Object.keys(p).every(k=>p[k]===state.p[k]);
  const heightOnly=sameTree&&state.tier===tier&&state.p.height!==p.height&&Object.keys(p).every(k=>k==='height'||p[k]===state.p[k]);
  ({species,season,style,tier,p}=state);
  anchor={...state.anchor||p};
  // 撤销和重做单次精度切换时，同样保留当前取景和缩放。
  if(tierOnly){update(false);return}
  update();
  if(heightOnly)document.body.classList.add('heightEdited');else fit();
}
function step(src,dst){if(!src.length)return;dst.push(snapshot());apply(src.pop());historyUI()}
$('#undo').onclick=()=>step(undo,redo);$('#redo').onclick=()=>step(redo,undo);
function draw(){renderer.render(scene,cam)}
controls.addEventListener('change',draw);
controls.addEventListener('start',()=>$('#pov').selectedIndex=4);
function fit(index=0){
  document.body.classList.remove('heightEdited');
  const profile=style&&({0:[26,10],1:[19,8],2:[36,11],3:[36,11],4:[20,7],6:[4,6],8:[18,8],9:[13,9],10:[34,9],11:[25,10],12:[19,8],13:[24,9],14:[30,9],15:[24,10]})[species];
  const box=new T.Box3().setFromObject(tree),size=box.getSize(new T.Vector3());
  const distance=Math.max(style&&(profile||groveIds.has(library[species].id))?size.y*2.72:p.height*(species?2.64:24/9),Math.max(size.x,size.z)*2.34/cam.aspect);
  const [azimuth,altitude]=profile||[species?36:68,species?11:24];
  const yaw=T.MathUtils.degToRad([azimuth,0,90,0][index]),elev=T.MathUtils.degToRad([altitude,0,0,89.95][index]);
  controls.target.set(0,p.height*(species?.485:.49),0);
  if(style&&(profile||groveIds.has(library[species].id))){
    box.getCenter(controls.target);controls.target.y-=size.y*.042;
  }
  cam.position.set(Math.sin(yaw)*Math.cos(elev),Math.sin(elev),Math.cos(yaw)*Math.cos(elev)).multiplyScalar(distance).add(controls.target);
  controls.update();draw();$('#pov').selectedIndex=index;
}
$('#pov').onchange=e=>fit(e.target.selectedIndex);
const weather=$('#weather'),ctx=weather.getContext('2d');
let falling=true,frame=0;
const flakes=Array.from({length:230},()=>[Math.random(),Math.random(),Math.random()]);
function snowfall(){
  cancelAnimationFrame(frame);
  weather.hidden=!falling||season!==3;
  if(weather.hidden)return;
  function fall(ms){
    const t=ms*.001,w=weather.width,h=weather.height;
    ctx.clearRect(0,0,w,h);ctx.fillStyle='white';
    for(const [x,y,z] of flakes){
      ctx.globalAlpha=.25+z*.65;ctx.beginPath();
      ctx.arc(((x+.015*t+.015*Math.sin(t+13*y)+1)%1)*w,((y+t*(.038+.105*z))%1)*h,.5+z*z*2.1,0,Math.PI*2);ctx.fill();
    }
    frame=requestAnimationFrame(fall);
  }
  frame=requestAnimationFrame(fall);
}
$('#fall').onclick=()=>{falling=!falling;$('#fall').classList.toggle('active',falling);snowfall()};
let initialized=false;
new ResizeObserver(()=>{
  const w=view.clientWidth,h=view.clientHeight;if(!w||!h)return;
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(w,h,false);
  weather.width=w;weather.height=h;
  cam.aspect=w/h;cam.updateProjectionMatrix();
  if(!initialized||(!document.body.classList.contains('heightEdited')&&(cam.aspect<.8||$('#pov').selectedIndex===0))){fit();initialized=true}else draw();
}).observe(view);
function dispose(group){group.children.forEach(m=>m.geometry.dispose())}
const triangleCount=$('#count');
let countFlash;
function showCount(count){
  const value=count.toLocaleString('zh-CN'),prev=triangleCount.textContent;
  if(value===prev)return;
  triangleCount.textContent=value;
  if(!prev||document.body.classList.contains('clean'))return;
  countFlash?.cancel();
  countFlash=triangleCount.animate([
    {color:'var(--flash-ink)',backgroundColor:'var(--flash-fill)',boxShadow:'0 0 0 4px var(--flash-fill)',offset:0},
    {color:'var(--flash-ink)',backgroundColor:'var(--flash-fill)',boxShadow:'0 0 0 4px var(--flash-fill)',offset:.38},
    {backgroundColor:'transparent',boxShadow:'0 0 0 4px transparent'}
  ],{duration:850,easing:'ease-out'});
}
function display(){
  tree.children.forEach((m,i)=>{m.visible=!i||mode!==1&&!bare();m.material=mode===2?wire:mats[i]});
  const count=tree.children.reduce((sum,m)=>sum+(m.visible?m.geometry.index.count/3:0),0);
  showCount(count);$('#meters').textContent=p.height.toFixed(1)+' m';
  $('#cards').parentNode.lastChild.textContent=style&&!['ginkgo','maple'].includes(library[species].id)?' 枝片':' 叶片';
  $('#cards').textContent=(tree.children[1].visible?natural?tree.stats.leaves:(tree.children[1].geometry.userData.cards??tree.children[1].geometry.index.count/3/(species===0?[8,4,2][tier]:tier?2:4)):0).toLocaleString('zh-CN');
  floor.visible=mode!==2&&$('#shadow').classList.contains('active');
  grid.visible=$('#grid').classList.contains('active');draw();
}
function active(sel,i){[...$(sel).children].forEach((btn,j)=>btn.classList.toggle('active',j===i))}
function update(rebuild=true){
  if(tree){
    scene.remove(tree);
    if(natural){
      tree.children.forEach((m,i)=>m.material=natural.materials[i]);
      if(tree!==natural.full)tree.dispose();
      if(style){natural.full.dispose();natural=null}
    }else dispose(tree);
  }
  const key=[species,season,style].join('-');
  if(key!==lastKey){
    clearMaps(cartoon);cartoon=[];lastKey=key;
    document.body.dataset.season=season;$('#fall').hidden=season!==3;snowfall();
  }
  if(style){
    if(!cartoon.length)cartoon=materials(species,season,1);
    mats=cartoon;
    if(rebuild||!data||wasReal)data=buildTree(p,species,season);
    tree=data.mesh(tier,mats,true);
  }else{
    natural=naturalTree(p,species,season,tier,natural);
    tree=natural.group;mats=natural.materials;
  }
  wasReal=!style;
  hemi.intensity=style?1.95:2.32;
  sun.intensity=style?2.2:3.05;
  scene.add(tree);
  $('#seed').value=p.seed;
  for(const [key,,min,max,step,unit] of fields){
    const input=$('#'+key);input.value=p[key];input.style.setProperty('--v',100*(p[key]-min)/(max-min)+'%');
    $('#out-'+key).textContent=p[key].toFixed(step===1?0:step===.1?1:2)+unit;
  }
  $('#title').textContent=library[species].name;
  $('.identity small').textContent=library[species].family+'　·　'+(library[species].evergreen?'常绿':'落叶');
  active('#seasons',season);active('#level',tier);active('#styles',style);
  [...$('#level').children].forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===tier)));
  active('#presets',species);$('#fav').classList.toggle('active',favorites.has(species));
  $('#density').disabled=bare();$('#density').closest('label').hidden=bare();
  display();
}
fields.forEach(([key,label,min,max,step],idx)=>{
  const row=document.createElement('label');row.className='row';
  row.innerHTML='<span>'+label+'</span><input aria-label="'+label+'" type="range" id="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'"><output id="out-'+key+'"></output>';
  const input=row.querySelector('input');
  let changed=false;
  input.oninput=e=>{
    if(!style&&key!=='height'&&e.type==='input'){
      const value=+input.value;
      input.style.setProperty('--v',100*(value-min)/(max-min)+'%');
      $('#out-'+key).textContent=value.toFixed(step===1?0:2)+fields[idx][5];return;
    }
    if(!changed){saveStep();changed=true}
    // 保持同一镜头，拖动树高不触发自动取景。
    p[key]=+e.target.value;anchor={...p};update();
    if(key==='height')document.body.classList.add('heightEdited');
    if(style&&!document.body.classList.contains('heightEdited')&&$('#pov').selectedIndex===0&&['lean','width'].includes(key))fit();
  };
  input.onchange=e=>{if(!style&&key!=='height')input.oninput(e);changed=false};
  input.onblur=()=>{changed=false};
  $(idx<4?'#sliders':'#extra').append(row);
});
function tabs(id,fn){[...$(id).children].forEach((btn,i)=>btn.onclick=()=>{if(!btn.classList.contains('active')){active(id,i);fn(i)}})}
tabs('#display',i=>{mode=i;display()});
tabs('#level',i=>{saveStep();tier=i;update(false)});
tabs('#seasons',i=>{saveStep();season=i;update(style&&library[species].id==='ginkgo')});
tabs('#styles',i=>{saveStep();style=i;update(false);if($('#pov').selectedIndex===0)fit()});
$('#seed').onchange=e=>{saveStep();p.seed=T.MathUtils.clamp(Math.round(+e.target.value||0),0,999999);anchor={...p};update()};
$('#seed').onkeydown=e=>{if(e.key==='Enter')e.target.blur()};
$('#dice').onclick=()=>{
  saveStep();const nonce=crypto.getRandomValues(new Uint32Array(1))[0];
  p=species?{...anchor,seed:nonce%999999+1}:variant(anchor,nonce);update();if(style&&$('#pov').selectedIndex===0)fit();
};
$('#reset').onclick=()=>{saveStep();p={...library[species].base};anchor={...p};update();fit()};
$('#fit').onclick=view.ondblclick=()=>fit();
$('#clean').onclick=()=>document.body.classList.toggle('clean');
window.onkeydown=e=>{
  if(e.key==='Escape')document.body.classList.remove('clean');
  const digit=/^Numpad[123]$/.test(e.code)?e.code.slice(-1):e.key;
  if(!e.defaultPrevented&&!e.repeat&&!e.isComposing&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&
     /^[123]$/.test(digit)&&!e.target.isContentEditable&&!e.target.matches?.('input:not([type=range]),textarea,select')){
    e.preventDefault();$('#level').children[Number(digit)-1].click();return;
  }
  if(e.target.tagName!=='INPUT'&&e.ctrlKey&&['z','y'].includes(e.key.toLowerCase())){
    e.preventDefault();$(e.key.toLowerCase()==='z'&&!e.shiftKey?'#undo':'#redo').click();
  }
};
$('#rotate').onclick=()=>{
  controls.autoRotate=!controls.autoRotate;$('#rotate').classList.toggle('on',controls.autoRotate);
  if(controls.autoRotate)$('#pov').selectedIndex=4;
  renderer.setAnimationLoop(controls.autoRotate?()=>controls.update():null);
};
for(const id of ['grid','shadow'])$('#'+id).onclick=e=>{e.currentTarget.classList.toggle('active');display()};
const small=matchMedia('(max-width:900px)');
function layout(){for(const side of ['Left','Right'])document.body.classList.toggle('no'+side,small.matches)}
layout();small.onchange=layout;
for(const side of ['Left','Right']){
  $('#fold'+side).onclick=()=>document.body.classList.add('no'+side);
  $('#show'+side).onclick=()=>{if(small.matches)layout();document.body.classList.remove('no'+side)};
}
const favorites=new Set();
try{for(const i of JSON.parse(localStorage.getItem('buchiyuTreeStars')||'[]'))favorites.add(i)}catch{}
function filter(){
  let total=0;
  [...$('#presets').children].forEach((b,i)=>{
    const s=library[i],match=(s.name+s.family+(s.evergreen?'常绿':'落叶')).includes($('#search').value.trim());
    b.hidden=!match||($('#favFilter').classList.contains('active')&&!favorites.has(i));
    total+=Number(!b.hidden);
  });
  $('#total').textContent=total;
  $('#empty').hidden=!!total;
}
$('#fav').onclick=()=>{
  if(favorites.has(species))favorites.delete(species);else favorites.add(species);
  $('#fav').classList.toggle('active',favorites.has(species));
  try{localStorage.setItem('buchiyuTreeStars',JSON.stringify([...favorites]))}catch{}
  filter();
};
$('#favFilter').onclick=()=>{$('#favFilter').classList.toggle('active');filter()};
$('#search').oninput=filter;
for(const id of ['list','tiles'])$('#'+id).onclick=()=>{
  $('#presets').classList.toggle('list',id==='list');active('.sub div',id==='list'?1:0);
};
library.forEach((s,i)=>{
  const card=document.createElement('button');
  card.className='card';card.innerHTML='<img alt="">'+s.name;
  card.onclick=()=>{
    saveStep();species=i;season=s.season;anchor={...s.base};p={...anchor};mode=0;active('#display',0);update();fit();
    if(small.matches)layout();
  };
  $('#presets').append(card);
});
const shelf=$('#presets');
function page(direction){
  shelf.scrollBy({left:direction*(shelf.clientWidth-96),behavior:'smooth'});
}
$('#previousTrees').onclick=()=>page(-1);
$('#nextTrees').onclick=()=>page(1);
function scrollState(){
  $('#previousTrees').disabled=shelf.scrollLeft<1;
  $('#nextTrees').disabled=shelf.scrollLeft+shelf.clientWidth>=shelf.scrollWidth-1;
}
shelf.addEventListener('scroll',scrollState);
new ResizeObserver(scrollState).observe(shelf);
new MutationObserver(scrollState).observe(shelf,{subtree:true,attributeFilter:['hidden']});
$('#presets').insertAdjacentHTML('afterend','<p id="empty" hidden>暂无匹配的预设</p>');filter();
// 缩略图用同一套几何与材质在内存里渲染，逐棵释放，不写入磁盘。
function thumbnails(){
  const thumb=new T.WebGLRenderer({alpha:true,antialias:true});thumb.setSize(280,280,false);
  const world=new T.Scene(),eye=new T.PerspectiveCamera(29,1,.05,250);
  const key=sun.clone();key.castShadow=false;world.add(hemi.clone(),key);
  let i=0;
  function next(){
    const s=library[i],set=materials(i,s.season,1),model=buildTree(s.base,i).mesh(0,set,true);
    const box=new T.Box3().setFromObject(model),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
    eye.position.set(.8,.21,.55).normalize().multiplyScalar(Math.max(size.x,size.z,size.y)*2.06).add(center);
    eye.lookAt(center);world.add(model);thumb.render(world,eye);
    $('#presets').children[i].querySelector('img').src=thumb.domElement.toDataURL();
    world.remove(model);dispose(model);clearMaps(set);
    if(++i<library.length)setTimeout(next,40);else{thumb.dispose();thumb.forceContextLoss()}
  }
  next();
}
function download(blob,name){
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function filename(){return library[species].name+'_'+['春','夏','秋','冬'][season]+'_'+(style?'卡通':'写实')+'_'+p.seed+'_LOD'+tier}
$('#save').onclick=()=>download(new Blob([JSON.stringify({version:1,...snapshot()},null,2)],{type:'application/json'}),filename()+'.json');
$('#open').onclick=()=>$('#file').click();
$('#file').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try{
    if(file.size>20000)throw Error();
    const s=JSON.parse(await file.text());
    const valid=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
    if(s.version!==1||!valid(s.species,0,library.length-1)||!valid(s.season,0,3)||!valid(s.style,0,1)||!valid(s.tier,0,2))throw Error();
    for(const obj of [s.p,s.anchor]){
      if(!valid(obj.seed,0,999999))throw Error();
      for(const [key,,min,max,step] of fields)if(!Number.isFinite(obj[key])||obj[key]<min||obj[key]>max||step===1&&!Number.isInteger(obj[key]))throw Error();
    }
    saveStep();apply(s);notice('已打开 '+library[species].name);
  }catch{notice('请打开由不吃鱼工作台保存的参数文件。')}
  finally{e.target.value=''}
};
$('#photo').onclick=()=>{
  grid.visible=floor.visible=false;draw();const path=filename()+'_'+mode+'.png';
  renderer.domElement.toBlob(blob=>{if(blob)download(blob,path)});display();
};
$('#export').onclick=async()=>{
  const button=$('#export'),group=natural?exportNatural(natural,p,tier,season):data.mesh(tier,mats),path=filename()+'.glb';
  group.userData={...group.userData,species:library[species].id,season,style};
  if(bare()&&group.children[1]){const leaf=group.children[1];group.remove(leaf);leaf.geometry.dispose()}
  button.disabled=true;notice('正在打包模型与贴图…',0);
  try{
    const exporter=new GLTFExporter();
    if(!style)exporter.register(writer=>({name:'BuchiyuCredits',afterParse(){writer.json.asset.copyright='TreeGen Studio | MIT | Copyright (c) 2026 SamG-Coder and contributors';writer.json.asset.extras={license:genLicense}}}));
    const buffer=await exporter.parseAsync(group,{binary:true});
    download(new Blob([buffer],{type:'model/gltf-binary'}),path);notice('已生成 '+path);
  }catch(e){console.error(e);notice('导出失败，请检查浏览器下载权限。')}
  finally{
    if(group.userData.style===0)group.children.forEach(m=>{m.material.normalMap.dispose();m.material.dispose()});
    dispose(group);button.disabled=false;
  }
};
update();fit();requestAnimationFrame(thumbnails);

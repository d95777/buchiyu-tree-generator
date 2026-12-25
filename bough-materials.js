import * as T from 'three';
import {groveMaterials} from './grove-materials.js';
import {woodlandAtlas} from './woodland-atlas.js';
import {sculptedMaterials} from './sculpted-materials.js';
import {random} from './textures.js';

// 梅花沿二年生小枝成对开放，六种疏密和折角。贴图底端留出与实枝相交的木质根部。
function blossomAtlas(){
 const el=document.createElement('canvas');el.width=1536;el.height=1024;
 const c=el.getContext('2d'),r=random(100361),tau=Math.PI*2;
 const disk=(x,y,R,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,R,0,tau);c.fill()};
 function stroke(x,y,u,v,w,col){
  c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
 }
 function flower(x,y,R){
   c.save();c.translate(x,y);c.rotate(r(0,tau));c.scale(1,r(.68,1.0));
   const pale=r();
   for(let j=0;j<5;j++){
     c.rotate(1.256637);
     const g=c.createLinearGradient(0,0,0,-R);
     g.addColorStop(0,'#8a0935');g.addColorStop(.42,pale<.6?'#b80e42':'#f04e7a');
     g.addColorStop(.85,pale<.53?'#ed2754':pale<.79?'#ff7990':'#ffcfdb');
     g.addColorStop(1,'#ffd1c6');
     c.fillStyle=g;c.beginPath();c.ellipse(0,-.53*R,.409*R,.51*R,0,0,tau);c.fill();
     stroke(0,0,0,-.68*R,1.1,'#a0264c60');
   }
   disk(0,0,.22*R,'#ae273d');
   for(let i=0;i<11;i++){
     const L=R*r(.18,.47);c.rotate(.571);
     stroke(0,0,0,-L,1.6,'#ffe9bd');disk(0,-L,R*.054,'#ffda59')
   }
   c.restore()
 }
 for(let tile=0;tile<6;tile++){
   c.save();c.translate(tile%3*512,Math.floor(tile/3)*512);
   c.beginPath();c.rect(3,3,506,506);c.clip();
   const flowers=[],hand=tile%2?1:-1;
   function shoot(x,y,dx,dy,steps,w){
     const px=x,py=y;
     for(let k=1;k<=steps;k++){
       const t=k/steps,u=px+dx*t+hand*Math.sin(t*6)*11+r(-6,6),v=py-dy*t;
       stroke(x,y,u,v,w*(1-.73*t),'#593132');stroke(x+1.5,y,u+1,v,w*.29,'#98544b');
       if(k>1||w<8){
         const sign=(k%2?1:-1)*hand;
         const a=u+sign*r(11,30),b=v-r(3,12);
         stroke(u,v,a,b,3.1,'#8e293a');
         if(r()<.21){disk(a,b,10,'#ad0d35');disk(a-2,b-3,6,'#ff6575')}
         else flowers.push([a,b,r(24,37)]);
         if(r()>.31)flowers.push([u-sign*r(9,26),v+r(1,19),r(15,26)]);
       }
       if(w>=8&&[2,4,6].includes(k)){
         const side=hand*(k===4?-1:1);
         shoot(u,v,side*r(97,155),r(116,151),4,5.6);
       }
       x=u;y=v
     }
   }
   shoot(256,505,hand*r(-39,54),r(396,438),9,9);
   if(tile%3!==0)shoot(256,505,-hand*r(85,142),r(233,321),7,5.2);
   flowers.forEach(args=>flower(...args));c.restore()
 }
 const map=new T.CanvasTexture(el);map.flipY=false;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return map;
}

export function boughMaterials(id,season){
 if(id==='coast'){
   const set=sculptedMaterials('cliff',season);
   set[1].color.set('#e4fff0');
   return set;
 }
 if(id==='snow'){
   const set=groveMaterials('spruce',season,woodlandAtlas('spruce',season));
   if(season===3){
     // 向上的枝面接雪。针叶间保留蓝绿色的暗部，近景可分辨积雪和下侧枝条。
     const mat=set[1],compile=mat.onBeforeCompile;
     mat.customProgramCacheKey=()=> 'snow-boughs-winter';
     mat.onBeforeCompile=s=>{
       compile(s);
       s.fragmentShader=s.fragmentShader.replace('smoothstep(.36,.76,axis.y+.09*sin(growthPosition.x*13.+growthPosition.z*5.))',
        'smoothstep(.22,.83,axis.y+.115*sin(growthPosition.x*8.+growthPosition.z*6.)+.075*cos(growthPosition.y*11.))').replace('cap*.94','cap*.93');
     };
   }
   return set;
 }
 const pair=sculptedMaterials('peach',season);
 pair[0].color.set('#94756e');
 if(season===0){
   pair[1].map.dispose();pair[1].map=blossomAtlas();pair[1].alphaTest=.34;pair[1].name='Plum';
 }
 return pair;
}

import * as T from 'three';
import {random} from './textures.js';
import {groveMaterials} from './grove-materials.js';

function atlas(elm,season){
 const el=document.createElement('canvas');el.width=1536;el.height=1024;
 const g=el.getContext('2d'),r=random(elm?8322:6321),tau=Math.PI*2;
 const palette=elm?[[111,167,55],[81,144,51],[219,138,32],[146,101,58]][season]:
   [[79,139,55],[43,119,66],[40,104,46],[41,104,69]][season];
 function col(t,warm=0){
   return 'rgb('+palette.map((v,i)=>Math.round(v*t+[warm,warm*.49,-warm*.3][i])).join(',')+')';
 }
 function line(x,y,u,v,c,w){
   g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';
   g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
 }
 function blade(x,y,a,len,value){
   // 给图集边缘留出余量，避免叶尖被相邻图块裁平。
   const roomX=(Math.min(x,512-x)-12)/(Math.abs(Math.sin(a))+.18);
   const roomY=(y-12)/(Math.max(0,Math.cos(a))+.13);
   len=Math.min(len,Math.max(12,roomX),Math.max(12,roomY));
   g.save();g.translate(x,y);g.rotate(a);
   const w=len*(elm?r(.29,.396):r(.19,.28)),bend=r(-.145,.145)*len;
   const tint=r(-14,26),veins=elm?9:6;
   const mid=t=>bend*t*t;
   const edge=(t,s)=>mid(t)+s*w*Math.sin(Math.PI*(t**(elm?s===1?.72:.96:1.02)))**.76*(1-.14*t);
   const color=g.createLinearGradient(0,0,0,-len);
   color.addColorStop(0,col(value*.58));color.addColorStop(.5,col(value*.94,tint));
   color.addColorStop(.91,col(value*1.16,tint+11));color.addColorStop(1,col(value*1.25,28));
   g.beginPath();g.moveTo(0,0);
   for(const s of [1,-1])for(let k=1;k<=veins*2;k++){
      const t=s>0?k/(2*veins):1-k/(2*veins);
      const notch=k%2&&(elm||t>.48)?w*(elm?.109:.036):0;
      g.lineTo(edge(t,s)-s*notch,-t*len);
   }
   g.closePath();g.fillStyle=color;g.fill();g.clip();
   g.fillStyle=elm?'#ceff9536':'#bafccd33';
   g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(0,-.5*len,bend,-len);g.lineTo(-len,-len);g.lineTo(-len,0);g.fill();
   g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(0,-.5*len,bend,-len);g.lineWidth=1.6;g.strokeStyle='#f1ffac9e';g.stroke();
   for(let k=1;k<veins;k++)for(const side of [1,-1]){
      const t=k/veins,u=Math.max(.02,t-.155);
      line(mid(u),-u*len,edge(t,side),-t*len,'#fcffbf4a',1);
   }
   g.restore();
 }
 // 桂花开在对生叶的叶腋，四裂花瓣围住橘黄花心。
 function bloom(x,y,side){
   const n=Math.floor(r(4,10));
   for(let i=0;i<n;i++){
     const a=r(-1.42,1.42),d=r(7,26),u=x+side*Math.cos(a)*d,v=y-9+Math.sin(a)*d;
     line(x,y,u,v,'#da962b',1.8);
     const radius=r(6.2,11.6);
     g.save();g.translate(u,v);g.rotate(i*2.4);g.scale(1,r(.6,1));
     g.fillStyle=['#ff9d0c','#ffb41e','#ffca36','#ffe18a'][i%4];
     for(let k=0;k<4;k++){
        g.rotate(Math.PI/2);g.beginPath();g.ellipse(0,-radius*.54,radius*.41,radius*.55,0,0,tau);g.fill();
     }
     g.fillStyle='#b94c03';g.beginPath();g.arc(0,0,radius*.26,0,tau);g.fill();g.restore();
   }
 }
 for(let cell=0;cell<6;cell++){
   g.save();g.translate(cell%3*512,Math.floor(cell/3)*512);
   g.beginPath();g.rect(6,6,500,500);g.clip();
   const leaves=[],buds=[],hand=cell%2?1:-1;
   function shoot(x,y,dx,dy,n,main){
     const X=x,Y=y,offset=r(-25,25);
     for(let i=1;i<=n;i++){
        const t=i/n,u=X+dx*t+Math.sin(t*3.14)*offset+r(-6,6),v=Y-dy*t;
        const side=(i%2?1:-1)*hand;
        line(x,y,u,v,elm?'#74572a':'#7f723a',(main?8:4)*(1-.65*t));
        if(main&&i>1&&i<=5)shoot(u,v,side*r(89,140),r(91,157),elm?7:4,false);
        if(!main||i>1){
           for(const sign of elm?[side]:[-1,1]){
             const a=sign*r(.34,1.31)+(main?0:Math.atan2(dx,dy)*.76);
             const l=elm?r(52,86):r(65,101);
             leaves.push([u,v,a,l,(.83+.31*t)*r(.79,1.22)]);
             if(!elm&&season===2&&i>1&&i<n&&r()<(cell%3===1?.33:.61))buds.push([u,v,sign]);
           }
        }
        x=u;y=v;
     }
     leaves.push([x,y,Math.atan2(dx,dy),elm?69:84,1.26]);
   }
   shoot(256,505,hand*r(9,53),r(360,397),elm?10:8,true);
   if(elm||cell%3===0)shoot(256,505,-hand*r(90,138),r(214,284),elm?8:5,false);
   for(const l of leaves)blade(...l);
   for(const b of buds)bloom(...b);
   g.restore();
 }
 const tex=new T.CanvasTexture(el);tex.colorSpace=T.SRGBColorSpace;tex.flipY=false;tex.anisotropy=4;
 return tex;
}
export function broadleafMaterials(id,season){
 const elm=id==='elm';
 const pair=groveMaterials('oak',season,atlas(elm,season));
 pair[0].color.set(elm?'#cbd1c9':'#ccc1b2');
 pair[1].alphaTest=.34;
 return pair;
}

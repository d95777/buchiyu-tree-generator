import * as T from 'three';
import {random} from './textures.js';
import {springMaterials} from './flowers.js';
import {groveMaterials} from './grove-materials.js';

// 复用樱花的透光着色、橡树的枝团受光。每类枝片有六种手绘布局，枝根都在 (256,505)。
function atlas(peach,month){
 const c=document.createElement('canvas');c.width=1536;c.height=1024;
 const g=c.getContext('2d'),r=random(peach?534:719),tau=Math.PI*2;
 g.lineCap='round';
 function line(x,y,u,v,w,col){g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()}
 function oval(x,y,w,h,color){g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.fill()}
 function blade(x,y,a,L,light){
   const tone=peach?(month===2?['#b25516','#ffb738','#ffe484']:['#47712c','#90b747','#dbdf72']):month===0?['#34662d','#83b83c','#d4ed74']:['#205c37','#558b31','#98ce52'];
   const w=L*(peach?.169:r(.26,.33));
   g.save();g.translate(x,y);g.rotate(a);
   const grad=g.createLinearGradient(-w,0,w*.9,-L);
   const mult=light*r(.84,1.12);
   for(let i=0;i<3;i++)grad.addColorStop(i*.5,'#'+new T.Color(tone[i]).multiplyScalar(mult).getHexString());
   g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-w*1.48,-L*.18,-w*.86,-L*.7,2,-L);
   g.bezierCurveTo(w*.72,-L*.72,w*1.53,-L*.26,0,0);g.fillStyle=grad;g.fill();
   line(0,0,1,-L*.86,1.6,'#fbffb976');
   for(let j=1;j<=3;j++)for(let d of [-1,1])line(0,-L*j*.164,d*w*.66,-L*(j*.164+.15),1,'#ebf1994d');
   g.restore();
 }
 function bloom(x,y,R){
   g.save();g.translate(x,y);g.rotate(r(0,tau));g.scale(1,r(.72,1));
   const pink=r();
   for(let i=0;i<5;i++){
     g.rotate(tau/5);const grad=g.createLinearGradient(0,0,0,-R);
     grad.addColorStop(0,'#b22354');grad.addColorStop(.43,pink<.35?'#ff83a1':'#ffb1bd');
     grad.addColorStop(.87,pink<.25?'#ffb0be':'#ffdbd9');grad.addColorStop(1,'#fff1df');
     g.fillStyle=grad;g.beginPath();g.moveTo(0,1);
     g.bezierCurveTo(-.36*R,-.19*R,-.6*R,-.96*R,0,-R);
     g.bezierCurveTo(.57*R,-.99*R,.39*R,-.27*R,0,1);g.fill();
     for(const sign of [-1,1])line(0,0,R*sign*.14,-R*.57,1,'#a333543d');
   }
   oval(0,0,R*.19,R*.18,'#bf3153');
   for(let i=0;i<9;i++){g.rotate(.698);const h=r(.18,.39)*R;line(0,0,0,-h,.9,'#ffe3a5');oval(0,-h,1.5,1.5,'#ffdf72')}
   g.restore();
 }
 for(let tile=0;tile<6;tile++){
   g.save();g.translate(tile%3*512,Math.floor(tile/3)*512);g.beginPath();g.rect(5,5,502,502);g.clip();
   const spring=peach&&month===0,parts=[],spread=r(.82,1.09);
   for(let k=-2;k<=2;k++){
     const dx=k*spread*74+r(-30,30),len=r(330,433)-Math.abs(k)*r(35,71);
     let x=256,y=505;
     const steps=peach?8:11;
     for(let j=1;j<=steps;j++){
       const t=j/steps,xx=256+dx*t**1.25+16*Math.sin(t*4+k)*t,yy=505-len*t;
       line(x,y,xx,yy,5.7-3.7*t,spring?'#98534b':'#64762b');
       x=xx;y=yy;if(j<2)continue;
       for(let side of [-1,1]){
         let a=Math.atan2(dx,len)+side*r(.45,1.35);
         const s=r(15,peach?53:71),u=x+s*Math.sin(a),v=y-s*Math.cos(a);
         line(x,y,u,v,2.3,spring?'#a8534d':'#678135');
         if(spring){
           if(r()>.86)parts.push(()=>blade(u,v,a,r(36,74),1));
           else if(r()>.76)parts.push(()=>oval(u,v,8,11,'#ef4b73'));
           else parts.push(()=>bloom(u,v,r(20,34)*(tile===2?1.25:1)));
         }else{
           parts.push(()=>blade(u,v,a,r(50,91),.74+t*.42));
           if(!peach)parts.push(()=>blade(u,v,a-side*r(.63,1.29),r(41,76),.75+t*.38));
         }
       }
     }
   }
   for(let paint of parts)paint();g.restore();
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.flipY=false;tex.anisotropy=4;
 return tex;
}
export function sculptedMaterials(id,month){
 if(id==='cliff')return weathered(groveMaterials('pine',month));
 if(id==='banyan')return groveMaterials('oak',month,atlas(false,month));
 const pair=springMaterials(false,month);
 pair[1].map.dispose();pair[1].map=atlas(true,month);pair[1].color.set(0xffffff);pair[1].name='Peach';
 return pair;
}

// 松皮的鳞片沿树轴拉长，树节的阴面更深。
function weathered(set){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=1024;
 const g=canvas.getContext('2d'),rand=random(217);
 g.fillStyle='#755340';g.fillRect(0,0,512,1024);
 const palette=['#805b42','#825f4a','#90664b','#81583f','#77533b','#6c4f3e','#8b674e'];
 for(let j=0;j<740;j++){
   const x=rand(0,512),y=rand(0,1024),w=rand(4,21),h=rand(16,108),lean=rand(-7,7);
   const col=palette[Math.floor(rand(0,palette.length))];
   for(const xx of [x-512,x,x+512])for(const yy of [y-1024,y,y+1024]){
     if(xx< -40||xx>552||yy< -122||yy>1146)continue;
     g.save();g.translate(xx,yy);
     g.beginPath();g.moveTo(0,-h*.52);g.lineTo(w*.61,-h*.18);g.lineTo(lean+w*.37,h*.25);
     g.lineTo(lean,h*.47);g.lineTo(-w*.47,h*.31);g.lineTo(-w*.68,-h*.22);g.closePath();
     g.fillStyle=col;g.fill();
     g.strokeStyle='#40261f85';g.lineWidth=1.9;g.stroke();
     g.beginPath();g.moveTo(-w*.41,h*.26);g.lineTo(-w*.54,-h*.19);g.lineTo(0,-h*.43);
     g.strokeStyle='#e4bb885e';g.lineWidth=1.6;g.stroke();
     g.restore();
   }
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
 set[0].map.dispose();set[0].map=map;
 return set;
}

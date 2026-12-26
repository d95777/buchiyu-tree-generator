import * as T from 'three';
import {random} from './textures.js';
import {groveMaterials} from './grove-materials.js';

// 六种单叶。叶柄下端与枝片锚点一致，叶脉从掌心向五至七个裂片放射。
function lobes(season){
 const canvas=document.createElement('canvas');canvas.width=1152;canvas.height=768;
 const c=canvas.getContext('2d'),f=random(7713);
 // 春季嫩红、夏季深红，秋季从暗红过渡到橙金。冬季仅显示枝干。
 const colors=season===0?[
  ['#7c2438','#b8354d','#eb655f'],['#862034','#c83e50','#f77568'],
  ['#99283d','#d74655','#fe8272'],['#a82a36','#e94e48','#ff9777'],
  ['#b73646','#f25951','#ffac7a'],['#bc3e49','#f06d5e','#ffba89']
 ]:season===1?[
  ['#511228','#80172f','#bf3049'],['#611329','#991b39','#cf3849'],
  ['#68182d','#a01e3a','#da4049'],['#711e37','#ae2a40','#e95449'],
  ['#79233c','#c03542','#f36c55'],['#802235','#d4473e','#fa805b']
 ]:[
 ['#610729','#ad0d2e','#ec2943'],['#780b2e','#c91335','#fc4842'],
 ['#801127','#dd1820','#ff5637'],['#910b24','#ea2714','#ff7728'],
 ['#a31b0e','#fd4618','#ff9228'],['#c72510','#fe611c','#ffb935']
 ];
 for(let i=0;i<6;i++){
   c.save();c.translate(384*(i%3),384*Math.floor(i/3));c.scale(.75,.75);
   c.beginPath();c.rect(5,4,502,504);c.clip();
   c.lineCap='round';c.lineJoin='round';
   function stroke(x,y,u,v,w,b){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=w;c.strokeStyle=b;c.stroke()}
   const base=296+f(-14,15),R=base-48;
   stroke(256,505,256,base,7,'#922829');stroke(257,505,257,base,2,'#f97630');
   c.translate(256,base);c.rotate(f(-.095,.095));c.scale(.982,1);
   const point=(a,l)=>[Math.sin(a)*l,-Math.cos(a)*l];
   const tips=[],N=i%3===2?5:7,step=4.27/(N-1);
   c.beginPath();c.moveTo(0,0);
   for(let j=0;j<N;j++){
     const a=(j-(N-1)/2)*step;
     const l=R*(.643+.357*Math.cos(a*.944))*f(.955,1.043);
     for(const [w,s] of [[-.5,.31],[-.384,.53],[-.276,.501],[-.29,.69],[-.208,.634],[-.18,.8],[-.13,.76],[0,1],[.155,.72],[.19,.78],[.215,.63],[.296,.675],[.261,.51],[.37,.55],[.5,.31]])
       c.lineTo(...point(a+step*w,l*s));
     tips.push([a,l]);
   }
   c.closePath();
   const [low,mid,high]=colors[i],fill=c.createLinearGradient(48,65,-32,-R);
   fill.addColorStop(0,low);fill.addColorStop(.56,mid);fill.addColorStop(1,high);
   c.fillStyle=fill;c.fill();c.clip();
   for(const [a,l] of tips){
     c.fillStyle='#ffbd641e';c.beginPath();c.moveTo(0,0);c.lineTo(...point(a,l));c.lineTo(...point(a+step*.36,l*.57));c.fill();
     stroke(0,0,...point(a,l*.87),2.7,'#ffd98d84');
     for(const sign of [-1,1])for(let k=0;k<3;k++)
       stroke(...point(a,l*(.21+.15*k)),...point(a+sign*step*(.33-.077*k),l*(.49+.135*k)),1.64,'#ffbd6966');
   }
   c.restore();
 }
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.flipY=false;tex.anisotropy=4;return tex;
}
export function mapleMaterials(season){
 const m=groveMaterials('maple',season,lobes(season));
 m[0].color.set('#c4b5b7');m[1].alphaTest=.31;
 return m;
}

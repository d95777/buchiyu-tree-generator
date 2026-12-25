import * as T from 'three';
import {random} from './textures.js';

// 每种树用六块不同的枝梢图案，叶柄和主轴在每一块的底部中心会合。
const palettes={
  maple:[
    ['#a82a36','#e94e48','#ff9777'],['#711e37','#ae2a40','#e95449'],
    ['#86132a','#df301c','#ff9435'],['#885a43','#997461','#e8e0dc']],
  spruce:[
    ['#1c624f','#4a9265','#a7d772'],['#155346','#358362','#80be7c'],
    ['#214e3c','#477947','#94a75a'],['#1c4749','#34675d','#6f9e8e']],
  ginkgo:[
    ['#508234','#8ebb42','#d1e977'],['#427432','#78a538','#b6d058'],
    ['#a95713','#e9a221','#ffdf62'],['#956731','#dfad49','#ffeeaf']]
};
function stem(c,x,y,u,v,width,tint){
  c.lineWidth=width;c.strokeStyle=tint;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
}
function maple(c,r){
  const lobes=r()>.28?7:5,delta=3.64/(lobes-1),veins=[];
  c.beginPath();c.moveTo(0,0);
  for(let j=0;j<lobes;j++){
    const a=-1.82+j*delta,l=(.63+.37*Math.cos(a*.94))*r(.95,1.1);
    const point=(angle,k)=>[Math.sin(angle)*k,-Math.cos(angle)*k];
    for(const [d,h] of [[-.5,.28],[-.31,.55],[-.19,.51],[-.23,.74],[-.13,.68],[0,1],[.13,.68],[.23,.74],[.19,.51],[.31,.55],[.5,.28]])
      c.lineTo(...point(a+d*delta,l*h));
    veins.push(point(a,.81*l));
  }
  c.closePath();c.fill();
  for(const [x,y] of veins)stem(c,0,0,x,y,.015,'#ffcf8470');
}
function fan(c,r){
  // 扇缘由两瓣组成，每条细脉从叶柄向外分叉。
  const angle=r(.92,1.19),notch=r(.12,.31),phase=r(0,6.28);
  c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-.20,-.32,-Math.sin(angle)*.97,-Math.cos(angle));
  for(let n=0;n<=52;n++){
    const a=(n/26-1)*angle,dist=.97+.023*Math.sin(29*a+phase)-notch*Math.exp(-Math.abs(a)*26);
    c.lineTo(Math.sin(a)*dist,-Math.cos(a)*dist);
  }
  c.quadraticCurveTo(.2,-.32,0,0);c.fill();
  for(let j=-4;j<=4;j++){
    const a=j*angle*.20,x=Math.sin(a)*.4,y=-Math.cos(a)*.4;
    stem(c,0,0,x,y,.015,'#fff6af88');
    for(const b of [a-.048,a+.048])stem(c,x,y,Math.sin(b)*.89,-Math.cos(b)*.89,.010,'#fff6af73');
  }
}
function broad(c,r,colors,tile,ginkgo){
  const mid=y=>256+(tile%2?1:-1)*(502-y)*.077;
  for(let j=0;j<7;j++){
    const y=505-j*56;
    stem(c,mid(y),y,mid(y-56),y-56,5.5-.53*j,'#815329');
  }
  const leaves=[];
  // 外缘短枝减少簇数，留出可辨识的单片扇叶。
  const outer=ginkgo&&tile>=3;
  for(let j=0;j<(outer?3:6);j++){
    const y=outer?397-j*102:430-j*54;
    for(const sign of [-1,1]){
      const dx=sign*r(74,151)*(1-j*.085),dy=r(30,65);
      const x=mid(y)+dx;
      stem(c,mid(y),y,x,y-dy,3.2,'#865a2c');
      const count=outer?3:ginkgo?3+Math.floor(r(0,2)):3;
      for(let k=0;k<count;k++){
        const t=ginkgo?1:.36+.32*k;
        const a=sign*.73+(k/(count-1)-.5)*(ginkgo?2.43:2)+r(-.2,.2);
        const u=mid(y)+t*dx,v=y-t*dy,l=r(26,46);
        // 叶片旋转后仍留出采样边距，避免扇缘切平或串到邻格。
        const size=outer?r(62,85):r(.65,1.16)*(ginkgo?57:70);
        const edge=size*1.12+9;
        const X=T.MathUtils.clamp(u+Math.sin(a)*l,edge,512-edge);
        const Y=T.MathUtils.clamp(v-Math.cos(a)*l,edge,512-edge);
        stem(c,u,v,X,Y,ginkgo?2.5:2,ginkgo?'#adaa48':'#963f2d');
        leaves.push([X,Y,a,size]);
      }
    }
  }
  leaves.push([mid(101),96,.09,outer?78:65]);
  for(const [x,y,a,s] of leaves){
    c.save();c.translate(x,y);c.rotate(a);c.scale(s,s*r(.87,1.1));
    const wash=c.createLinearGradient(-.1,.09,.3,-1);
    const k=r()+.27*(.55-y/512)+.12*Math.sin(4*tile);
    wash.addColorStop(0,colors[k>.8?1:0]);wash.addColorStop(.56,colors[k<(ginkgo?.1:.17)?0:1]);wash.addColorStop(1,colors[k>.34?2:1]);
    c.fillStyle=wash;
    if(ginkgo)fan(c,r);else maple(c,r);
    c.restore();
  }
}
function spruce(c,r,colors,tile){
  const mid=y=>256+(tile%2?1:-1)*(505-y)*.055;
  stem(c,256,505,mid(77),77,7,'#765538');
  function needles(x,y,u,v,scale){
    const a=Math.atan2(v-y,u-x);
    stem(c,x,y,u,v,4,colors[0]);
    for(let j=0;j<54;j++){
      const t=j/54,sign=j%2?1:-1;
      const d=a+sign*r(.55,1.25)*(1-t*.57),len=scale*r(26,55)*(1-.33*t);
      const x0=x+(u-x)*t,y0=y+(v-y)*t;
      const color=t>.78&&r()>.36?colors[2]:r()<.34?colors[0]:colors[1];
      stem(c,x0,y0,x0+Math.cos(d)*len,y0+Math.sin(d)*len,r(3.1,7.6)*scale,color);
    }
  }
  for(let j=0;j<10;j++){
    const y=453-j*37;
    for(const sign of [-1,1]){
      const a=r(.65,1.21),len=r(128,219)*(1-j*.058);
      needles(mid(y),y,mid(y)+sign*len*Math.sin(a),y-len*Math.cos(a),r(.78,1.09));
    }
  }
  needles(mid(392),392,mid(72),72,1.2);
}
export function woodlandAtlas(id,season){
  const c=document.createElement('canvas');c.width=1536;c.height=1024;
  const ctx=c.getContext('2d'),r=random(5041);
  ctx.lineCap='round';
  for(let tile=0;tile<6;tile++){
    ctx.save();ctx.translate(tile%3*512,Math.floor(tile/3)*512);
    ctx.beginPath();ctx.rect(4,4,504,504);ctx.clip();
    if(id==='spruce')spruce(ctx,r,palettes[id][season],tile);
    else broad(ctx,r,palettes[id][season],tile,id==='ginkgo');
    ctx.restore();
  }
  const map=new T.CanvasTexture(c);map.flipY=false;map.anisotropy=4;map.colorSpace=T.SRGBColorSpace;
  return map;
}

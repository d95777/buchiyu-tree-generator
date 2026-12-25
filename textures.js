import * as T from 'three';
export function random(seed){
  let n=seed|0;
  return (min=0,max=1)=>{
    n=(n+0x6d2b79f5)|0;
    let a=Math.imul(n^(n>>>15),1|n);
    a^=a+Math.imul(a^(a>>>7),61|a);
    return min+(max-min)*((a^(a>>>14))>>>0)/4294967296;
  };
}
function paint(w,h,draw) {
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  draw(c.getContext('2d'),random(3271));
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;
  map.flipY=false;
  return map;
}
// 灰褐色树皮底图。树干的深棕色由网格顶点着色提供。
export function bark(real=false,birch=false){
  const map=paint(384,384,(c,r)=>{
    c.fillStyle=birch?"#eae6d7":"#807468";c.fillRect(0,0,384,384);
    for(let i=0;i<(real?315:130);i++){
      let x=r(0,384),y=r(0,384);
      c.strokeStyle='rgba(52,43,36,'+r(.06,.23)+')';
      c.lineWidth=r(.7,2.4);
      for(let j=0;j<15;j++){
        const dx=r(-4,4),dy=r(2,6);
        x=(x+384)%384;y%=384;
        c.beginPath();c.moveTo(x,y);c.lineTo(x+dx,y+dy);c.stroke();
        x+=dx;y+=dy;
      }
    }
    for(let i=0;i<19000;i++){
      c.fillStyle=r()<.67?'#342f252a':'#e1d0b91c';
      c.fillRect(r(0,384),r(0,384),r(1,7),r(.7,2.7));
    }
  });
  const ctx=map.image.getContext('2d'),rand=random(142);
  if(birch)for(let j=0;j<185;j++){
    ctx.fillStyle=rand()<.45?'#251e19ad':'#4d443b73';
    ctx.fillRect(rand(0,384),rand(0,384),rand(3,43),rand(.4,5));
  }
  if(real)for(let j=0;j<28000;j++){
    ctx.fillStyle=rand()<.51?'#f8dfb829':'#160c083d';
    ctx.fillRect(rand(0,384),rand(0,384),1,rand(1,birch?3:10));
  }
  map.wrapS=map.wrapT=T.RepeatWrapping;
  return map;
}
// 两束相反弯向的长针。每束的枝根贴在局部坐标 (256,500)。
export function needles(real=false){
  return paint(1024,512,(c,r)=>{
    for(let type=0;type<2;type++){
      const axis=y=>type*512+256+(type?1:-1)*(500-y)*.069;
      c.lineCap='round';
      function line(x,y,ex,ey,w,color){
        c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(ex,ey);c.stroke();
      }
      for(let i=0;i<36;i++){
        const y=500-i*8.1,w=17-i*.34,x=axis(y);
        const g=c.createLinearGradient(x-w/2,y,x+w/2,y);
        g.addColorStop(0,'#7b482b');g.addColorStop(.38,'#db9f69');g.addColorStop(1,'#855032');
        line(x,y,axis(y-7),y-7,w,g);
      }
      for(let i=0;i<13;i++){
        const y=411-i*16.25,x=axis(y);
        for(let j=0;j<(real?24:10);j++){
          const a=(j/(real?23:9)-.5)*(2.03-.038*i)+r(-.115,.115);
          const d=r(141,209)*(1+.025*(12-i)/12);
          const ex=x+d*Math.sin(a),ey=Math.max(18,y-d*Math.cos(a));
          const g=c.createLinearGradient(x,y,ex,ey);
          const b=r(-.35,.32),t=r(0,1);
          g.addColorStop(0,'#19463b');
          g.addColorStop(.45,'rgb('+(53+64*b)+','+(110+87*b)+',64)');
          g.addColorStop(1,'rgb('+(68+66*t+30*b)+','+(125+60*t+42*b)+','+(70+50*b)+')');
          line(x,y-3,ex,ey,real?r(1.3,3.1):r(4.4,8.9),g);
        }
      }
    }
  });
}

export function foliage(id,season,real){
  if(id==='pine'||id==='spruce'){
    const map=needles(real);
    if(season===1&&!real&&id==='pine')return map;
    const ctx=map.image.getContext('2d');
    ctx.globalCompositeOperation='source-atop';
    ctx.fillStyle=['#c9ff4948','#4e939641','#c98d283c','#42698355'][season];
    ctx.fillRect(0,0,1024,512);
    if(real){ctx.fillStyle='#14343235';ctx.fillRect(0,0,1024,512)}
    return map;
  }
  const blossom=id==='cherry'&&season===0;
  const palette=blossom?['#a64563','#f68cac','#ffdae5']:
    id==='maple'?[['#953127','#d55238','#fa865a'],['#5c1a22','#a53334','#dc6040'],['#701021','#d22421','#ff7431']][season%3]:
    season===2?(id==='ginkgo'?['#ac6514','#ffc321','#fff064']:['#903d13','#dc8020','#ffca41']):
    season===0?['#396a2e','#7fb740','#cee96e']:['#164b2d','#408145','#92ba50'];
  return paint(1024,512,(c,r)=>{
    for(let tile=0;tile<2;tile++){
      c.save();c.translate(256+tile*512,506);c.lineCap='round';
      function twig(x,y,u,v,w){
        c.beginPath();c.strokeStyle='#705337';c.lineWidth=w;c.moveTo(x,y);c.lineTo(u,v);c.stroke();
      }
      twig(0,0,0,-420,6);
      for(let j=0;j<22;j++){
        const t=j/22,sign=j%2?1:-1;
        const x=sign*r(115,202)*(1-t*.52),y=-38-345*t;
        twig(0,y,x,y-78,3);
        for(let k=1;k<=8;k++){
          const f=k/8,a=f*x+r(-18,18),b=y-78*f+r(-20,13);
          c.save();c.translate(a,b);c.rotate(sign*r(.05,1.42));
          const s=r(.6,1.21)*(real?.79:1);c.scale(s,s);
          c.fillStyle=palette[r()<.17?0:r()<.54?1:2];
          if(blossom){
            for(let n=0;n<5;n++){
              c.rotate(1.257);c.beginPath();c.ellipse(0,-13,11,15,0,0,6.284);c.fill();
            }
            c.fillStyle='#d35e62';c.beginPath();c.arc(0,0,5,0,6.284);c.fill();
          }else{
            c.beginPath();c.moveTo(0,0);
            if(id==='maple'){
              for(let n=0;n<=10;n++){
                const ang=-1.56+n*.312,span=n%2?15:42;
                c.lineTo(Math.sin(ang)*span,-18-Math.cos(ang)*span);
              }
            }else if(id==='ginkgo')c.arc(0,0,46,-2.45,-.69);
            else{
              const w=id==='willow'?10:id==='birch'?21:28;
              c.bezierCurveTo(-w,-12,-w,-35,0,-58);c.bezierCurveTo(w,-38,w,-12,0,0);
            }
            c.closePath();c.fill();
            if(real){c.strokeStyle='#e7eaa981';c.lineWidth=1.3;c.beginPath();c.moveTo(0,0);c.lineTo(0,-42);c.stroke()}
          }
          c.restore();
        }
      }
      c.restore();
    }
  });
}

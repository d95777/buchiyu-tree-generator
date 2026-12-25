import * as T from 'three';
import {random} from './textures.js';
function canvas(w,h,paint){
  const t=document.createElement('canvas');t.width=w;t.height=h;
  paint(t.getContext('2d'));
  const map=new T.CanvasTexture(t);map.flipY=false;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}
function stalk(ctx,x,y,u,v,w,c){
  ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
}
function petals(c,r,x,y,R){
  c.save();c.translate(x,y);c.rotate(r(0,6.283));
  for(let k=0;k<5;k++){
    c.rotate(1.256637);c.save();c.scale(R*r(.85,1.05),R*r(.89,1.1));
    const wash=c.createLinearGradient(0,0,0,-1);
    wash.addColorStop(0,'#c95574');wash.addColorStop(.38,'#faabc2');wash.addColorStop(1,r()<.6?'#fffaf2':'#ffe8ee');
    c.fillStyle=wash;c.beginPath();c.moveTo(0,0);
    c.bezierCurveTo(-.48,-.2,-.65,-.91,-.12,-1);
    c.lineTo(.015,-.86);c.lineTo(.155,-1);
    c.bezierCurveTo(.61,-.93,.55,-.32,0,0);c.fill();c.restore();
  }
  for(let j=0;j<7;j++){
    const a=j*.8976;c.fillStyle='#ffd78f';c.beginPath();
    c.arc(R*.21*Math.cos(a),R*.21*Math.sin(a),R*.055,0,6.29);c.fill();
  }
  c.restore();
}
function leaf(c,x,y,a,size,thin,r){
  c.save();c.translate(x,y);c.rotate(a);c.scale(size*(thin?.305:.35),size);
  const g=c.createLinearGradient(-1,0,1,0);
  g.addColorStop(0,'#d3e277');g.addColorStop(.47,'#acc469');g.addColorStop(.54,'#7eae53');g.addColorStop(1,'#65963d');
  c.fillStyle=g;c.beginPath();c.moveTo(0,0);
  c.bezierCurveTo(-1.1,.31,-.77,.69,.37,1);
  c.bezierCurveTo(.24,.73,1.39,.42,0,0);c.fill();c.restore();
}
function atlas(willow,season){
  const r=random(willow?681:285);
  return canvas(1536,1024,c=>{
    for(let tile=0;tile<6;tile++){
      c.save();c.translate(tile%3*512,Math.floor(tile/3)*512);c.beginPath();c.rect(4,4,504,504);c.clip();
      if(willow){
        // 最上段是一条连续的木质枝轴，分出下垂的小枝后才逐渐长叶。
        const strands=[4,5,4,3,2,1][tile],split=83+tile*6;
        stalk(c,256,4,256,split+3,12,'#835d3a');
        // 顶部只有零星嫩叶。各图块错开第一片叶的位置，不在弧顶排成齐整一圈。
        for(let k=0;k<4;k++){
          const t=split*(.3+.205*k+.035*(tile%3));
          if((k+tile)%3!==1&&tile!==5)leaf(c,256,t,(k%2?1:-1)*(1+.15*k),14+5*k,true,r);
        }
        for(let j=0;j<strands;j++){
          const spread=(j-(strands-1)*.5)*r(68,85),phase=r(0,6.28),length=r(.74,.98);
          let x=256,y=split;
          const first=1+Math.floor(r(0,4));
          for(let k=1;k<=28;k++){
            const t=k/28,xx=256+spread*(1-Math.exp(-t*5.4))+10*Math.sin(t*8+phase)*t;
            const yy=split+(466-split)*t*length;
            stalk(c,x,y,xx,yy,6.2-3.8*t,t<.22?'#887539':'#709042');
            const size=.47+.58*Math.sin(Math.PI*t);
            if(k>=first||k===1&&j%2===0){
              const a=(k%2?1:-1)*r(.58,1.15)+.22*Math.cos(5*t+phase);
              leaf(c,xx,yy,a,r(25,51)*size,true,r);
              if(t>.23&&r()<.59)leaf(c,xx,yy,-a*.76,r(23,42)*size,true,r);
            }
            x=xx;y=yy;
          }
        }
      }else{
        const bloom=season===0;
        const nodes=[];
        for(let j=0;j<7;j++){
          const a=(j-3)*.38+r(-.18,.18),l=r(250,430);
          const start=[256,505],pivot=[256+Math.sin(a)*l*.22,435-Math.cos(a)*l*.34],end=[256+Math.sin(a)*l*.5,482-Math.cos(a)*l*.98];
          stalk(c,...start,...pivot,3.2,bloom?'#b7737b':'#705333');stalk(c,...pivot,...end,2.4,bloom?'#ad7072':'#7c6035');
          if(bloom)for(let q=0;q<4;q++){
            const t=.21+q*.2;nodes.push([256+(pivot[0]-256)*t,505+(pivot[1]-505)*t,t]);
          }
          for(let k=0;k<12;k++){
            const t=r(.12,1);
            const x=pivot[0]+(end[0]-pivot[0])*t,y=pivot[1]+(end[1]-pivot[1])*t;
            const xx=x+r(-43,43),yy=y+r(-40,10);
            stalk(c,x,y,xx,yy,1.9,'#a25766');
            nodes.push([xx,yy,t]);
          }
        }
        for(const [x,y,t] of nodes){
          if(bloom){
            const size=(tile<3?1.15:.9)*r(11,21);
            petals(c,r,x,y,size);
            if(r()>.17)petals(c,r,x+r(-22,22),y-r(9,28),size*.86);
            if(r()>.87){c.fillStyle='#df6793';c.beginPath();c.arc(x+12,y+8,6,0,6.3);c.fill()}
          }else leaf(c,x,y,Math.PI+r(-1.4,1.4),r(47,73),false,r);
        }
      }
      c.restore();
    }
  });
}
function trunkSkin(willow){
  const r=random(310);
  const map=canvas(512,512,c=>{
    c.fillStyle=willow?'#826044':'#684139';c.fillRect(0,0,512,512);
    for(let j=0;j<4500;j++){
      const x=r(0,512),y=r(0,512),w=r(.6,5.1),len=r(4,65);
      const col=r()>.48?'#381f2833':'#f4c18a30',dir=willow||r()>.18;
      for(const a of [x,x-512])for(const b of [y,y-512]){
        stalk(c,a,b,a+(dir?Math.cos(x*.24)*6:len*.57),b+(dir?len:2),w,col);
      }
    }
  });map.wrapS=map.wrapT=T.RepeatWrapping;return map;
}
export function springMaterials(willow,season){
  const wood=new T.MeshStandardMaterial({name:'Bark',map:trunkSkin(willow),roughness:.95,vertexColors:true});
  const green=willow?['#dcffcd','#abc987','#ffc148','#afb5bf']:['#fff7fd','#a3ce84','#ff9a3e','#b7cbd9'];
  const leaves=new T.MeshStandardMaterial({name:willow?'Willow':'Sakura',color:green[season],map:atlas(willow,season),vertexColors:true,roughness:.86,alphaTest:willow?.277:.41,side:T.DoubleSide});
  for(const mat of [wood,leaves]){
    const leaf=mat===leaves;
    mat.customProgramCacheKey=()=>['spring',willow,season,leaf].join('-');
    mat.shadowSide=T.DoubleSide;
    mat.onBeforeCompile=s=>{
      s.fragmentShader=s.fragmentShader.replace('#include <shadowmap_pars_fragment>','#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>')
      .replace('#include <opaque_fragment>',`
        vec3 axis=normalize(vNormal);
        float sun=dot(axis,directionalLights[0].direction);
        float upDot=(vec4(axis,0.)*viewMatrix).y;
        float rim=smoothstep(-.7,.9,sun);
        float sky=smoothstep(-.55,.85,upDot);
        float obscured=getShadowMask();
        ${leaf?`
          vec3 ambient=mix(vec3(.32,.43,.36),vec3(.84,.97,.73),sky);
          vec3 direct=vec3(.56,.47,.32)*(.28+.72*obscured)*rim;
          outgoingLight=diffuseColor.rgb*(ambient+direct);
          ${!willow&&season===0?`
            float soft=smoothstep(.13,.95,sky*.52+rim*.22+.26*obscured);
            vec3 cool=mix(vec3(.62,.36,.55),vec3(1.06,1.14,1.05),soft);
            outgoingLight=diffuseColor.rgb*(cool+vec3(.18,.155,.13)*rim*(.24+.76*obscured));
          `:''}
        `:`
          outgoingLight=diffuseColor.rgb*(vec3(.44,.4,.47)+vec3(1.03,.94,.82)*rim*(.23+.77*obscured));
          ${season===3?'outgoingLight=mix(outgoingLight,vec3(.74,.85,.95),smoothstep(.3,.78,upDot));':''}
        `}
        #include <opaque_fragment>
      `);
    };
  }
  return [wood,leaves];
}

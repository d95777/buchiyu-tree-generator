import * as T from 'three';
import {random} from './textures.js';

// 叶形、笔触和色板均在浏览器内绘制。左半幅与右半幅代表两组独立枝叶。
const colours={
  pine:['#73a252','#56834b','#738141','#315753'],
  willow:['#9dc243','#739847','#d6ad39','#688084'],
  oak:['#96b943','#5daf22','#cc7826','#778276'],
  birch:['#a4c44e','#7da441','#f3a324','#89918e']
};
const shift=(c,k)=>'rgb('+c.map(v=>Math.min(255,Math.round(v*k))).join(',')+')';
function canvasMap(w,h,paint){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  paint(canvas.getContext('2d'));
  const map=new T.CanvasTexture(canvas);
  map.flipY=false;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}
function leaves(id,time){
  const r=random(13081),hex=colours[id][time],col=[1,3,5].map(j=>parseInt(hex.slice(j,j+2),16));
  return canvasMap(1024,512,c=>{
    function stroke(x,y,u,v,w,style){
      c.strokeStyle=style;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
    }
    function blade(x,y,angle,len,width,b){
      c.save();c.translate(x,y);c.rotate(angle);
      const g=c.createLinearGradient(0,0,0,len);
      g.addColorStop(0,shift(col,.84*b));g.addColorStop(.68,shift(col,b));g.addColorStop(1,shift(col,b*1.12));
      c.fillStyle=g;c.beginPath();c.moveTo(0,0);
      if(id==='oak'){
        for(const sign of [1,-1])for(let i=0;i<=14;i++){
          const t=sign===1?i/14:1-i/14;
          c.lineTo(sign*width*Math.sin(t*Math.PI)**.64*(.84+.14*Math.cos(7*Math.PI*t)),len*t);
        }
      }else{
        c.bezierCurveTo(-width,.27*len,-width*.95,.7*len,0,len);
        c.bezierCurveTo(width*.96,.62*len,width*.79,.29*len,0,0);
      }
      c.fill();c.restore();
    }
    for(let tile=0;tile<2;tile++){
      c.save();c.translate(tile*512,0);c.beginPath();c.rect(3,3,506,506);c.clip();
      if(id==='willow'){
        // 柳叶顺垂枝逐节生长，梢部自然散开。
        for(let j=0;j<(tile?5:4);j++){
          const start=tile?54+j*101:77+j*116,phase=r(0,6);
          let x=256,y=4;
          const steps=23-Math.floor(r(0,3));
          for(let i=0;i<steps;i++){
            const f=(i+1)/steps,xx=256+(start-256)*Math.sin(f*1.54)+18*Math.sin(f*4+phase)*f,yy=5+f*(steps*18);
            stroke(x,y,xx,yy,4.6-f*3,shift(col,.72));x=xx;y=yy;
            for(const sign of [-1,1])blade(x,y,sign*r(.36,1.03)+.18*Math.sin(phase+f*7),r(42,76),r(7,14),r(.83,1.14)-f*.13);
          }
        }
      }else if(id==='pine'){
        for(let j=0;j<7;j++){
          const a=(j-3)*.32+r(-.12,.12),length=r(230,353),x=256+Math.sin(a)*length*.66,y=471-Math.cos(a)*length;
          stroke(256,480,x,y,6,shift(col,.51));
          for(let i=0;i<20;i++){
            const t=r(.16,.98),side=i%2?1:-1;
            blade(T.MathUtils.lerp(256,x,t),T.MathUtils.lerp(472,y,t),Math.PI+a*.68+side*r(.1,.73),r(68,132),r(7,16),r(.66,1.04)+.19*t);
          }
        }
      }else{
        for(let j=0;j<15;j++){
          const a=j*2.4,d=Math.sqrt((j+.3)/15)*172;
          const x=251+Math.cos(a)*d,y=255+Math.sin(a)*d*(tile?.86:1.02);
          const value=r(.86,1.18);
          for(let i=0;i<14;i++){
            const theta=i*2.4+r(-.34,.34),span=r(0,60);
            blade(x+span*Math.cos(theta),y+span*Math.sin(theta),theta-1.57,r(33,67),r(13,28),value*r(.83,1.1));
          }
        }
      }
      c.restore();
    }
  });
}
function wood(id){
  const r=random(827),birch=id==='birch',base=birch?[162,166,151]:id==='pine'?[126,92,70]:id==='oak'?[135,93,60]:[119,86,63];
  const map=canvasMap(384,384,c=>{
    c.fillStyle=shift(base,1);c.fillRect(0,0,384,384);
    for(let i=0;i<1350;i++){
      const x=r(0,384),y=r(0,384),w=birch?r(4,47):r(1,7),h=birch?r(.8,3.6):r(13,72);
      c.fillStyle=shift(base,birch&&i<78?r(.16,.4):r(.76,1.22));c.globalAlpha=birch&&i<78?.9:.36;
      for(const u of [x,x-384])for(const v of [y,y-384]){
        c.beginPath();c.moveTo(u,v);c.lineTo(u+w,v+1);c.lineTo(u+w*.8,v+h*.68);c.lineTo(u-2,v+h);c.fill();
      }
    }
  });
  map.wrapS=map.wrapT=T.RepeatWrapping;return map;
}
export function groveMaterials(id,season,atlas=null){
  const bark=new T.MeshStandardMaterial({name:'Bark',map:wood(id),vertexColors:true,roughness:.96});
  const crown=new T.MeshStandardMaterial({name:'Leaves',map:atlas??leaves(id,season),vertexColors:true,side:T.DoubleSide,
    alphaTest:atlas?(id==='spruce'?.31:.4):id==='willow'?.54:id==='pine'?.38:.27,roughness:.94});
  for(const m of [bark,crown]){
    const leaf=m===crown,hide=leaf&&(id==='oak'||id==='birch'||!!atlas);
    m.shadowSide=T.DoubleSide;
    m.customProgramCacheKey=()=>['grove',id,leaf,season].join(':');
    m.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 growthNormal;varying vec3 growthPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        growthNormal=normalize(mat3(modelMatrix)*normal);
        growthPosition=(modelMatrix*vec4(position,1.)).xyz;
      `);
      shader.fragmentShader='varying vec3 growthNormal; varying vec3 growthPosition;\n'+shader.fragmentShader
        .replace('#include <shadowmap_pars_fragment>','#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>')
        .replace('#include <alphatest_fragment>',`
          ${hide?'vec3 faceN=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));diffuseColor.a*=smoothstep(.035,.32,abs(dot(normalize(vViewPosition),faceN)));':''}
          #include <alphatest_fragment>
        `)
        .replace('#include <opaque_fragment>',`
          vec3 axis=normalize(growthNormal);
          float incidence=dot(normalize(mat3(viewMatrix)*axis),directionalLights[0].direction);
          float sky=smoothstep(-.55,.9,axis.y);
          float sh=getShadowMask();
          float lobe=smoothstep(-.42,.86,incidence);
          vec3 basePaint=diffuseColor.rgb;
          ${leaf?`
          float clusterTint=.5+.5*sin(dot(growthPosition,vec3(1.72,1.31,.95)));
          vec3 tint=mix(vec3(.65,.82,.86),vec3(1.17,1.12,.83),sky);
          basePaint*=tint*mix(.92,1.10,clusterTint);${atlas&&id==='maple'?'basePaint*=mix(vec3(.76,.58,.97),vec3(1.12,1.16,.86),clusterTint);':''}${atlas&&id==='ginkgo'?'basePaint*=mix(vec3(.93,.73,.84),vec3(1.13,1.04,.91),clusterTint);':''}
          outgoingLight=basePaint*(vec3(.31,.37,.45)+vec3(1.02,.96,.79)*(.12+.94*lobe)*(.36+.64*sh)+.16*max(0.,-incidence));
          `:`
          outgoingLight=basePaint*(vec3(.48,.49,.53)+vec3(.89,.82,.69)*lobe*(.26+.74*sh));
          `}
          ${season===3?'float cap=smoothstep(.36,.76,axis.y+.09*sin(growthPosition.x*13.+growthPosition.z*5.)); outgoingLight=mix(outgoingLight,vec3(.71,.84,.95)*(.59+.4*sh),cap*.94);':''}
          #include <opaque_fragment>
        `);
    };
  }
  return [bark,crown];
}

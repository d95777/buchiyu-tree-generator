import {additions,wildTree} from './wild.js';
import {ginkgoLOD} from './ginkgo-lod.js';
import {gardenMaple} from './garden-maple.js';
import {springTree} from './spring.js';
import {woodland} from './woodland.js';
import {groveTree,groveIds} from './grove.js';
import {defaults} from './pine.js';


export const library=[
  ['山门迎客松','松科　/　松属','pine',1,defaults],
  ['樱花','蔷薇科　/　樱属','cherry',0,{height:5.6,girth:.97,width:1.06,lean:5,arms:11,forks:4,seed:428}],
  ['红枫','无患子科　/　槭属','maple',2,{height:6,girth:.91,width:1.1,lean:-7,arms:12,forks:4,seed:886}],
  ['云杉','松科　/　云杉属','spruce',1,{height:12,girth:.95,width:.93,lean:0,arms:12,forks:3,seed:682}],
  ['垂柳','杨柳科　/　柳属','willow',0,{height:7,girth:1.12,width:1.04,lean:9,arms:13,forks:4,seed:951}],
  ['白桦','桦木科　/　桦木属','birch',1,{height:11,girth:.84,width:.81,lean:2,arms:14,forks:4,seed:701}],
  ['银杏','银杏科　/　银杏属','ginkgo',2,{height:10,girth:1,width:.86,lean:1,arms:13,forks:4,seed:102}],
  ['橡树','壳斗科　/　栎属','oak',1,{height:8,girth:1.15,width:1.12,lean:3,arms:14,forks:5,seed:738}]
].map(([name,family,id,season,p])=>({name,family,id,season,base:{...defaults,...p},evergreen:['spruce','pine'].includes(id)}));
library.push(...additions);
export function buildTree(p,species,season=library[species].season){
  const s=library[species];
  if(species>=8)return wildTree(p,s,season);
  if(s.id==='ginkgo')return ginkgoLOD(p,s,season);
  if(s.id==='maple')return gardenMaple(s,p);
  if(s.id==='willow'||s.id==='cherry')return springTree(p,s.id==='willow');
  if(groveIds.has(s.id))return groveTree(p,s);
  return woodland(p,s);
}

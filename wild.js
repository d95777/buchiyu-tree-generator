import {boughTree} from './boughs.js';
import {boughMaterials} from './bough-materials.js';
import {sculptedTree} from './sculpted.js';
import {sculptedMaterials} from './sculpted-materials.js';
import {broadleafTree} from './broadleaf.js';
import {broadleafMaterials} from './broadleaf-materials.js';

// 图鉴配方顺序固定，便于旧参数文件继续按编号加载。
export const additions=[
 ['临崖古松','松科　/　松属','cliff',1,782,7.4,1.15,1.12,10,4,-16,true],
 ['海岸风松','松科　/　松属','coast',1,3712,7.8,1.08,1.18,12,4,29,true],
 ['雪杉','松科　/　雪松属','snow',3,6325,12.6,.9,1.19,12,3,1,true],
 ['榆树','榆科　/　榆属','elm',1,312,9.2,1.06,1.1,12,4,4,false],
 ['千年古榕','桑科　/　榕属','banyan',1,7193,13.4,1.12,1.24,14,5,-3,true],
 ['桃花树','蔷薇科　/　桃属','peach',0,420,6,1,1,11,4,6,false],
 ['桂花树','木犀科　/　木犀属','osmanthus',2,512,7,1,1,13,4,-3,true],
 ['梅花树','蔷薇科　/　杏属','plum',0,536,4.7,1.05,1,10,4,-10,false]
].map(([name,family,id,season,seed,height,width,density,arms,forks,lean,evergreen])=>
 ({name,family,id,season,evergreen,base:{seed,height,girth:1,width,density,arms,forks,lean}}));

// 只用于新增八种卡通树。每组的树形和材质绑定在一起，保证枝片与图集对应。
const sculpted={tree:sculptedTree,materials:sculptedMaterials};
const bough={tree:boughTree,materials:boughMaterials};
const broadleaf={tree:broadleafTree,materials:broadleafMaterials};
const recipes={
 cliff:sculpted,coast:bough,snow:bough,elm:broadleaf,
 banyan:sculpted,peach:sculpted,osmanthus:broadleaf,plum:bough
};

export function wildMaterials(id,season){
 return recipes[id].materials(id,season);
}

export function wildTree(p,s){
 return recipes[s.id].tree(s,p);
}

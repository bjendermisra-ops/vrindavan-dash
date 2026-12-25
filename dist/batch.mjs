import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';

// Combine rigid surfaces in joint-local space, retaining animated pivots.
export function batch(root,recursive=true){
 if(recursive)for(const child of [...root.children])if(child.isGroup)batch(child);
 const parts=root.children.filter(m=>m.isMesh&&m.geometry.index&&m.material.side===T.FrontSide&&!m.material.map);
 if(parts.length<2)return root;
 const pieces=parts.map(m=>{
  m.updateMatrix();
  const geo=m.geometry.clone().applyMatrix4(m.matrix);
  const colors=new Float32Array(geo.attributes.position.count*3);
  for(let i=0;i<colors.length;i+=3)m.material.color.toArray(colors,i);
  geo.setAttribute('color',new T.BufferAttribute(colors,3));
  return geo;
 });
 const result=new T.Mesh(mergeGeometries(pieces),finish);
 result.castShadow=parts[0].castShadow;
 result.receiveShadow=true;
 root.remove(...parts);
 root.add(result);
 pieces.forEach(p=>p.dispose());
 return root;
}
const finish=new T.MeshStandardMaterial({vertexColors:true,roughness:.67});

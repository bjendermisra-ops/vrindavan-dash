// Orthographic triangle renderer for browsers with WebGL disabled.
// The same articulated meshes, joint transforms and vertex colours feed both paths.
import * as T from './vendor/three.module.js';
import {actor,dress,turn} from './rig.mjs?v=30';

const gamma=new Uint8Array(4096);
for(let i=0;i<gamma.length;i++)gamma[i]=Math.round(255*Math.pow(i/4095,1/2.2));
const normal=new T.Matrix3();
export class Raster{
 constructor(size){
  this.size=size;
  this.depth=new Float32Array(size*size);
  this.pixels=new Uint8ClampedArray(size*size*4);
  this.pool=new Float32Array(0);
 }
 render(root,span=3.38,focus=1.49,pitch=0){
  const n=this.size,pixels=this.pixels,depth=this.depth;
  pixels.fill(0);depth.fill(-Infinity);
  root.updateMatrixWorld(true);
  const scale=n/span,cos=Math.cos(pitch),sin=Math.sin(pitch);
  root.traverseVisible(m=>{
   if(!m.isMesh)return;
   const {position,normal:norm,color}=m.geometry.attributes;
   if(!position||!norm||!m.geometry.index)return;
   if(this.pool.length<position.count*6)this.pool=new Float32Array(position.count*6);
   const v=this.pool,A=m.matrixWorld.elements,N=normal.getNormalMatrix(m.matrixWorld).elements;
   const base=m.material.color,xyz=position.array,ns=norm.array,colors=color?.array;
   for(let i=0,k=0;i<xyz.length;i+=3,k+=6){
    const x=xyz[i],y=xyz[i+1],z=xyz[i+2];
    const Y=A[1]*x+A[5]*y+A[9]*z+A[13]-focus,Z=A[2]*x+A[6]*y+A[10]*z+A[14];
    v[k]=n*.5+scale*(A[0]*x+A[4]*y+A[8]*z+A[12]);
    v[k+1]=n*.5-scale*(Y*cos-Z*sin);v[k+2]=Z*cos+Y*sin;
    const a=ns[i],b=ns[i+1],c=ns[i+2];
    const nx=N[0]*a+N[3]*b+N[6]*c,ny=N[1]*a+N[4]*b+N[7]*c,nz=N[2]*a+N[5]*b+N[8]*c;
    const l=1/Math.sqrt(nx*nx+ny*ny+nz*nz||1);
    const key=Math.max(0,(-.46*nx+.61*ny+.64*nz)*l);
    const rim=Math.max(0,(.8*nx+.48*ny-.35*nz)*l);
    const bright=.47+.69*key+.09*ny*l;
    const spec=Math.max(0,(-.26*nx+.35*ny+.9*nz)*l)**18*.125+.32*rim**3;
    v[k+3]=gamma[Math.min(4095,4095*((colors?colors[i]:base.r)*bright+spec))|0];
    v[k+4]=gamma[Math.min(4095,4095*((colors?colors[i+1]:base.g)*bright+.78*spec))|0];
    v[k+5]=gamma[Math.min(4095,4095*((colors?colors[i+2]:base.b)*bright+.52*spec))|0];
   }
   const idx=m.geometry.index.array;
   for(let f=0;f<idx.length;f+=3){
    const i=idx[f]*6,j=idx[f+1]*6,k=idx[f+2]*6;
    const ax=v[i],ay=v[i+1],bx=v[j],by=v[j+1],cx=v[k],cy=v[k+1];
    const ux=bx-ax,uy=by-ay,vx=cx-ax,vy=cy-ay,area=ux*vy-uy*vx;
    if(Math.abs(area)<.002||area>0&&m.material.side===T.FrontSide)continue;
    const left=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),right=Math.min(n-1,Math.floor(Math.max(ax,bx,cx)));
    const top=Math.max(0,Math.ceil(Math.min(ay,by,cy))),bottom=Math.min(n-1,Math.floor(Math.max(ay,by,cy)));
    if(left>right||top>bottom)continue;
    for(let y=top;y<=bottom;y++){
     let b=((left-ax)*vy-(y-ay)*vx)/area,c=((y-ay)*ux-(left-ax)*uy)/area;
     for(let x=left;x<=right;x++,b+=vy/area,c-=uy/area){
      const a=1-b-c;
      if(a<0||b<0||c<0)continue;
      const z=v[i+2]*a+v[j+2]*b+v[k+2]*c,p=y*n+x;
      if(z<=depth[p])continue;
      depth[p]=z;
      for(let h=0;h<3;h++)pixels[p*4+h]=a*v[i+3+h]+b*v[j+3+h]+c*v[k+3+h];
      pixels[p*4+3]=255;
     }
    }
   }
  });
  return pixels;
 }
 paint(ctx,hero,x,y,height,pitch=0){
  if(!this.canvas){
   if(typeof document==='undefined')return;
   this.canvas=document.createElement('canvas');this.canvas.width=this.canvas.height=this.size;
   this.ctx=this.canvas.getContext('2d');
   this.frame=this.ctx.createImageData(this.size,this.size);
  }
  this.frame.data.set(this.render(hero,3.52,1.46,pitch));
  this.ctx.putImageData(this.frame,0,0);
  const w=height*3.52/3;
  ctx.drawImage(this.canvas,x-w/2,y-w*(.5+1.46/3.52),w,w);
 }
}
const stills=new Map(),models=new Map();
export function portrait(id,gear,kind='head'){
 const key=[id,gear,kind].join('/');
 if(stills.has(key))return stills.get(key);
 if(!models.has(id))models.set(id,actor(id));
 const model=models.get(id);
 dress(model,gear);turn(model,0,.12);
 const full=kind==='full'||gear;
 const raster=new Raster(full?512:192);
 const image=raster.render(model,full?3.15:1.71,full?1.49:2.075);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=raster.size;
 canvas.getContext('2d').putImageData(new ImageData(image,raster.size,raster.size),0,0);
 const url=canvas.toDataURL('image/webp',.95);
 stills.set(key,url);return url;
}

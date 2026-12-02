import { Box3, BufferGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export function seededRandom(seed=10501): () => number {
  return () => {seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
}
export async function loadModel(url: string): Promise<BufferGeometry> {
  const {scene}=await new GLTFLoader().loadAsync(url);scene.updateMatrixWorld(true);
  const pieces: BufferGeometry[]=[];
  scene.traverse(o=>{if(o instanceof Mesh){
    const g=o.geometry.clone().applyMatrix4(o.matrixWorld);const flat=g.index?g.toNonIndexed():g;
    for(const key of Object.keys(flat.attributes))if(key!=='position'&&key!=='normal')flat.deleteAttribute(key);
    if(!flat.getAttribute('normal'))flat.computeVertexNormals();pieces.push(flat);if(flat!==g)g.dispose();
    o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();
  }});
  if(!pieces.length)throw new Error('The local model contains no mesh surfaces.');
  const geometry=mergeGeometries(pieces);pieces.forEach(g=>g.dispose());
  if(!geometry)throw new Error('Model surfaces could not be merged.');
  geometry.computeBoundingBox();const box=geometry.boundingBox as Box3;
  const center=box.getCenter(new Vector3()),size=box.getSize(new Vector3());
  geometry.translate(-center.x,-center.y,-center.z);geometry.scale(3.23/size.y,3.23/size.y,3.23/size.y);
  return geometry;
}
export interface Samples {positions: Float32Array; normals: Float32Array; seeds: Float32Array; count: number}
export function sampleModel(geometry: BufferGeometry,count: number): Samples {
  const random=seededRandom();const material=new MeshBasicMaterial();
  const sampler=new MeshSurfaceSampler(new Mesh(geometry,material)).setRandomGenerator(random).build();
  const positions=new Float32Array(count*3),normals=new Float32Array(count*3),seeds=new Float32Array(count);
  const p=new Vector3(),n=new Vector3();
  for(let i=0;i<count;i++){
    sampler.sample(p,n);p.toArray(positions,i*3);n.normalize().toArray(normals,i*3);seeds[i]=random();
  }
  material.dispose();return {positions,normals,seeds,count};
}
export function sampleGeometry(samples: Samples,size: number): BufferGeometry {
  const geometry=new BufferGeometry(),uvs=new Float32Array(samples.count*2);
  for(let i=0;i<samples.count;i++){uvs[i*2]=(i%size+.5)/size;uvs[i*2+1]=(Math.floor(i/size)+.5)/size;}
  geometry.setAttribute('position',new Float32BufferAttribute(samples.positions,3));
  geometry.setAttribute('normal',new Float32BufferAttribute(samples.normals,3));
  geometry.setAttribute('aSeed',new Float32BufferAttribute(samples.seeds,1));
  geometry.setAttribute('aLookup',new Float32BufferAttribute(uvs,2));return geometry;
}

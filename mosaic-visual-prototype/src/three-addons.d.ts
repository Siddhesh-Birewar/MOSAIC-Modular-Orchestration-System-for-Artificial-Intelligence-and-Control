// @types/three r180 omits this verified public method present in Three r180.
import 'three/addons/math/MeshSurfaceSampler.js';
declare module 'three/addons/math/MeshSurfaceSampler.js' {
  interface MeshSurfaceSampler { setRandomGenerator(randomFunction: () => number): this; }
}

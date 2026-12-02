import { BufferGeometry, Float32BufferAttribute } from 'three';

// Original loft sculpture. Units are arbitrary; +Z is the face, +Y is up.
// Sections describe anatomical landmarks, not intersecting sphere primitives.
const sections = [
  [-1.55, .84, .27, .29, -.07], [-1.28, 1.05, .36, .35, -.06],
  [-.96, 1.22, .38, .36, -.06], [-.75, 1.25, .34, .34, -.07],
  [-.58, 1.10, .30, .31, -.08], [-.43, .77, .27, .30, -.09],
  [-.25, .42, .245, .275, -.10], [-.02, .285, .24, .26, -.11],
  [.18, .285, .24, .285, -.08], [.30, .33, .31, .32, -.035],
  [.43, .405, .39, .365, -.005], [.62, .46, .40, .41, 0],
  [.82, .485, .385, .435, 0], [1.02, .485, .39, .445, -.015],
  [1.23, .47, .40, .43, -.025], [1.41, .415, .36, .385, -.035],
  [1.56, .30, .27, .29, -.04], [1.65, .16, .15, .16, -.04],
  [1.68, .001, .001, .001, -.04],
];
function profile(y: number, col: number): number {
  let i = 0;
  while (i < sections.length - 2 && y > sections[i + 1][0]) i++;
  const a = sections[i], b = sections[i+1];
  const t = Math.max(0, Math.min(1, (y-a[0])/(b[0]-a[0])));
  const p = sections[Math.max(0,i-1)], n = sections[Math.min(sections.length-1,i+2)];
  const m0 = (b[col]-p[col])/(b[0]-p[0])*(b[0]-a[0]);
  const m1 = (n[col]-a[col])/(n[0]-a[0])*(b[0]-a[0]);
  return (2*t*t*t-3*t*t+1)*a[col]+(t*t*t-2*t*t+t)*m0+(-2*t*t*t+3*t*t)*b[col]+(t*t*t-t*t)*m1;
}
const bell = (x: number, c: number, w: number) => Math.exp(-(((x-c)/w)**2));
export function createBustGeometry(rings=200, segments=160): BufferGeometry {
  const positions: number[] = [], indices: number[] = [];
  for(let j=0;j<=rings;j++) {
    const y=-1.55+3.23*j/rings;
    const width=profile(y,1), front=profile(y,2), back=profile(y,3), center=profile(y,4);
    for(let i=0;i<segments;i++) {
      const theta=i/segments*Math.PI*2, s=Math.sin(theta), c=Math.cos(theta);
      const x=width*s;
      // Broader facial plane; less cylindrical than an elliptical cross-section.
      let z=center+(c>=0 ? front*Math.pow(c,.62) : back*c);
      let py=y;
      if(c>0) {
        const face=Math.pow(c,6);
        z+=face*(.072*bell(x,0,.115)*bell(y,.85,.29)
          +.028*bell(Math.abs(x),.28,.12)*bell(y,.79,.20)
          +.035*bell(x,0,.21)*bell(y,.42,.09));
        // Sternocleidomastoid and clavicle, kept deliberately understated.
        z+=.018*bell(Math.abs(x),.20,.055)*bell(y,-.06,.25)*c;
        z+=.022*bell(y,-.45-.12*Math.abs(x),.06)*bell(Math.abs(x),.58,.40)*c;
        py-=.055*bell(y,.33,.13)*Math.pow(c,4); // under-chin plane
      }
      positions.push(x,py,z);
    }
  }
  for(let j=0;j<rings;j++) for(let i=0;i<segments;i++) {
    const a=j*segments+i,b=j*segments+(i+1)%segments,c=a+segments,d=b+segments;
    indices.push(a,b,c,b,d,c);
  }
  const geo=new BufferGeometry();
  geo.setAttribute('position',new Float32BufferAttribute(positions,3));
  geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingBox();
  return geo;
}

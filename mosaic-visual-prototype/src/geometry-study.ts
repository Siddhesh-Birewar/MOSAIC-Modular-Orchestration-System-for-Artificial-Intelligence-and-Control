import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import './style.css';
import { loadModel,sampleModel } from './animation/ModelSampler';
import { ParticleRenderer } from './animation/ParticleRenderer';
const container=document.querySelector<HTMLElement>('#sculpture')!;
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setClearColor(0x050607);renderer.setPixelRatio(Math.min(devicePixelRatio,2));container.append(renderer.domElement);
const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(32,1,.1,30);camera.position.set(0,.10,8.3);camera.lookAt(0,.08,0);
const model=await new GLTFLoader().loadAsync('/models/mosaic-bust.glb');
model.scene.traverse(o=>{if(o instanceof THREE.Mesh)o.material=new THREE.MeshStandardMaterial({color:0x92979c,roughness:.8,metalness:.15});});scene.add(model.scene);
const geo=await loadModel('/models/mosaic-bust.glb');const particles=new ParticleRenderer(sampleModel(geo,100000),317);scene.add(particles.points);model.scene.visible=new URLSearchParams(location.search).has('geometry');particles.points.visible=!model.scene.visible;
scene.add(new THREE.HemisphereLight(0xdce2e9,0x161719,1.1));const light=new THREE.DirectionalLight(0xe5e8ea,3);light.position.set(-3,4,5);scene.add(light);const rim=new THREE.DirectionalLight(0x92979c,1.6);rim.position.set(3,1,-2);scene.add(rim);
const panel=document.createElement('nav');panel.innerHTML='<button id="front">Front</button><button id="quarter">Three-quarter</button>';document.body.append(panel);
document.querySelector('#front')!.addEventListener('click',()=>{model.scene.rotation.y=0;particles.points.rotation.y=0;render();});document.querySelector('#quarter')!.addEventListener('click',()=>{model.scene.rotation.y=.65;particles.points.rotation.y=.65;render();});
function render(){const {width,height}=container.getBoundingClientRect();renderer.setSize(width,height);camera.aspect=width/height;camera.updateProjectionMatrix();particles.material.uniforms.uViewportHeight.value=height*renderer.getPixelRatio();particles.material.uniforms.uPixelRatio.value=renderer.getPixelRatio();renderer.render(scene,camera);}
window.addEventListener('resize',render);render();document.querySelector('#status')!.textContent='Silver sand · material study';

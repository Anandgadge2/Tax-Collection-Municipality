import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

//1. create Scene

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x111827);

//2. create camera
const camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,1000
);
camera.position.z =5;

// 3. crete render
const renderer = new THREE.WebGLRenderer({
    antialias:true
});

renderer.setSize(window.innerWidth,window.innerHeight);

document.body.appendChild(renderer.domElement);


// 4. create 3d Geometry
const geometry = new THREE.BoxGeometry(2,2,2);

// 5. Create Material

const material = new THREE.MeshStandardMaterial({
    color: 0x00aaff,
    roughness: 0.2,
    metalness: 0.1
});

// 6. Create 3D Object
const cube = new THREE.Mesh(geometry,material);
scene.add(cube);

// 7. Add Lighting

const light = new THREE.DirectionalLight(0xffffff,3);

light.position.set(3,4,5);
scene.add(light);


// 8. Add Ambient Light
const ambientLight = new THREE.AmbientLight(0xffffff, 1);

scene.add(ambientLight);

// 9. Animation Function

function animate(){
    requestAnimationFrame(animate);

    cube.rotation.x += 5;
    cube.rotation.y += 5;

    renderer.render(scene, camera);

}

// 10. Start Animation

animate();

// 11. Responsive Window

window.addEventListener('resize',() => {
    camera.aspect = window.innerWidth / window.innerHeight;

    camera.updateProjectionMatrix();

    render.setSize(window.innerWidth, window.innerHeight);
});




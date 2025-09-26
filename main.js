import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { loadBlueprint } from './BlueprintParser.js';
import { buildWalls, buildFloorAndCeiling } from './HouseBuilder.js';

// 1. Scene Setup
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87CEEB); // Sky blue background

// 2. Camera Setup
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(10, 5, 20); // Set initial camera position

// 3. Renderer Setup
const canvas = document.querySelector('canvas#bg');
const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: true
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);

// 4. Lighting
const ambientLight = new THREE.AmbientLight(0xffffff, 0.5); // Soft white light
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
directionalLight.position.set(5, 10, 7.5);
scene.add(directionalLight);

// Add a simple grid helper to visualize the ground plane
const gridHelper = new THREE.GridHelper(100, 100);
scene.add(gridHelper);

// Orbit Controls
const orbitControls = new OrbitControls(camera, renderer.domElement);
orbitControls.enableDamping = true; // smooths the controls
orbitControls.dampingFactor = 0.05;
orbitControls.screenSpacePanning = false;
orbitControls.maxPolarAngle = Math.PI / 2 - 0.05; // prevent camera from going below the ground
orbitControls.minDistance = 5;
orbitControls.maxDistance = 100;

// Pointer Lock Controls (for walking)
const pointerLockControls = new PointerLockControls(camera, renderer.domElement);
scene.add(pointerLockControls.getObject()); // Add the camera's "rig" to the scene

// Keyboard state tracking
const keyboard = {};
const onKeyDown = (event) => { keyboard[event.code] = true; };
const onKeyUp = (event) => { keyboard[event.code] = false; };
document.addEventListener('keydown', onKeyDown);
document.addEventListener('keyup', onKeyUp);

// Movement variables
const clock = new THREE.Clock();
const moveSpeed = 5.0; // Adjusted for a more reasonable walking speed
let collidableObjects = [];

// Collision detection
const raycaster = new THREE.Raycaster();
const collisionDistance = 1.0; // How close we can get to a wall

// UI Button Logic
const orbitBtn = document.getElementById('orbitBtn');
const flyBtn = document.getElementById('flyBtn');

orbitBtn.addEventListener('click', () => {
    pointerLockControls.unlock();
    orbitControls.enabled = true;
});

flyBtn.addEventListener('click', () => {
    pointerLockControls.lock();
    orbitControls.enabled = false;
});

// Main async function to build the house
async function buildHouse() {
    const blueprint = await loadBlueprint('blueprint.json');
    if (blueprint) {
        collidableObjects = buildWalls(blueprint.walls, blueprint.openings, blueprint.wallHeight, blueprint.wallThickness, scene);
        buildFloorAndCeiling(blueprint.floor, blueprint.wallHeight, scene);
        console.log("Blueprint data processed and house structure built.");
    }
}

// 5. Animation Loop
function animate() {
    requestAnimationFrame(animate);
    const delta = clock.getDelta();

    if (pointerLockControls.isLocked) {
        const speed = moveSpeed * delta;
        const camera = pointerLockControls.getObject();

        // Helper function to check collision in a specific direction
        const checkCollision = (direction) => {
            raycaster.set(camera.position, direction);
            const intersections = raycaster.intersectObjects(collidableObjects, true);
            return intersections.length > 0 && intersections[0].distance < collisionDistance;
        };

        const forward = new THREE.Vector3();
        camera.getWorldDirection(forward);

        const right = new THREE.Vector3().crossVectors(camera.up, forward).negate();

        if (keyboard['KeyW'] && !checkCollision(forward)) {
            pointerLockControls.moveForward(speed);
        }
        if (keyboard['KeyS'] && !checkCollision(forward.clone().negate())) {
            pointerLockControls.moveForward(-speed);
        }
        if (keyboard['KeyA'] && !checkCollision(right.clone().negate())) {
            pointerLockControls.moveRight(-speed);
        }
        if (keyboard['KeyD'] && !checkCollision(right)) {
            pointerLockControls.moveRight(speed);
        }

    } else if (orbitControls.enabled) {
        orbitControls.update();
    }

    renderer.render(scene, camera);
}

// 6. Handle Window Resizing
window.addEventListener('resize', () => {
    // Update camera aspect ratio
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();

    // Update renderer size
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// Start the process
buildHouse();
animate();

console.log("Three.js scene initialized and house building process started.");
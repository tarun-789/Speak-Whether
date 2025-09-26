import * as THREE from 'three';
import { CSG } from 'three-csg-ts';

export function buildWalls(walls, openings, wallHeight, wallThickness, scene) {
    const wallMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    const wallMeshes = [];

    walls.forEach(wallData => {
        const start = new THREE.Vector2(wallData.start.x, wallData.start.z);
        const end = new THREE.Vector2(wallData.end.x, wallData.end.z);
        const length = start.distanceTo(end);

        // 1. Create the base wall mesh at the origin
        let wallMesh = new THREE.Mesh(
            new THREE.BoxGeometry(length, wallHeight, wallThickness),
            wallMaterial
        );
        wallMesh.updateMatrix(); // Ensure matrix is up to date for CSG

        // Find all openings that belong to this wall
        const wallOpenings = openings.filter(op => op.wallId === wallData.id);

        if (wallOpenings.length > 0) {
            // If there are openings, we start CSG operations
            let wallCSG = CSG.fromMesh(wallMesh);

            wallOpenings.forEach(opening => {
                // 2. Create a cutter mesh for each opening
                const cutterGeometry = new THREE.BoxGeometry(opening.width, opening.height, wallThickness * 2); // Make cutter thicker to avoid precision issues
                const cutterMesh = new THREE.Mesh(cutterGeometry);

                // Position the cutter relative to the wall's local center
                // X: position along the wall's length
                const cutterX = opening.distance - (length / 2) + (opening.width / 2);
                // Y: position based on height from the floor
                const cutterY = opening.bottom + (opening.height / 2) - (wallHeight / 2);

                cutterMesh.position.set(cutterX, cutterY, 0);
                cutterMesh.updateMatrix(); // Ensure cutter's matrix is updated

                // 3. Subtract the cutter from the wall
                const cutterCSG = CSG.fromMesh(cutterMesh);
                wallCSG = wallCSG.subtract(cutterCSG);
            });

            // 4. Convert the result back to a Three.js mesh
            wallMesh = CSG.toMesh(wallCSG, wallMesh.matrix);
            wallMesh.material = wallMaterial;
        }

        // 5. Position and rotate the final wall into its world position
        const center = new THREE.Vector2().addVectors(start, end).multiplyScalar(0.5);
        const angle = Math.atan2(end.y - start.y, end.x - start.x);

        wallMesh.position.set(center.x, wallHeight / 2, center.y);
        wallMesh.rotation.y = angle;

        scene.add(wallMesh);
        wallMeshes.push(wallMesh);
        console.log(`Created wall: ${wallData.id} with ${wallOpenings.length} openings.`);
    });

    return wallMeshes;
}

export function buildFloorAndCeiling(floorData, wallHeight, scene) {
    const floorMaterial = new THREE.MeshStandardMaterial({ color: 0xcccccc, side: THREE.DoubleSide });
    const ceilingMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide });

    const points = floorData.vertices.map(v => new THREE.Vector2(v.x, v.z));
    const shape = new THREE.Shape(points);
    const geometry = new THREE.ShapeGeometry(shape);

    const floorMesh = new THREE.Mesh(geometry, floorMaterial);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = 0;
    scene.add(floorMesh);
    console.log("Created floor.");

    const ceilingMesh = new THREE.Mesh(geometry, ceilingMaterial);
    ceilingMesh.rotation.x = Math.PI / 2;
    ceilingMesh.position.y = wallHeight;
    scene.add(ceilingMesh);
    console.log("Created ceiling.");
}
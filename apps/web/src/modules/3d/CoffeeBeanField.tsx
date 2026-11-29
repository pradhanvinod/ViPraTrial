'use client';

import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Environment, Float } from '@react-three/drei';
import * as THREE from 'three';

export function CoffeeBeanField({ scrollProgress = 0 }: { scrollProgress?: number }) {
  const groupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const count = 24;

  const items = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: ((i % 6) - 2.5) * 0.65,
        y: (Math.floor(i / 6) - 1.5) * 0.55,
        z: ((i % 4) - 1.5) * 0.45,
        rotX: (i * 0.7) % Math.PI,
        rotY: (i * 1.1) % Math.PI,
        scale: 0.085 + (i % 3) * 0.02,
      })),
    [],
  );

  useFrame((state) => {
    if (!meshRef.current) return;
    const t = state.clock.getElapsedTime();
    for (let i = 0; i < count; i++) {
      const it = items[i];
      dummy.position.set(
        it.x + Math.sin(t * 0.6 + i) * 0.06,
        it.y + Math.cos(t * 0.8 + i) * 0.08 + scrollProgress * 0.35,
        it.z,
      );
      dummy.rotation.set(it.rotX + t * 0.25 + scrollProgress * 1.4, it.rotY + t * 0.3, 0.2);
      dummy.scale.set(it.scale * 1.4, it.scale * 0.85, it.scale);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;

    if (groupRef.current) {
      groupRef.current.rotation.y = scrollProgress * 0.65;
    }
  });

  return (
    <>
      <ambientLight intensity={0.85} />
      <directionalLight position={[3, 4, 3]} intensity={1.4} color="#FFF3E0" />
      <Environment preset="apartment" />

      <group ref={groupRef}>
        <Float speed={1} rotationIntensity={0.12} floatIntensity={0.15}>
          {/* Brass Pour-Over Kettle Silhouette */}
          <group position={[0, -0.1, 0]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.36, 0.48, 0.72, 32]} />
              <meshStandardMaterial color="#2B2420" roughness={0.35} metalness={0.65} />
            </mesh>
            <mesh position={[0, 0.4, 0]}>
              <cylinderGeometry args={[0.28, 0.36, 0.08, 32]} />
              <meshStandardMaterial color="#C59B6D" roughness={0.28} metalness={0.85} />
            </mesh>
            <mesh position={[0, 0.49, 0]}>
              <sphereGeometry args={[0.07, 16, 16]} />
              <meshStandardMaterial color="#C59B6D" roughness={0.25} metalness={0.85} />
            </mesh>
            <mesh position={[0.48, 0.05, 0]} rotation={[0, 0, -0.45]}>
              <cylinderGeometry args={[0.035, 0.05, 0.62, 16]} />
              <meshStandardMaterial color="#2B2420" roughness={0.35} metalness={0.65} />
            </mesh>
          </group>
        </Float>

        <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
          <sphereGeometry args={[1, 14, 12]} />
          <meshStandardMaterial color="#422514" roughness={0.44} />
        </instancedMesh>
      </group>
    </>
  );
}

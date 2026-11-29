'use client';

import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, OrbitControls, useGLTF } from '@react-three/drei';
import * as THREE from 'three';

function ProductGltfMesh({ url, scale }: { url: string; scale: number }) {
  const { scene } = useGLTF(url);
  return <primitive object={scene} scale={scale} position={[0, -0.35, 0]} />;
}

function ProceduralProductMesh({
  categorySlug,
  scale,
}: {
  categorySlug?: string;
  scale: number;
}) {
  const ref = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (ref.current) {
      ref.current.rotation.y += delta * 0.25;
    }
  });

  if (categorySlug === 'artisan-bakery') {
    return (
      <group ref={ref} scale={scale} position={[0, -0.1, 0]}>
        {/* Ceramic Pastry Plate */}
        <mesh receiveShadow position={[0, -0.18, 0]}>
          <cylinderGeometry args={[0.92, 0.72, 0.08, 40]} />
          <meshPhysicalMaterial color="#F6F1E9" roughness={0.24} clearcoat={0.4} />
        </mesh>
        {/* Golden Laminated Croissant Silhouette */}
        <mesh castShadow rotation={[Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
          <torusGeometry args={[0.38, 0.16, 18, 36, Math.PI * 1.15]} />
          <meshStandardMaterial color="#B87333" roughness={0.55} />
        </mesh>
        <mesh castShadow position={[0, 0.12, 0.08]} scale={[1.25, 0.85, 0.85]}>
          <sphereGeometry args={[0.24, 20, 16]} />
          <meshStandardMaterial color="#C6843E" roughness={0.52} />
        </mesh>
      </group>
    );
  }

  if (categorySlug === 'cold-brew-signatures') {
    return (
      <group ref={ref} scale={scale} position={[0, -0.25, 0]}>
        {/* Tall Glass */}
        <mesh castShadow position={[0, 0.4, 0]}>
          <cylinderGeometry args={[0.42, 0.34, 1.15, 36]} />
          <meshPhysicalMaterial
            color="#FFFFFF"
            transmission={0.65}
            transparent
            opacity={0.45}
            roughness={0.08}
            ior={1.45}
          />
        </mesh>
        {/* Cold Brew Liquid */}
        <mesh position={[0, 0.32, 0]}>
          <cylinderGeometry args={[0.38, 0.31, 0.88, 32]} />
          <meshStandardMaterial color="#2C170C" roughness={0.2} />
        </mesh>
        {/* Ice Cubes */}
        <mesh position={[-0.1, 0.68, 0.06]} rotation={[0.3, 0.5, 0.2]}>
          <boxGeometry args={[0.2, 0.2, 0.2]} />
          <meshPhysicalMaterial color="#EEF7FA" transparent opacity={0.7} roughness={0.1} />
        </mesh>
        <mesh position={[0.14, 0.65, -0.08]} rotation={[-0.2, 0.4, 0.3]}>
          <boxGeometry args={[0.18, 0.18, 0.18]} />
          <meshPhysicalMaterial color="#EEF7FA" transparent opacity={0.7} roughness={0.1} />
        </mesh>
      </group>
    );
  }

  // Default Espresso / Pour-Over Ceramic Cup
  return (
    <group ref={ref} scale={scale} position={[0, -0.2, 0]}>
      <mesh receiveShadow position={[0, -0.05, 0]}>
        <cylinderGeometry args={[0.88, 0.58, 0.07, 40]} />
        <meshPhysicalMaterial color="#F4EEE5" roughness={0.22} clearcoat={0.5} />
      </mesh>
      <mesh castShadow position={[0, 0.36, 0]}>
        <cylinderGeometry args={[0.52, 0.36, 0.72, 40]} />
        <meshPhysicalMaterial color="#FAF6EE" roughness={0.18} clearcoat={0.6} />
      </mesh>
      <mesh position={[0.54, 0.38, 0]}>
        <torusGeometry args={[0.18, 0.04, 14, 28, Math.PI * 1.1]} />
        <meshPhysicalMaterial color="#FAF6EE" roughness={0.18} clearcoat={0.6} />
      </mesh>
      <mesh position={[0, 0.722, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.47, 36]} />
        <meshStandardMaterial color="#59321C" roughness={0.38} />
      </mesh>
    </group>
  );
}

export function ProductViewer3D({
  modelUrl,
  categorySlug,
  sizeScale = 1,
}: {
  modelUrl?: string | null;
  categorySlug?: string;
  sizeScale?: number;
}) {
  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight position={[3, 5, 4]} intensity={1.5} color="#FFF3E2" />
      <Environment preset="apartment" />
      {modelUrl ? (
        <ProductGltfMesh url={modelUrl} scale={sizeScale} />
      ) : (
        <ProceduralProductMesh categorySlug={categorySlug} scale={sizeScale} />
      )}
      <ContactShadows position={[0, -0.45, 0]} opacity={0.28} scale={4} blur={2} />
      <OrbitControls enablePan={false} minDistance={2.2} maxDistance={5.2} />
    </>
  );
}

'use client';

import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Float, OrbitControls, useGLTF } from '@react-three/drei';
import * as THREE from 'three';

function OptionalGltfAsset({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  return <primitive object={scene} scale={1.25} position={[0, -0.4, 0]} />;
}

function ProceduralCeramicCup() {
  const groupRef = useRef<THREE.Group>(null);

  const cupProfile = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.42, 0.0),
      new THREE.Vector2(0.46, 0.14),
      new THREE.Vector2(0.56, 0.55),
      new THREE.Vector2(0.62, 0.85),
      new THREE.Vector2(0.58, 0.85),
      new THREE.Vector2(0.52, 0.55),
      new THREE.Vector2(0.41, 0.16),
      new THREE.Vector2(0.0, 0.14),
    ];
    return pts;
  }, []);

  const saucerProfile = useMemo(() => {
    return [
      new THREE.Vector2(0.0, -0.06),
      new THREE.Vector2(0.55, -0.05),
      new THREE.Vector2(0.98, 0.03),
      new THREE.Vector2(1.02, 0.06),
      new THREE.Vector2(0.95, 0.07),
      new THREE.Vector2(0.54, 0.01),
      new THREE.Vector2(0.0, 0.0),
    ];
  }, []);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y += delta * 0.18;
    const t = state.clock.getElapsedTime();
    groupRef.current.position.y = Math.sin(t * 1.1) * 0.035;
  });

  return (
    <group ref={groupRef} position={[0, -0.25, 0]}>
      {/* Saucer */}
      <mesh castShadow receiveShadow>
        <latheGeometry args={[saucerProfile, 48]} />
        <meshPhysicalMaterial color="#F5EFE6" roughness={0.22} metalness={0.02} clearcoat={0.5} />
      </mesh>

      {/* Ceramic Cup Body */}
      <mesh castShadow receiveShadow position={[0, 0.01, 0]}>
        <latheGeometry args={[cupProfile, 48]} />
        <meshPhysicalMaterial color="#FAF6EE" roughness={0.18} metalness={0.02} clearcoat={0.6} />
      </mesh>

      {/* Brass Rim Accent */}
      <mesh position={[0, 0.855, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.6, 0.014, 16, 48]} />
        <meshStandardMaterial color="#C59B6D" roughness={0.28} metalness={0.82} />
      </mesh>

      {/* Sculpted Handle */}
      <mesh position={[0.64, 0.48, 0]} rotation={[0, 0, -0.15]} castShadow>
        <torusGeometry args={[0.21, 0.045, 16, 32, Math.PI * 1.15]} />
        <meshPhysicalMaterial color="#FAF6EE" roughness={0.18} clearcoat={0.6} />
      </mesh>

      {/* Espresso Crema Surface */}
      <mesh position={[0, 0.72, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.535, 48]} />
        <meshStandardMaterial color="#4A2714" roughness={0.35} metalness={0.05} />
      </mesh>

      {/* Latte Art Foam Ring */}
      <mesh position={[0, 0.724, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.16, 0.28, 36]} />
        <meshStandardMaterial color="#E6D2B8" roughness={0.65} />
      </mesh>
      <mesh position={[0, 0.725, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.11, 32]} />
        <meshStandardMaterial color="#EFE2D0" roughness={0.68} />
      </mesh>
    </group>
  );
}

function InstancedRoastedBeans({ count = 18 }: { count?: number }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const seeds = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2;
        const radius = 1.25 + (i % 3) * 0.25;
        return {
          angle,
          radius,
          yOffset: ((i % 5) - 2) * 0.22,
          speed: 0.22 + (i % 4) * 0.05,
          scale: 0.075 + (i % 3) * 0.015,
        };
      }),
    [count],
  );

  useFrame((state) => {
    if (!meshRef.current) return;
    const t = state.clock.getElapsedTime();
    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      const a = s.angle + t * s.speed;
      dummy.position.set(
        Math.cos(a) * s.radius,
        s.yOffset + Math.sin(t * 1.2 + i) * 0.09,
        Math.sin(a) * s.radius,
      );
      dummy.rotation.set(t * 0.6 + i, a, t * 0.4);
      dummy.scale.set(s.scale * 1.35, s.scale * 0.85, s.scale);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} castShadow>
      <sphereGeometry args={[1, 14, 12]} />
      <meshStandardMaterial color="#3A2012" roughness={0.42} metalness={0.05} />
    </instancedMesh>
  );
}

function SteamWisps() {
  const groupRef = useRef<THREE.Group>(null);
  const wisps = useMemo(
    () => [
      { x: -0.12, z: 0.06, delay: 0 },
      { x: 0.08, z: -0.05, delay: 1.4 },
      { x: 0.0, z: 0.1, delay: 2.6 },
    ],
    [],
  );

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.getElapsedTime();
    groupRef.current.children.forEach((child, idx) => {
      const w = wisps[idx];
      const cycle = ((t * 0.35 + w.delay) % 3) / 3;
      child.position.y = 0.65 + cycle * 0.85;
      child.position.x = w.x + Math.sin(t * 1.4 + idx) * 0.06;
      const s = 0.08 + cycle * 0.16;
      child.scale.setScalar(s);
    });
  });

  return (
    <group ref={groupRef}>
      {wisps.map((w, i) => (
        <mesh key={i} position={[w.x, 0.8, w.z]}>
          <sphereGeometry args={[1, 12, 10]} />
          <meshStandardMaterial color="#FFFFFF" transparent opacity={0.14} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

export function HeroCoffeeScene({ modelUrl }: { modelUrl?: string | null }) {
  return (
    <>
      <ambientLight intensity={0.7} />
      <directionalLight position={[3.5, 5, 4]} intensity={1.6} color="#FFF4E6" />
      <directionalLight position={[-3, 2, -3]} intensity={0.7} color="#D7B28B" />
      <Environment preset="apartment" />

      <Float speed={1.2} rotationIntensity={0.18} floatIntensity={0.2}>
        {modelUrl ? <OptionalGltfAsset url={modelUrl} /> : <ProceduralCeramicCup />}
        <SteamWisps />
      </Float>

      <InstancedRoastedBeans count={16} />
      <ContactShadows position={[0, -0.45, 0]} opacity={0.28} scale={5} blur={2.4} far={2.5} />
      <OrbitControls
        enablePan={false}
        enableZoom={false}
        minPolarAngle={Math.PI / 4}
        maxPolarAngle={Math.PI / 2}
      />
    </>
  );
}

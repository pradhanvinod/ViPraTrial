'use client';

import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

export const CAFE_BAR_HOTSPOTS = [
  {
    id: 'espresso-bar',
    label: 'Dual-Boiler Extraction',
    detail: 'Calibrated 9-bar extraction at 93°C with pre-infusion for syrupy crema.',
    cameraPos: [1.6, 1.35, 3.1] as [number, number, number],
  },
  {
    id: 'grinder',
    label: 'Single-Dose Burr Mill',
    detail: 'Ground to order in micro-stepped burrs to preserve floral aromatics.',
    cameraPos: [-1.4, 1.4, 3.0] as [number, number, number],
  },
  {
    id: 'pastry-counter',
    label: 'Timber & Stone Counter',
    detail: 'Warm oak and honed stone surface inspired by artisanal neighbourhood bars.',
    cameraPos: [0, 1.65, 4.2] as [number, number, number],
  },
];

export function CafeExperienceScene({ activeHotspot }: { activeHotspot: string }) {
  const camTarget = useRef(new THREE.Vector3(0, 0.35, 0));

  useFrame((state) => {
    const spot = CAFE_BAR_HOTSPOTS.find((h) => h.id === activeHotspot) || CAFE_BAR_HOTSPOTS[2];
    const desired = new THREE.Vector3(...spot.cameraPos);
    state.camera.position.lerp(desired, 0.04);
    state.camera.lookAt(camTarget.current);
  });

  return (
    <>
      <ambientLight intensity={0.65} />
      <directionalLight position={[4, 6, 4]} intensity={1.35} color="#FFEBD4" />
      <pointLight position={[-1.2, 1.85, 0.6]} intensity={2.2} color="#FFCF99" distance={5} />
      <pointLight position={[1.2, 1.85, 0.6]} intensity={2.2} color="#FFCF99" distance={5} />
      <Environment preset="apartment" />

      <group position={[0, -0.5, 0]}>
        {/* Timber Counter Base */}
        <mesh position={[0, 0.42, 0]} receiveShadow castShadow>
          <boxGeometry args={[3.6, 0.84, 1.25]} />
          <meshStandardMaterial color="#7C5338" roughness={0.62} />
        </mesh>

        {/* Honed Stone Countertop */}
        <mesh position={[0, 0.87, 0]} receiveShadow castShadow>
          <boxGeometry args={[3.72, 0.08, 1.36]} />
          <meshStandardMaterial color="#EFE9DF" roughness={0.35} />
        </mesh>

        {/* Dual-Boiler Espresso Machine */}
        <group position={[0.55, 1.18, -0.05]}>
          <mesh castShadow>
            <boxGeometry args={[0.92, 0.54, 0.54]} />
            <meshStandardMaterial color="#231F1D" roughness={0.3} metalness={0.75} />
          </mesh>
          <mesh position={[0, 0.28, 0]}>
            <boxGeometry args={[0.86, 0.04, 0.48]} />
            <meshStandardMaterial color="#C59B6D" roughness={0.25} metalness={0.85} />
          </mesh>
          {/* Two Group Heads */}
          <mesh position={[-0.2, -0.05, 0.28]}>
            <cylinderGeometry args={[0.075, 0.065, 0.14, 20]} />
            <meshStandardMaterial color="#C59B6D" roughness={0.25} metalness={0.9} />
          </mesh>
          <mesh position={[0.2, -0.05, 0.28]}>
            <cylinderGeometry args={[0.075, 0.065, 0.14, 20]} />
            <meshStandardMaterial color="#C59B6D" roughness={0.25} metalness={0.9} />
          </mesh>
        </group>

        {/* Burr Grinder & Bean Hopper */}
        <group position={[-0.52, 1.14, -0.04]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.14, 0.18, 0.44, 24]} />
            <meshStandardMaterial color="#1E1B18" roughness={0.35} metalness={0.65} />
          </mesh>
          <mesh position={[0, 0.36, 0]}>
            <cylinderGeometry args={[0.16, 0.07, 0.26, 24]} />
            <meshPhysicalMaterial color="#3A2214" transmission={0.3} transparent opacity={0.82} />
          </mesh>
        </group>

        {/* Pastry Cloche Display */}
        <group position={[-1.25, 0.94, 0.1]}>
          <mesh>
            <cylinderGeometry args={[0.26, 0.26, 0.04, 28]} />
            <meshStandardMaterial color="#8A5E3B" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <sphereGeometry args={[0.23, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshPhysicalMaterial color="#FFFFFF" transmission={0.7} transparent opacity={0.38} roughness={0.05} />
          </mesh>
        </group>

        {/* Warm Brass Pendant Lights */}
        {[-1.1, 0, 1.1].map((x, idx) => (
          <group key={idx} position={[x, 2.25, 0.1]}>
            <mesh position={[0, 0.4, 0]}>
              <cylinderGeometry args={[0.01, 0.01, 0.8, 8]} />
              <meshStandardMaterial color="#1F1A17" />
            </mesh>
            <mesh>
              <coneGeometry args={[0.18, 0.16, 24, 1, true]} />
              <meshStandardMaterial color="#C59B6D" roughness={0.3} metalness={0.85} side={THREE.DoubleSide} />
            </mesh>
          </group>
        ))}
      </group>

      <ContactShadows position={[0, -0.5, 0]} opacity={0.25} scale={8} blur={2} />
      <OrbitControls enablePan={false} enableZoom={false} maxPolarAngle={Math.PI / 2} />
    </>
  );
}

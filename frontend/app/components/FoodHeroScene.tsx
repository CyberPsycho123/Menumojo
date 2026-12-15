"use client";

import { Float } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { Suspense, useRef } from "react";
import type { JSX } from "react";
import * as THREE from "three";

function SesameSeeds(): JSX.Element {
  const seeds: [number, number, number, number][] = [
    [-0.43, 0.92, 0.12, -0.35], [-0.16, 1.05, 0.24, 0.4], [0.21, 1.03, 0.28, -0.2],
    [0.45, 0.88, 0.08, 0.55], [-0.55, 0.79, -0.08, 0.1], [-0.25, 0.89, -0.32, -0.4],
    [0.08, 1.08, -0.2, 0.3], [0.34, 0.97, -0.2, -0.45], [0.55, 0.77, -0.05, 0.1],
    [0, 0.96, 0.44, 0.15], [-0.43, 0.86, 0.36, 0.55], [0.23, 0.9, 0.38, -0.15],
  ];
  return <>
    {seeds.map(([x, y, z, rotation], index) => (
      <mesh key={index} position={[x, y, z]} rotation={[0.15, 0, rotation]} castShadow>
        <sphereGeometry args={[0.043, 10, 8]} />
        <meshStandardMaterial color="#f3ddae" roughness={0.72} />
      </mesh>
    ))}
  </>;
}

function Lettuce(): JSX.Element {
  return <>
    {Array.from({ length: 8 }, (_, index) => {
      const angle = (index / 8) * Math.PI * 2;
      const x = Math.cos(angle) * 0.68;
      const z = Math.sin(angle) * 0.68;
      return <mesh key={index} position={[x, 0.12 + (index % 2) * 0.035, z]} rotation={[0.15, -angle, 0.25]} scale={[0.47, 0.075, 0.23]} castShadow>
        <sphereGeometry args={[1, 20, 14]} />
        <meshStandardMaterial color={index % 2 ? "#74a348" : "#91b858"} roughness={0.88} />
      </mesh>;
    })}
  </>;
}

function Burger(): JSX.Element {
  const burgerRef = useRef<THREE.Group>(null);
  useFrame(({ pointer: cursor, clock }, delta) => {
    const burger = burgerRef.current;
    if (!burger) return;
    burger.rotation.y += delta * 0.12;
    burger.rotation.y += (cursor.x * 0.18 - burger.rotation.y) * delta * 0.45;
    burger.rotation.x += (-cursor.y * 0.055 - burger.rotation.x) * delta * 0.4;
    burger.position.y = Math.sin(clock.elapsedTime * 0.75) * 0.055;
  });

  return <group ref={burgerRef}>
    {/* Porcelain plate and its warm hand-painted rim */}
    <mesh position={[0, -0.66, 0]} receiveShadow castShadow>
      <cylinderGeometry args={[1.34, 1.27, 0.13, 72]} />
      <meshStandardMaterial color="#f0e9dc" roughness={0.31} metalness={0.02} />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.585, 0]}>
      <torusGeometry args={[1.18, 0.025, 10, 80]} />
      <meshStandardMaterial color="#d6a665" roughness={0.45} metalness={0.16} />
    </mesh>
    <mesh position={[0, -0.34, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.76, 0.81, 0.31, 64]} />
      <meshStandardMaterial color="#d89143" roughness={0.75} />
    </mesh>
    {/* Griddled patty */}
    <mesh position={[0, -0.105, 0]} castShadow>
      <cylinderGeometry args={[0.83, 0.81, 0.24, 64]} />
      <meshStandardMaterial color="#603625" roughness={0.92} />
    </mesh>
    <mesh position={[0, 0.025, 0]} castShadow>
      <cylinderGeometry args={[0.84, 0.82, 0.07, 64]} />
      <meshStandardMaterial color="#39251d" roughness={0.98} />
    </mesh>
    <Lettuce />
    {/* Tomato slices */}
    {[-0.33, 0.28].map((x, index) => <mesh key={index} position={[x, 0.205, index ? -0.12 : 0.12]} rotation={[0.05, 0, index ? -0.07 : 0.06]} castShadow>
      <cylinderGeometry args={[0.36, 0.35, 0.09, 40]} />
      <meshStandardMaterial color="#d74b38" roughness={0.49} />
    </mesh>)}
    <mesh position={[0.02, 0.29, 0]} rotation={[0.04, 0.12, 0.03]} scale={[1, 0.16, 0.82]} castShadow>
      <octahedronGeometry args={[0.91, 0]} />
      <meshStandardMaterial color="#efbd48" roughness={0.52} />
    </mesh>
    <mesh position={[0, 0.39, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.81, 0.79, 0.18, 64]} />
      <meshStandardMaterial color="#d99549" roughness={0.72} />
    </mesh>
    <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
      <sphereGeometry args={[0.81, 56, 36, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshStandardMaterial color="#e6a952" roughness={0.63} />
    </mesh>
    <SesameSeeds />
    {/* A few crisp fries tucked beside the stack */}
    {[-0.78, -0.63, 0.74].map((x, index) => <mesh key={index} position={[x, -0.47 + (index % 2) * 0.05, 0.5 - index * 0.18]} rotation={[0, 0.1, index === 1 ? -0.13 : 0.08]} castShadow>
      <boxGeometry args={[0.12, 0.52, 0.12]} />
      <meshStandardMaterial color="#edbd65" roughness={0.67} />
    </mesh>)}
  </group>;
}

function FloatingTomato({ position, scale }: { position: [number, number, number]; scale: number }): JSX.Element {
  return <Float speed={1.3} rotationIntensity={0.55} floatIntensity={0.5}>
    <group position={position} scale={scale}>
      <mesh castShadow>
        <sphereGeometry args={[0.34, 32, 24]} />
        <meshStandardMaterial color="#e65c43" roughness={0.36} />
      </mesh>
      <mesh position={[0, 0.31, 0]} rotation={[0.1, 0, 0]}>
        <coneGeometry args={[0.14, 0.2, 5]} />
        <meshStandardMaterial color="#6f9747" roughness={0.76} />
      </mesh>
    </group>
  </Float>;
}

function FloatingLeaf({ position, rotation }: { position: [number, number, number]; rotation: [number, number, number] }): JSX.Element {
  return <Float speed={1.1} rotationIntensity={0.8} floatIntensity={0.35}>
    <mesh position={position} rotation={rotation} scale={[0.22, 0.055, 0.62]} castShadow>
      <sphereGeometry args={[1, 24, 16]} />
      <meshStandardMaterial color="#89aa54" roughness={0.8} side={THREE.DoubleSide} />
    </mesh>
  </Float>;
}

function NeonOrbit({ radius, color, tilt, speed }: { radius: number; color: string; tilt: [number, number, number]; speed: number }): JSX.Element {
  const orbit = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    if (orbit.current) orbit.current.rotation.z += delta * speed;
  });
  return <mesh ref={orbit} position={[0, 0.12, -0.2]} rotation={tilt}>
    <torusGeometry args={[radius, 0.012, 8, 120]} />
    <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.7} roughness={0.25} metalness={0.55} transparent opacity={0.78} />
  </mesh>;
}

function Scene(): JSX.Element {
  return <>
    <ambientLight intensity={1.65} />
    <hemisphereLight args={["#f5f1ce", "#251d38", 1.35]} />
    <directionalLight position={[3.5, 5, 4]} intensity={3.8} color="#fff0cf" castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
    <pointLight position={[-3, 1.5, 1]} intensity={38} color="#ff674d" distance={8} />
    <pointLight position={[2, -1.5, -2]} intensity={26} color="#b08aff" distance={7} />
    <pointLight position={[0, 3, 1]} intensity={18} color="#d7fb64" distance={6} />
    <group scale={0.82}>
      <NeonOrbit radius={1.82} color="#d7fb64" tilt={[1.18, 0.2, -0.22]} speed={0.18} />
      <NeonOrbit radius={2.05} color="#ff674d" tilt={[0.38, 0.92, 0.44]} speed={-0.13} />
      <Burger />
      <FloatingTomato position={[-1.58, 0.78, 0.15]} scale={0.74} />
      <FloatingTomato position={[1.55, -0.08, -0.16]} scale={0.5} />
      <FloatingLeaf position={[1.55, 1.05, 0.2]} rotation={[0.25, 0.15, -0.6]} />
      <FloatingLeaf position={[-1.5, -0.63, 0.4]} rotation={[-0.35, 0.4, 0.8]} />
    </group>
  </>;
}

export default function FoodHeroScene(): JSX.Element {
  return <div className="absolute inset-0" aria-label="A floating three-dimensional burger with fresh ingredients" role="img">
    <Canvas
      dpr={[1, 1.2]}
      camera={{ position: [0, 0.48, 5.3], fov: 36 }}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
      fallback={<div className="grid h-full place-items-center text-xs text-white/60">A fresh favorite is on its way</div>}
    >
      <Suspense fallback={null}>
        <Scene />
      </Suspense>
    </Canvas>
  </div>;
}

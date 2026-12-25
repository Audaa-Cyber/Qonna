"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { Line2 } from "three/examples/jsm/lines/Line2.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { LineGeometry } from "three/examples/jsm/lines/LineGeometry.js";

export type GeometricOrbState = "idle" | "listening" | "processing" | "speaking";
export type GeometricOrbConfig = {
  numLines?: number; radius?: number; speed?: number; lineWidth?: number;
  color?: string; background?: string; squiggleAmount?: number;
  squiggleFrequency?: number; squiggleSpeed?: number; pointsPerLine?: number;
  enableZoom?: boolean; enablePan?: boolean; minDistance?: number; maxDistance?: number;
};

const defaults: Required<GeometricOrbConfig> = {
  numLines: 22, radius: 1.5, speed: 20, lineWidth: 2.2,
  color: "#c9d9b8", background: "#17271c", squiggleAmount: 0.045,
  squiggleFrequency: 4, squiggleSpeed: 2, pointsPerLine: 96,
  enableZoom: false, enablePan: false, minDistance: 2, maxDistance: 20,
};
const stateColors: Record<GeometricOrbState, string> = {
  idle: "#c9d9b8", listening: "#d9efa9", processing: "#b8c9ed", speaking: "#a9d6ff",
};

function LatitudeLines({ config, activityRef }: { config: Required<GeometricOrbConfig>; activityRef?: { current: number } }) {
  const groupRefs = useRef<(THREE.Group | null)[]>([]);
  const camDirRef = useRef(new THREE.Vector3());
  const { size } = useThree();
  const colorInt = useMemo(() => new THREE.Color(config.color).getHex(), [config.color]);
  const lineConstants = useMemo(
    () => Array.from({ length: config.numLines }, (_, i) => ({
      longitudeRotation: (i / config.numLines) * Math.PI,
      timeOffset: (i / config.numLines) * config.speed,
      cosR: Math.cos((i / config.numLines) * Math.PI),
      sinR: Math.sin((i / config.numLines) * Math.PI),
    })),
    [config.numLines, config.speed],
  );
  const materials = useMemo(
    () => Array.from({ length: config.numLines }, () => new LineMaterial({
      color: colorInt, linewidth: config.lineWidth, transparent: true, opacity: 1, vertexColors: true,
    })),
    [colorInt, config.numLines, config.lineWidth],
  );
  const geometries = useMemo(() => Array.from({ length: config.numLines }, () => new LineGeometry()), [config.numLines]);
  const lineObjects = useMemo(() => geometries.map((geometry, index) => new Line2(geometry, materials[index]!)), [geometries, materials]);

  useEffect(() => {
    for (const material of materials) material.resolution.set(size.width, size.height);
  }, [materials, size.width, size.height]);
  useEffect(() => () => {
    materials.forEach((material) => material.dispose());
    geometries.forEach((geometry) => geometry.dispose());
  }, [materials, geometries]);

  const vertexCount = config.pointsPerLine + 1;
  const positionBufferRef = useRef(new Float32Array(vertexCount * 3));
  const colorBufferRef = useRef(new Float32Array(vertexCount * 3));
  const baseColor = useMemo(() => new THREE.Color(config.color), [config.color]);

  useFrame((frame) => {
    if (positionBufferRef.current.length !== vertexCount * 3) positionBufferRef.current = new Float32Array(vertexCount * 3);
    if (colorBufferRef.current.length !== vertexCount * 3) colorBufferRef.current = new Float32Array(vertexCount * 3);
    const positionBuffer = positionBufferRef.current;
    const colorBuffer = colorBufferRef.current;
    const time = frame.clock.elapsedTime;
    const camDir = camDirRef.current.copy(frame.camera.position).normalize();
    const { r, g, b } = baseColor;
    const activity = Math.min(1, Math.max(0, activityRef?.current ?? 0));
    const squiggleAmount = config.squiggleAmount + activity * 0.07;
    const squiggleSpeed = config.squiggleSpeed + activity * 2.2;
    for (let lineIdx = 0; lineIdx < config.numLines; lineIdx++) {
      const group = groupRefs.current[lineIdx];
      const constants = lineConstants[lineIdx];
      const geometry = geometries[lineIdx];
      if (!group || !constants || !geometry) continue;
      const { timeOffset, longitudeRotation, cosR, sinR } = constants;
      const progress = ((time + timeOffset) % config.speed) / config.speed;
      const latitude = progress * Math.PI;
      const circleRadius = Math.sin(latitude) * config.radius;
      const yPosition = Math.cos(latitude) * config.radius;
      for (let i = 0; i < config.pointsPerLine; i++) {
        const angle = (i / config.pointsPerLine) * Math.PI * 2;
        const squiggle = Math.sin(angle * config.squiggleFrequency + time * squiggleSpeed + lineIdx * 0.5) * squiggleAmount;
        const radiusSquiggle = Math.cos(angle * config.squiggleFrequency * 1.3 + time * squiggleSpeed * 0.8) * squiggleAmount * 0.5;
        const displacedRadius = circleRadius + (squiggle + radiusSquiggle) * circleRadius;
        const ySquiggle = Math.sin(angle * config.squiggleFrequency * 0.7 + time * squiggleSpeed * 1.2) * squiggleAmount * 0.4;
        const x = Math.cos(angle) * displacedRadius;
        const y = yPosition + ySquiggle * circleRadius;
        const z = Math.sin(angle) * displacedRadius;
        const offset = i * 3;
        positionBuffer[offset] = x; positionBuffer[offset + 1] = y; positionBuffer[offset + 2] = z;
        const worldX = x * cosR + z * sinR;
        const worldZ = -x * sinR + z * cosR;
        const dot = worldX * camDir.x + y * camDir.y + worldZ * camDir.z;
        const opacity = ((dot / config.radius + 1) / 2) * 0.85 + 0.15;
        colorBuffer[offset] = r * opacity; colorBuffer[offset + 1] = g * opacity; colorBuffer[offset + 2] = b * opacity;
      }
      const last = config.pointsPerLine * 3;
      positionBuffer[last] = positionBuffer[0]!;
      positionBuffer[last + 1] = positionBuffer[1]!;
      positionBuffer[last + 2] = positionBuffer[2]!;
      colorBuffer[last] = colorBuffer[0]!;
      colorBuffer[last + 1] = colorBuffer[1]!;
      colorBuffer[last + 2] = colorBuffer[2]!;
      geometry.setPositions(positionBuffer);
      geometry.setColors(colorBuffer);
      group.rotation.y = longitudeRotation;
    }
  });

  return (
    <>
      {Array.from({ length: config.numLines }, (_, lineIdx) => {
        const line = lineObjects[lineIdx];
        if (!line) return null;
        return <group key={lineIdx} ref={(element) => { groupRefs.current[lineIdx] = element; }}>
          <primitive object={line} />
        </group>;
      })}
    </>
  );
}

export function GeometricOrb({
  config: configOverrides, className = "", state = "idle", activityRef,
}: {
  config?: GeometricOrbConfig; className?: string; state?: GeometricOrbState; activityRef?: { current: number };
}) {
  const config = useMemo(() => ({
    ...defaults, ...configOverrides,
    color: configOverrides?.color ?? stateColors[state],
    squiggleAmount: configOverrides?.squiggleAmount ?? (state === "speaking" ? 0.085 : state === "listening" ? 0.045 : state === "processing" ? 0.06 : defaults.squiggleAmount),
    squiggleSpeed: configOverrides?.squiggleSpeed ?? (state === "speaking" ? 4.8 : state === "listening" ? 2.8 : state === "processing" ? 2.8 : defaults.squiggleSpeed),
    speed: configOverrides?.speed ?? (state === "speaking" ? 12 : state === "listening" ? 16 : state === "processing" ? 18 : defaults.speed),
  }), [state, configOverrides]);

  return <div className={`geometric-orb-canvas ${className}`} style={{ background: "transparent" }} data-state={state} aria-hidden="true">
    <Canvas camera={{ position: [0, 0, 8], fov: 45 }} gl={{ antialias: true, alpha: true }} dpr={[1, 1.5]}>
      <LatitudeLines config={config} activityRef={activityRef} />
      <OrbitControls enablePan={config.enablePan} enableZoom={config.enableZoom} minDistance={config.minDistance} maxDistance={config.maxDistance} />
    </Canvas>
  </div>;
}
export default GeometricOrb;

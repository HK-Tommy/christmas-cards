import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { CardTheme } from '../types/card';
import type { CardTextureSet } from './cardTextures';

interface Envelope3DProps {
  textures: CardTextureSet;
  theme: CardTheme;
  stage: 'sealed' | 'opening' | 'done';
  openProgress: number; // 0 to 1 during opening
  reducedMotion: boolean;
  onOpenClick: () => void;
}

const ENV_W = 3.35;
const ENV_H = 2.28;
const ENV_D = 0.095;

export function Envelope3D({
  textures,
  theme,
  stage,
  openProgress,
  reducedMotion,
  onOpenClick,
}: Envelope3DProps) {
  const groupRef = useRef<THREE.Group>(null);
  const flapRef = useRef<THREE.Group>(null);
  const sealRef = useRef<THREE.Group>(null);
  const bowRef = useRef<THREE.Group>(null);
  const orbitMotesRef = useRef<THREE.Points>(null);
  const [hovered, setHovered] = useState(false);

  // Create sculpted triangular flap with softly rounded tip & real paper thickness
  const { flapGeo, flapRimGeo } = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-ENV_W / 2, 0);
    shape.lineTo(ENV_W / 2, 0);
    shape.quadraticCurveTo(ENV_W * 0.22, -0.58, 0.14, -1.04);
    shape.quadraticCurveTo(0, -1.16, -0.14, -1.04);
    shape.quadraticCurveTo(-ENV_W * 0.22, -0.58, -ENV_W / 2, 0);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.015,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
    });
    const rim = new THREE.EdgesGeometry(geo, 30);
    return { flapGeo: geo, flapRimGeo: rim };
  }, []);

  // Cute 3D Snowman silhouette embossed on the wax seal button
  const { snowmanBodyGeo, snowmanHatGeo, snowmanBrimGeo } = useMemo(() => {
    const body = new THREE.Shape();
    // Bottom snowball (radius 0.052 centered at y = -0.036) + upper snowball (radius 0.036 centered at y = 0.032)
    body.absarc(0, -0.036, 0.052, 0, Math.PI * 2, false);
    const head = new THREE.Shape();
    head.absarc(0, 0.032, 0.036, 0, Math.PI * 2, false);

    const extrudeOpts = {
      depth: 0.01,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.002,
      bevelSegments: 2,
    };

    const hat = new THREE.Shape();
    hat.moveTo(-0.022, 0.064);
    hat.lineTo(0.022, 0.064);
    hat.lineTo(0.018, 0.102);
    hat.lineTo(-0.018, 0.102);
    hat.closePath();

    const brim = new THREE.Shape();
    brim.moveTo(-0.036, 0.058);
    brim.lineTo(0.036, 0.058);
    brim.lineTo(0.036, 0.066);
    brim.lineTo(-0.036, 0.066);
    brim.closePath();

    return {
      snowmanBodyGeo: [
        new THREE.ExtrudeGeometry(body, extrudeOpts),
        new THREE.ExtrudeGeometry(head, extrudeOpts),
      ] as const,
      snowmanHatGeo: new THREE.ExtrudeGeometry(hat, extrudeOpts),
      snowmanBrimGeo: new THREE.ExtrudeGeometry(brim, extrudeOpts),
    };
  }, []);

  // Orbiting subtle golden dust motes around the sealed envelope
  const motePositions = useMemo(() => {
    const count = 28;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const rx = 2.05 + (i % 3) * 0.22;
      const ry = 1.38 + (i % 2) * 0.2;
      arr[i * 3] = Math.cos(a) * rx;
      arr[i * 3 + 1] = Math.sin(a) * ry;
      arr[i * 3 + 2] = Math.sin(a * 2) * 0.35;
    }
    return arr;
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    if (!groupRef.current) return;

    if (stage === 'sealed') {
      const targetRotY = state.pointer.x * 0.26;
      const targetRotX = -state.pointer.y * 0.18;
      const floatY = reducedMotion ? 0 : Math.sin(t * 1.35) * 0.055;
      const gentleRoll = reducedMotion ? 0 : Math.sin(t * 0.85) * 0.016;

      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetRotY, dt * 5);
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetRotX, dt * 5);
      groupRef.current.rotation.z = THREE.MathUtils.lerp(groupRef.current.rotation.z, gentleRoll, dt * 4);
      groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, floatY, dt * 5);
      groupRef.current.position.z = THREE.MathUtils.lerp(groupRef.current.position.z, hovered ? 0.18 : 0, dt * 6);
      groupRef.current.scale.setScalar(
        THREE.MathUtils.lerp(groupRef.current.scale.x, hovered ? 1.035 : 1.0, dt * 6),
      );
    } else if (stage === 'opening') {
      // Keep envelope steady & slightly angled back while card slides straight UP out of pocket.
      // Only descend smoothly after 0.68 once the card has completely cleared the pocket!
      const tiltOut = openProgress < 0.14 ? Math.sin((openProgress / 0.14) * Math.PI) * 0.06 : 0;
      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, 0, dt * 6);
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, 0.08 + tiltOut, dt * 6);
      groupRef.current.rotation.z = THREE.MathUtils.lerp(groupRef.current.rotation.z, 0, dt * 6);

      const dropPhase = Math.max(0, (openProgress - 0.68) / 0.32);
      const easedDrop = dropPhase * dropPhase;
      groupRef.current.position.y = -easedDrop * 3.8;
      groupRef.current.position.z = -easedDrop * 1.8;
      groupRef.current.scale.setScalar(1 - easedDrop * 0.22);
    }

    // Flap hinge animation (smoothly sweeps upward 168° BEFORE card slides up)
    if (flapRef.current) {
      const flapPhase = Math.min(1, openProgress / 0.38);
      const eased = 1 - Math.pow(1 - flapPhase, 3);
      flapRef.current.rotation.x = -eased * Math.PI * 0.94;
    }

    // Wax seal & ribbon bow release + lift off smoothly
    if (sealRef.current) {
      const sealPhase = Math.min(1, openProgress / 0.2);
      const easedSeal = 1 - Math.pow(1 - sealPhase, 2);
      sealRef.current.position.z = ENV_D / 2 + 0.036 + easedSeal * 0.34;
      sealRef.current.position.y = ENV_H / 2 - 1.05 + easedSeal * 0.12;
      sealRef.current.rotation.z = easedSeal * 0.35;
      sealRef.current.scale.setScalar(Math.max(0.001, 1 - easedSeal * 0.95));
      sealRef.current.visible = sealPhase < 0.96;
    }

    if (bowRef.current) {
      const bowPhase = Math.min(1, openProgress / 0.22);
      bowRef.current.scale.setScalar(Math.max(0.001, 0.84 * (1 - bowPhase)));
      bowRef.current.position.z = ENV_D / 2 + 0.024 + bowPhase * 0.18;
      bowRef.current.visible = bowPhase < 0.95;
    }

    if (orbitMotesRef.current && !reducedMotion) {
      orbitMotesRef.current.rotation.z = t * 0.14;
      const mat = orbitMotesRef.current.material as THREE.PointsMaterial;
      mat.opacity = stage === 'sealed' ? 0.55 + Math.sin(t * 2.1) * 0.18 : Math.max(0, 1 - openProgress * 2);
    }
  });

  if (stage === 'done') return null;

  return (
    <group
      ref={groupRef}
      onClick={(e) => {
        if (stage !== 'sealed') return;
        e.stopPropagation();
        onOpenClick();
      }}
      onPointerOver={() => {
        if (stage === 'sealed') {
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Subtle Golden Halo Motes Orbiting the Envelope */}
      <points ref={orbitMotesRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[motePositions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          color="#ffe39f"
          size={0.075}
          transparent
          opacity={0.6}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Envelope Back Wall */}
      <mesh position={[0, 0, -ENV_D / 2]} castShadow receiveShadow>
        <boxGeometry args={[ENV_W, ENV_H, 0.018]} />
        <meshStandardMaterial map={textures.envelopeBack} roughness={0.78} metalness={0.06} />
      </mesh>

      {/* Envelope Inner Patterned Gold Foil Liner */}
      <mesh position={[0, 0, -ENV_D / 2 + 0.012]}>
        <planeGeometry args={[ENV_W - 0.06, ENV_H - 0.06]} />
        <meshStandardMaterial map={textures.envelopeLiner} roughness={0.5} metalness={0.32} />
      </mesh>

      {/* Left, Right & Bottom Paper Gussets (real thickness) */}
      <mesh position={[-ENV_W / 2 + 0.01, 0, 0]} castShadow>
        <boxGeometry args={[0.022, ENV_H, ENV_D]} />
        <meshStandardMaterial color={theme.envelopeColor} roughness={0.8} />
      </mesh>
      <mesh position={[ENV_W / 2 - 0.01, 0, 0]} castShadow>
        <boxGeometry args={[0.022, ENV_H, ENV_D]} />
        <meshStandardMaterial color={theme.envelopeColor} roughness={0.8} />
      </mesh>
      <mesh position={[0, -ENV_H / 2 + 0.01, 0]} castShadow>
        <boxGeometry args={[ENV_W, 0.022, ENV_D]} />
        <meshStandardMaterial color={theme.envelopeColor} roughness={0.8} />
      </mesh>

      {/* Gold-trimmed outer edge accents */}
      <mesh position={[0, -ENV_H / 2 + 0.004, ENV_D / 2 + 0.005]}>
        <boxGeometry args={[ENV_W, 0.018, 0.008]} />
        <meshStandardMaterial color={theme.foilColor} roughness={0.3} metalness={0.72} />
      </mesh>

      {/* Envelope Front Wall with Recipient Name & Postal Stamp */}
      <mesh position={[0, 0, ENV_D / 2]} castShadow receiveShadow>
        <boxGeometry args={[ENV_W, ENV_H, 0.018]} />
        <meshStandardMaterial map={textures.envelopeFront} roughness={0.72} metalness={0.12} />
      </mesh>

      {/* Luxury Satin Ribbon Band (horizontal trim along upper third) */}
      <mesh position={[0, 0.14, ENV_D / 2 + 0.011]}>
        <boxGeometry args={[ENV_W + 0.012, 0.085, 0.009]} />
        <meshStandardMaterial color={theme.ribbonColor} roughness={0.28} metalness={0.65} />
      </mesh>

      {/* Hinged Sculpted Top Flap with Gold Rim & Inner Foil Liner */}
      <group ref={flapRef} position={[0, ENV_H / 2 - 0.004, ENV_D / 2 + 0.014]}>
        <mesh geometry={flapGeo} castShadow receiveShadow>
          <meshStandardMaterial color={theme.envelopeColor} roughness={0.72} metalness={0.08} />
        </mesh>
        {/* Crisp Gold Foil Trim on Flap Edge */}
        <lineSegments geometry={flapRimGeo}>
          <lineBasicMaterial color={theme.foilColor} transparent opacity={0.75} />
        </lineSegments>
        {/* Inner Flap Foil Pattern */}
        <mesh position={[0, -0.52, -0.002]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[ENV_W * 0.62, 0.64]} />
          <meshStandardMaterial map={textures.envelopeLiner} roughness={0.48} metalness={0.35} />
        </mesh>
      </group>

      {/* 3D Double-Loop Satin Bow behind the Snowman Wax Seal */}
      <group ref={bowRef} position={[0, ENV_H / 2 - 1.04, ENV_D / 2 + 0.024]} scale={0.84}>
        {/* Outer satin loops */}
        <mesh position={[-0.28, 0.05, 0]} rotation={[0.12, 0.18, 0.36]} scale={[1.25, 0.72, 1]}>
          <torusGeometry args={[0.16, 0.036, 12, 28]} />
          <meshStandardMaterial color={theme.ribbonColor} roughness={0.26} metalness={0.6} />
        </mesh>
        <mesh position={[0.28, 0.05, 0]} rotation={[0.12, -0.18, -0.36]} scale={[1.25, 0.72, 1]}>
          <torusGeometry args={[0.16, 0.036, 12, 28]} />
          <meshStandardMaterial color={theme.ribbonColor} roughness={0.26} metalness={0.6} />
        </mesh>
        {/* Inner smaller loops for fullness */}
        <mesh position={[-0.17, 0.02, 0.01]} rotation={[0, 0.15, 0.18]} scale={[1.1, 0.62, 1]}>
          <torusGeometry args={[0.12, 0.026, 10, 22]} />
          <meshStandardMaterial color={theme.foilColor} roughness={0.24} metalness={0.72} />
        </mesh>
        <mesh position={[0.17, 0.02, 0.01]} rotation={[0, -0.15, -0.18]} scale={[1.1, 0.62, 1]}>
          <torusGeometry args={[0.12, 0.026, 10, 22]} />
          <meshStandardMaterial color={theme.foilColor} roughness={0.24} metalness={0.72} />
        </mesh>
        {/* Hanging satin ribbon tails */}
        <mesh position={[-0.13, -0.22, -0.004]} rotation={[0, 0, -0.28]}>
          <boxGeometry args={[0.075, 0.34, 0.01]} />
          <meshStandardMaterial color={theme.ribbonColor} roughness={0.28} metalness={0.58} />
        </mesh>
        <mesh position={[0.13, -0.22, -0.004]} rotation={[0, 0, 0.28]}>
          <boxGeometry args={[0.075, 0.34, 0.01]} />
          <meshStandardMaterial color={theme.ribbonColor} roughness={0.28} metalness={0.58} />
        </mesh>
      </group>

      {/* Refined Smaller Glossy 3D Wax Seal with Gold Bevel & Cute Snowman Emblem */}
      <group ref={sealRef} position={[0, ENV_H / 2 - 1.04, ENV_D / 2 + 0.036]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.165, 0.185, 0.034, 36]} />
          <meshStandardMaterial color={theme.waxSealColor} roughness={0.26} metalness={0.22} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.017]}>
          <torusGeometry args={[0.125, 0.015, 14, 36]} />
          <meshStandardMaterial color={theme.foilColor} roughness={0.22} metalness={0.82} />
        </mesh>
        {/* Embossed 3D Snowman inside the seal */}
        <group position={[0, -0.006, 0.013]}>
          <mesh geometry={snowmanBodyGeo[0]}>
            <meshStandardMaterial color="#fffaf0" roughness={0.35} metalness={0.15} />
          </mesh>
          <mesh geometry={snowmanBodyGeo[1]}>
            <meshStandardMaterial color="#fffaf0" roughness={0.35} metalness={0.15} />
          </mesh>
          {/* Little scarf band */}
          <mesh position={[0, 0.002, 0.009]}>
            <boxGeometry args={[0.056, 0.014, 0.008]} />
            <meshStandardMaterial color={theme.foilColor} roughness={0.25} metalness={0.75} />
          </mesh>
          {/* Snowman top hat */}
          <mesh geometry={snowmanBrimGeo}>
            <meshStandardMaterial color={theme.foilColor} roughness={0.22} metalness={0.82} />
          </mesh>
          <mesh geometry={snowmanHatGeo}>
            <meshStandardMaterial color={theme.foilColor} roughness={0.22} metalness={0.82} />
          </mesh>
          {/* Tiny carrot nose */}
          <mesh position={[0.016, 0.032, 0.014]} rotation={[0, 0, -Math.PI / 2]}>
            <coneGeometry args={[0.006, 0.018, 8]} />
            <meshStandardMaterial color="#e07a38" roughness={0.4} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

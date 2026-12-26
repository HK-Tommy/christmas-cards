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
const SEAL_Y = ENV_H / 2 - 1;
const SEAL_SCALE = 0.68;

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
  const sealGlintRef = useRef<THREE.Group>(null);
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

    // Lift the seal away as the flap opens
    if (sealRef.current) {
      const sealPhase = Math.min(1, openProgress / 0.2);
      const easedSeal = 1 - Math.pow(1 - sealPhase, 2);
      sealRef.current.position.z = ENV_D / 2 + 0.036 + easedSeal * 0.34;
      sealRef.current.position.y = SEAL_Y + easedSeal * 0.12;
      sealRef.current.rotation.z = easedSeal * 0.35;
      const restingScale = hovered ? 0.74 : SEAL_SCALE;
      const targetScale = Math.max(0.001, restingScale * (1 - easedSeal * 0.95));
      sealRef.current.scale.setScalar(
        THREE.MathUtils.lerp(sealRef.current.scale.x, targetScale, dt * 14),
      );
      sealRef.current.visible = sealPhase < 0.96;
    }

    if (sealGlintRef.current) {
      sealGlintRef.current.rotation.z = reducedMotion ? Math.PI / 5 : t * 1.25;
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

      {/* Enamel seal button with a raised gold rim and engraved studs */}
      <group ref={sealRef} position={[0, SEAL_Y, ENV_D / 2 + 0.036]} scale={SEAL_SCALE}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.219, 0.232, 0.042, 64]} />
          <meshStandardMaterial color="#976032" roughness={0.34} metalness={0.56} />
        </mesh>
        <mesh position={[0, 0, 0.025]} rotation={[-Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.19, 0.21, 0.024, 64]} />
          <meshPhysicalMaterial color={theme.waxSealColor} roughness={0.29} clearcoat={0.82} />
        </mesh>
        <mesh position={[0, 0, 0.028]}>
          <torusGeometry args={[0.213, 0.011, 12, 64]} />
          <meshStandardMaterial color={theme.foilColor} emissive={theme.foilColor} emissiveIntensity={0.18} roughness={0.27} metalness={0.55} />
        </mesh>
        <mesh position={[0, 0, 0.038]}>
          <torusGeometry args={[0.156, 0.003, 8, 64]} />
          <meshBasicMaterial color={theme.foilColor} transparent opacity={0.7} />
        </mesh>
        {Array.from({ length: 16 }, (_, index) => {
          const angle = (index / 16) * Math.PI * 2;
          return (
            <mesh
              key={index}
              position={[Math.cos(angle) * 0.176, Math.sin(angle) * 0.176, 0.039]}
              rotation={[0, 0, angle + Math.PI / 4]}
            >
              <boxGeometry args={[0.01, 0.01, 0.006]} />
              <meshStandardMaterial color={theme.foilColor} emissive={theme.foilColor} emissiveIntensity={0.24} metalness={0.48} />
            </mesh>
          );
        })}
        <group ref={sealGlintRef} position={[0, 0, 0.042]}>
          <mesh>
            <torusGeometry args={[0.213, 0.0035, 8, 20, Math.PI / 3]} />
            <meshBasicMaterial color="#fff4ce" toneMapped={false} />
          </mesh>
        </group>
        {/* Embossed 3D Snowman inside the seal */}
        <group position={[0, -0.006, 0.038]} scale={0.816}>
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

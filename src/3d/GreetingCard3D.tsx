import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import type { CardTheme, PageViewMode } from '../types/card';
import type { CardTextureSet } from './cardTextures';

interface GreetingCard3DProps {
  textures: CardTextureSet;
  theme: CardTheme;
  stage: 'sealed' | 'opening' | 'presenting' | 'opened';
  openProgress: number; // 0..1 during envelope opening
  isCardOpen: boolean;
  pageViewMode: PageViewMode;
  reducedMotion: boolean;
  onCardClick: () => void;
  onSelectPage: (mode: PageViewMode) => void;
}

export const CARD_W = 1.95;
export const CARD_H = 2.73;
const LEAF_THICKNESS = 0.018;

export function GreetingCard3D({
  textures,
  theme,
  stage,
  openProgress,
  isCardOpen,
  pageViewMode,
  reducedMotion,
  onCardClick,
  onSelectPage,
}: GreetingCard3DProps) {
  const rootRef = useRef<THREE.Group>(null);
  const leftLeafRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!rootRef.current || !leftLeafRef.current) return;

    if (stage === 'sealed') {
      rootRef.current.position.set(0, 0, 0);
      rootRef.current.rotation.set(0, 0, Math.PI / 2);
      rootRef.current.scale.setScalar(0.74);
      leftLeafRef.current.rotation.y = 0;
      return;
    }

    if (stage === 'opening') {
      // Strictly phased, physically accurate extraction — ZERO clipping with envelope walls!
      // 0.00..0.40: Wax seal & flap open while card stays neatly inside pocket at z = 0
      // 0.40..0.72: Card slides STRAIGHT UP out of pocket (z stays 0 between front/back walls)
      // 0.72..1.00: Card is completely above envelope, so it moves forward, rotates upright & centers
      if (openProgress < 0.4) {
        rootRef.current.position.set(0, -0.05, 0);
        rootRef.current.rotation.set(0, 0, Math.PI / 2);
        rootRef.current.scale.setScalar(0.72);
      } else if (openProgress < 0.72) {
        const upT = (openProgress - 0.4) / 0.32;
        const easedUp = 1 - Math.pow(1 - upT, 2.5);
        const y = THREE.MathUtils.lerp(-0.05, 2.35, easedUp);
        rootRef.current.position.set(0, y, 0);
        rootRef.current.rotation.set(0, 0, Math.PI / 2);
        rootRef.current.scale.setScalar(0.72);
      } else {
        const presentT = Math.min(1, (openProgress - 0.72) / 0.28);
        const easedPresent = 1 - Math.pow(1 - presentT, 3);
        const y = THREE.MathUtils.lerp(2.35, 0, easedPresent);
        const z = THREE.MathUtils.lerp(0, 0.35, easedPresent);
        const rotZ = THREE.MathUtils.lerp(Math.PI / 2, 0, easedPresent);
        const scale = THREE.MathUtils.lerp(0.72, 1.0, easedPresent);
        rootRef.current.position.set(0, y, z);
        rootRef.current.rotation.set(0, 0, rotZ);
        rootRef.current.scale.setScalar(scale);
      }
      leftLeafRef.current.rotation.y = 0;
      return;
    }

    // Presenting or Opened: smooth hinge + gentle floating + zoomed page focus
    const speed = reducedMotion ? 16 : 6;
    const targetOpenAngle = isCardOpen ? -Math.PI * 0.9 : 0;
    leftLeafRef.current.rotation.y = THREE.MathUtils.lerp(
      leftLeafRef.current.rotation.y,
      targetOpenAngle,
      dt * speed,
    );

    let targetX = 0;
    let targetZ = 0;
    let targetScale = 1.0;

    if (isCardOpen) {
      if (pageViewMode === 'both') {
        targetX = CARD_W * 0.48;
        targetZ = 0;
        targetScale = 0.92;
      } else if (pageViewMode === 'left') {
        // Center the hinged left keepsake page cleanly at z = 0
        targetX = CARD_W * 0.98;
        targetZ = 0;
        targetScale = 1.0;
      } else {
        // Center the right personal-message page cleanly at z = 0
        targetX = 0;
        targetZ = 0;
        targetScale = 1.0;
      }
    }

    const floatY = reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 1.1) * (isCardOpen ? 0.008 : 0.02);

    rootRef.current.position.x = THREE.MathUtils.lerp(rootRef.current.position.x, targetX, dt * speed);
    rootRef.current.position.y = THREE.MathUtils.lerp(rootRef.current.position.y, floatY, dt * 4);
    rootRef.current.position.z = THREE.MathUtils.lerp(rootRef.current.position.z, targetZ, dt * speed);
    rootRef.current.rotation.z = THREE.MathUtils.lerp(rootRef.current.rotation.z, 0, dt * 6);
    rootRef.current.scale.setScalar(THREE.MathUtils.lerp(rootRef.current.scale.x, targetScale, dt * speed));
  });

  if (stage === 'sealed') {
    return null;
  }

  return (
    <group
      ref={rootRef}
      onPointerOver={() => {
        if (stage === 'presenting') {
          document.body.style.cursor = 'pointer';
        }
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* RIGHT LEAF (Static base: Inside Right on front, Card Back on back) */}
      <group position={[0, 0, -LEAF_THICKNESS / 2 - 0.004]}>
        {/* Solid cotton-paper core */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[CARD_W, CARD_H, LEAF_THICKNESS]} />
          <meshStandardMaterial color={theme.insidePaperBg} roughness={0.82} />
        </mesh>

        {/* Inside Right Face (+Z) — Greeting, message, Tommy Lam signature, date */}
        <mesh
          position={[0, 0, LEAF_THICKNESS / 2 + 0.0018]}
          receiveShadow
          onClick={(e) => {
            if (stage !== 'opened') return;
            e.stopPropagation();
            onSelectPage(pageViewMode === 'right' ? 'both' : 'right');
          }}
        >
          <planeGeometry args={[CARD_W, CARD_H]} />
          <meshStandardMaterial
            map={textures.cardInsideRight}
            roughness={0.92}
            metalness={0.0}
          />
        </mesh>

        {/* Outer Back Cover (-Z) — "From Tommy" & date */}
        <mesh position={[0, 0, -LEAF_THICKNESS / 2 - 0.0018]} rotation={[0, Math.PI, 0]} castShadow>
          <planeGeometry args={[CARD_W, CARD_H]} />
          <meshStandardMaterial
            map={textures.cardBack}
            roughness={0.62}
            metalness={0.14}
          />
        </mesh>
      </group>

      {/* LEFT LEAF (Hinged at spine x = -CARD_W / 2) */}
      <group ref={leftLeafRef} position={[-CARD_W / 2, 0, LEAF_THICKNESS / 2 + 0.006]}>
        <group position={[CARD_W / 2, 0, 0]}>
          {/* Solid cotton-paper core */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[CARD_W, CARD_H, LEAF_THICKNESS]} />
            <meshStandardMaterial color={theme.coverBg} roughness={0.78} />
          </mesh>

          {/* Front Cover (+Z) — "Merry Christmas!" */}
          <mesh
            position={[0, 0, LEAF_THICKNESS / 2 + 0.0018]}
            castShadow
            onClick={(e) => {
              if (stage === 'opening') return;
              e.stopPropagation();
              onCardClick();
            }}
          >
            <planeGeometry args={[CARD_W, CARD_H]} />
            <meshStandardMaterial
              map={textures.cardCover}
              roughness={0.52}
              metalness={0.22}
            />
          </mesh>

          {/* Inside Left Face (-Z) — Keepsake Holiday Illustration */}
          <mesh
            position={[0, 0, -LEAF_THICKNESS / 2 - 0.0018]}
            rotation={[0, Math.PI, 0]}
            receiveShadow
            onClick={(e) => {
              if (stage !== 'opened') return;
              e.stopPropagation();
              onSelectPage(pageViewMode === 'left' ? 'both' : 'left');
            }}
          >
            <planeGeometry args={[CARD_W, CARD_H]} />
            <meshStandardMaterial
              map={textures.cardInsideLeft}
              roughness={0.85}
              metalness={0.02}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
}

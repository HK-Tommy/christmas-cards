import { OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import React, { Component, useEffect, useRef, useState } from 'react';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { CardStage, CardTheme, DecryptedCardPayload, PageViewMode } from '../types/card';
import { createCardTextureSet, type CardTextureSet } from './cardTextures';
import { Envelope3D } from './Envelope3D';
import { GreetingCard3D } from './GreetingCard3D';
import { WinterAtmosphere } from './WinterAtmosphere';

interface SceneCanvasProps {
  payload: DecryptedCardPayload;
  theme: CardTheme;
  stage: CardStage;
  isCardOpen: boolean;
  pageViewMode: PageViewMode;
  resetSignal: number;
  reducedMotion: boolean;
  lowPower: boolean;
  onStartOpen: () => void;
  onOpenComplete: () => void;
  onToggleCardOpen: () => void;
  onSelectPage: (mode: PageViewMode) => void;
  onWebGLFallback: () => void;
}

class WebGLErrorBoundary extends Component<
  { onError: () => void; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { onError: () => void; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch(): void {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

function SceneDirector({
  payload,
  theme,
  stage,
  isCardOpen,
  pageViewMode,
  resetSignal,
  reducedMotion,
  lowPower,
  onStartOpen,
  onOpenComplete,
  onToggleCardOpen,
  onSelectPage,
}: Omit<SceneCanvasProps, 'onWebGLFallback'>) {
  const [textures, setTextures] = useState<CardTextureSet | null>(null);
  const [openProgress, setOpenProgress] = useState(0);
  const openProgressRef = useRef(0);
  const completedRef = useRef(false);
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera, size } = useThree();
  const desiredCamZRef = useRef(5.0);
  const desiredTargetYRef = useRef(0);
  const isTransitioningCamRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    let created: CardTextureSet | null = null;
    createCardTextureSet(payload, theme).then((tex) => {
      if (cancelled) {
        tex.dispose();
        return;
      }
      created = tex;
      setTextures(tex);
    });
    return () => {
      cancelled = true;
      if (created) created.dispose();
    };
  }, [payload, theme]);

  // Compute ideal camera distance for every stage & viewport (phone, tablet, desktop)
  // and trigger a smooth animated glide instead of an abrupt snap!
  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    const fovRad = (42 * Math.PI) / 180;
    const tanHalfFov = Math.tan(fovRad / 2);

    const fitDistance = (objW: number, objH: number, pad = 1.24) => {
      const distByH = (objH * pad) / (2 * tanHalfFov);
      const distByW = (objW * pad) / (2 * tanHalfFov * Math.max(0.32, aspect));
      return Math.max(distByH, distByW);
    };

    let baseZ: number;
    let targetY = 0;

    if (stage === 'sealed' || stage === 'opening') {
      baseZ = fitDistance(3.65, 2.75, 1.24);
    } else if (isCardOpen && pageViewMode === 'both') {
      baseZ = fitDistance(3.85, 2.75, 1.18);
    } else if (isCardOpen) {
      baseZ = fitDistance(1.95, 2.73, 1.12);
      targetY = -0.02;
    } else {
      baseZ = fitDistance(2.05, 2.9, 1.2);
    }

    baseZ = Math.min(14, Math.max(3.4, baseZ));
    desiredCamZRef.current = baseZ;
    desiredTargetYRef.current = targetY;

    // On initial mount (sealed), snap immediately so the envelope appears framed on frame 1;
    // for all subsequent transitions, glide smoothly in useFrame!
    if (stage === 'sealed' && resetSignal === 0) {
      camera.position.set(0, targetY, baseZ);
      camera.lookAt(0, targetY, 0);
      if (controlsRef.current) {
        controlsRef.current.target.set(0, targetY, 0);
        controlsRef.current.update();
      }
      isTransitioningCamRef.current = false;
    } else {
      isTransitioningCamRef.current = true;
    }
  }, [camera, size.width, size.height, resetSignal, stage, isCardOpen, pageViewMode]);

  useEffect(() => {
    if (stage === 'sealed') {
      openProgressRef.current = 0;
      completedRef.current = false;
      setOpenProgress(0);
    }
  }, [stage]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    if (isTransitioningCamRef.current) {
      const lerpSpeed = reducedMotion ? 16 : 3.2; // silky cinematic glide-zoom
      const ty = desiredTargetYRef.current;
      const tz = desiredCamZRef.current;

      camera.position.x += (0 - camera.position.x) * Math.min(1, dt * lerpSpeed);
      camera.position.y += (ty - camera.position.y) * Math.min(1, dt * lerpSpeed);
      camera.position.z += (tz - camera.position.z) * Math.min(1, dt * lerpSpeed);

      if (controlsRef.current) {
        controlsRef.current.target.x += (0 - controlsRef.current.target.x) * Math.min(1, dt * lerpSpeed);
        controlsRef.current.target.y += (ty - controlsRef.current.target.y) * Math.min(1, dt * lerpSpeed);
        controlsRef.current.target.z += (0 - controlsRef.current.target.z) * Math.min(1, dt * lerpSpeed);
        controlsRef.current.update();
      } else {
        camera.lookAt(0, ty, 0);
      }

      const distSq =
        camera.position.x * camera.position.x +
        (camera.position.y - ty) * (camera.position.y - ty) +
        (camera.position.z - tz) * (camera.position.z - tz);
      if (distSq < 0.0005) {
        isTransitioningCamRef.current = false;
      }
    }

    if (stage === 'opening') {
      const speed = reducedMotion ? 2.5 : 0.44;
      openProgressRef.current = Math.min(1, openProgressRef.current + dt * speed);
      setOpenProgress(openProgressRef.current);
      if (openProgressRef.current >= 1 && !completedRef.current) {
        completedRef.current = true;
        onOpenComplete();
      }
    }
  });

  if (!textures) return null;

  const canOrbit = stage === 'presenting' || stage === 'opened';

  return (
    <>
      <ambientLight intensity={0.78} color="#fff7eb" />
      <directionalLight
        position={[3.5, 5.5, 5.5]}
        intensity={1.5}
        color="#fff2dc"
        castShadow={!lowPower}
        shadow-mapSize={[1024, 1024]}
      />
      <pointLight position={[-4, 2, 3]} intensity={0.72} color="#a9c8ff" />
      <pointLight position={[3, -2, 3.5]} intensity={0.62} color="#ffd488" />

      <WinterAtmosphere
        accentColor={theme.ambientGlow}
        reducedMotion={reducedMotion}
        lowPower={lowPower}
        burstActive={stage === 'opening'}
      />

      <Envelope3D
        textures={textures}
        theme={theme}
        stage={stage === 'sealed' ? 'sealed' : stage === 'opening' ? 'opening' : 'done'}
        openProgress={openProgress}
        reducedMotion={reducedMotion}
        onOpenClick={onStartOpen}
      />

      <GreetingCard3D
        textures={textures}
        theme={theme}
        stage={stage}
        openProgress={openProgress}
        isCardOpen={isCardOpen}
        pageViewMode={pageViewMode}
        reducedMotion={reducedMotion}
        onCardClick={onToggleCardOpen}
        onSelectPage={onSelectPage}
      />

      <OrbitControls
        ref={controlsRef}
        enabled={canOrbit}
        enablePan={false}
        enableDamping
        dampingFactor={0.07}
        minDistance={2.4}
        maxDistance={15.0}
        onStart={() => {
          isTransitioningCamRef.current = false;
        }}
      />
    </>
  );
}

export function isWebGLSupported(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

export function SceneCanvas(props: SceneCanvasProps) {
  return (
    <WebGLErrorBoundary onError={props.onWebGLFallback}>
      <Canvas
        shadows={!props.lowPower}
        dpr={props.lowPower ? [1, 1.5] : [1, 2]}
        camera={{ position: [0, 0.12, 4.6], fov: 42, near: 0.1, far: 50 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            props.onWebGLFallback();
          });
        }}
        style={{ width: '100%', height: '100%', touchAction: 'none' }}
      >
        <SceneDirector {...props} />
      </Canvas>
    </WebGLErrorBoundary>
  );
}

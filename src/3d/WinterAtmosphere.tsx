import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';

interface WinterAtmosphereProps {
  accentColor: string;
  reducedMotion: boolean;
  lowPower: boolean;
  burstActive: boolean;
}

function createSoftCircleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.32, 'rgba(255, 255, 255, 0.72)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createStarTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(32, 32);
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 30);
  grad.addColorStop(0, 'rgba(255, 248, 220, 1)');
  grad.addColorStop(0.35, 'rgba(255, 220, 140, 0.6)');
  grad.addColorStop(1, 'rgba(255, 210, 110, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 252, 238, 0.95)';
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.lineTo(3, -3);
  ctx.lineTo(24, 0);
  ctx.lineTo(3, 3);
  ctx.lineTo(0, 24);
  ctx.lineTo(-3, 3);
  ctx.lineTo(-24, 0);
  ctx.lineTo(-3, -3);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function WinterAtmosphere({
  accentColor,
  reducedMotion,
  lowPower,
  burstActive,
}: WinterAtmosphereProps) {
  const snowRef = useRef<THREE.Points>(null);
  const goldRef = useRef<THREE.Points>(null);
  const starRef = useRef<THREE.Points>(null);
  const burstRef = useRef<THREE.Points>(null);
  const fairyLightsRef = useRef<THREE.Group>(null);
  const burstProgress = useRef(0);

  const circleTex = useMemo(() => createSoftCircleTexture(), []);
  const starTex = useMemo(() => createStarTexture(), []);

  const snowCount = lowPower ? 100 : 240;
  const goldCount = lowPower ? 36 : 85;
  const starCount = lowPower ? 18 : 42;
  const burstCount = lowPower ? 45 : 95;

  const snowData = useMemo(() => {
    const positions = new Float32Array(snowCount * 3);
    const speeds = new Float32Array(snowCount);
    for (let i = 0; i < snowCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 20;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 13;
      positions[i * 3 + 2] = -1.2 - Math.random() * 9;
      speeds[i] = 0.28 + Math.random() * 0.52;
    }
    return { positions, speeds };
  }, [snowCount]);

  const goldData = useMemo(() => {
    const positions = new Float32Array(goldCount * 3);
    const phases = new Float32Array(goldCount);
    for (let i = 0; i < goldCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 15;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 10;
      positions[i * 3 + 2] = -1.0 - Math.random() * 6.5;
      phases[i] = Math.random() * Math.PI * 2;
    }
    return { positions, phases };
  }, [goldCount]);

  const starData = useMemo(() => {
    const positions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 14;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 8.5;
      positions[i * 3 + 2] = -1.5 - Math.random() * 5;
    }
    return { positions };
  }, [starCount]);

  const burstData = useMemo(() => {
    const positions = new Float32Array(burstCount * 3);
    const velocities = new Float32Array(burstCount * 3);
    for (let i = 0; i < burstCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.0 + Math.random() * 2.6;
      positions[i * 3] = 0;
      positions[i * 3 + 1] = 0.3;
      positions[i * 3 + 2] = 0.2;
      velocities[i * 3] = Math.cos(angle) * speed;
      velocities[i * 3 + 1] = (Math.random() * 0.95 + 0.25) * speed;
      velocities[i * 3 + 2] = (Math.random() - 0.15) * 1.6;
    }
    return { positions, velocities };
  }, [burstCount]);

  // Warm fairy string lights draped gracefully along the upper background
  const fairyLights = useMemo(() => {
    const items: Array<{ x: number; y: number; z: number; color: string; phase: number }> = [];
    const colors = ['#ffe5a3', '#ffd27f', '#fff3d6', '#f7b97e'];
    const count = 17;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const x = (t - 0.5) * 13.5;
      const sag = Math.sin(t * Math.PI) * 0.95;
      const y = 3.6 - sag;
      items.push({
        x,
        y,
        z: -3.2,
        color: colors[i % colors.length],
        phase: i * 0.7,
      });
    }
    return items;
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const elapsed = state.clock.elapsedTime;

    if (!reducedMotion && snowRef.current) {
      const attr = snowRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < snowCount; i++) {
        arr[i * 3 + 1] -= snowData.speeds[i] * dt;
        arr[i * 3] += Math.sin(elapsed * 0.65 + i) * 0.003;
        if (arr[i * 3 + 1] < -6.5) {
          arr[i * 3 + 1] = 6.5;
          arr[i * 3] = (Math.random() - 0.5) * 20;
        }
      }
      attr.needsUpdate = true;
    }

    if (!reducedMotion && goldRef.current) {
      const attr = goldRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < goldCount; i++) {
        arr[i * 3 + 1] += Math.sin(elapsed * 0.95 + goldData.phases[i]) * 0.0022;
      }
      attr.needsUpdate = true;
    }

    if (!reducedMotion && starRef.current) {
      const mat = starRef.current.material as THREE.PointsMaterial;
      mat.opacity = 0.55 + Math.sin(elapsed * 1.8) * 0.2;
    }

    if (!reducedMotion && fairyLightsRef.current) {
      fairyLightsRef.current.children.forEach((child, idx) => {
        const light = fairyLights[idx];
        if (!light) return;
        const pulse = 0.85 + Math.sin(elapsed * 2.1 + light.phase) * 0.22;
        child.scale.setScalar(pulse);
      });
    }

    if (burstRef.current) {
      if (burstActive) {
        burstProgress.current = Math.min(1, burstProgress.current + dt * 0.65);
        const attr = burstRef.current.geometry.attributes.position as THREE.BufferAttribute;
        const arr = attr.array as Float32Array;
        const t = burstProgress.current;
        for (let i = 0; i < burstCount; i++) {
          arr[i * 3] = burstData.velocities[i * 3] * t;
          arr[i * 3 + 1] = 0.35 + burstData.velocities[i * 3 + 1] * t - 0.65 * t * t;
          arr[i * 3 + 2] = 0.25 + burstData.velocities[i * 3 + 2] * t;
        }
        attr.needsUpdate = true;
        const mat = burstRef.current.material as THREE.PointsMaterial;
        mat.opacity = Math.max(0, 1 - t);
      } else {
        burstProgress.current = 0;
        const mat = burstRef.current.material as THREE.PointsMaterial;
        mat.opacity = 0;
      }
    }
  });

  return (
    <group>
      {/* Ambient radial glow backdrop plane */}
      <mesh position={[0, 0, -6.5]}>
        <planeGeometry args={[28, 18]} />
        <meshBasicMaterial color={accentColor} transparent opacity={0.26} />
      </mesh>

      {/* Draped Warm Christmas Fairy Lights */}
      <group ref={fairyLightsRef}>
        {fairyLights.map((fl, idx) => (
          <mesh key={idx} position={[fl.x, fl.y, fl.z]}>
            <sphereGeometry args={[0.075, 12, 12]} />
            <meshBasicMaterial color={fl.color} transparent opacity={0.85} />
          </mesh>
        ))}
      </group>

      {/* Drifting Snowflakes */}
      <points ref={snowRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[snowData.positions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={circleTex}
          color="#f4f8ff"
          size={0.13}
          transparent
          opacity={0.8}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Golden Bokeh Fairy Dust */}
      <points ref={goldRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[goldData.positions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={circleTex}
          color="#f5d484"
          size={0.22}
          transparent
          opacity={0.46}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Twinkling 4-Point Christmas Stars */}
      <points ref={starRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[starData.positions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={starTex}
          color="#ffebc0"
          size={0.34}
          transparent
          opacity={0.65}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Golden Sparkle Burst on Envelope Open */}
      <points ref={burstRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[burstData.positions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={starTex}
          color="#ffe39f"
          size={0.28}
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}

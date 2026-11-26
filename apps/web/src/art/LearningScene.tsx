import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Line, RoundedBox } from '@react-three/drei';
import { useEffect, useMemo, useRef } from 'react';
import type { ThreeElements } from '@react-three/fiber';
import type { ArtVariant, SkillPoint } from './types';

type Point = [number, number, number];
type GroupRef = Extract<
  NonNullable<ThreeElements['group']['ref']>,
  { current: unknown }
>['current'];

function Solid({
  size,
  position,
  color,
  radius = 0.035,
}: {
  size: Point;
  position: Point;
  color: string;
  radius?: number;
}) {
  return (
    <RoundedBox args={size} position={position} radius={radius} smoothness={2}>
      <meshStandardMaterial color={color} roughness={0.47} metalness={0.07} />
    </RoundedBox>
  );
}

function Book({
  level,
  turn,
  color,
  bookmark = false,
}: {
  level: number;
  turn: number;
  color: string;
  bookmark?: boolean;
}) {
  const width = 2.4,
    depth = 1.57;
  return (
    <group position={[0, level, 0]} rotation={[0, turn, 0]}>
      <Solid size={[width, 0.065, depth]} position={[0, -0.105, 0]} color={color} radius={0.025} />
      <Solid size={[width - 0.072, 0.18, depth - 0.055]} position={[0, 0, 0]} color="#ebdef4" />
      <Solid size={[width, 0.065, depth]} position={[0, 0.106, 0]} color={color} radius={0.025} />
      <Solid size={[0.115, 0.26, depth]} position={[-width / 2 + 0.04, 0, 0]} color={color} />
      {[-0.052, -0.013, 0.031, 0.059].map((y) => (
        <Line
          key={y}
          points={[
            [-1.095, y, depth / 2 - 0.023],
            [width / 2 - 0.069, y, depth / 2 - 0.023],
            [width / 2 - 0.034, y, depth / 2 - 0.055],
            [width / 2 - 0.034, y, -depth / 2 + 0.09],
          ]}
          color="#bfb0cc"
          lineWidth={0.55}
        />
      ))}
      <Line
        points={[
          [-1.01, 0.141, -0.64],
          [1.05, 0.141, -0.64],
          [1.05, 0.141, 0.64],
          [-1.01, 0.141, 0.64],
          [-1.01, 0.141, -0.64],
        ]}
        color="#ead6ff"
        lineWidth={1}
      />
      {bookmark && (
        <group>
          <Line
            points={[
              [0, 0.144, -0.24],
              [0.09, 0.144, -0.06],
              [0.28, 0.144, 0],
              [0.09, 0.144, 0.06],
              [0, 0.144, 0.24],
              [-0.09, 0.144, 0.06],
              [-0.28, 0.144, 0],
              [-0.09, 0.144, -0.06],
              [0, 0.144, -0.24],
            ]}
            color="#fff0ff"
            lineWidth={2.2}
          />
          <Solid
            size={[0.19, 0.016, 0.31]}
            position={[0.57, 0.066, 0.68]}
            color="#5ff5d2"
            radius={0.005}
          />
          <Solid
            size={[0.19, 0.32, 0.023]}
            position={[0.57, -0.08, 0.826]}
            color="#52e6c6"
            radius={0.006}
          />
        </group>
      )}
    </group>
  );
}

function Satellite({
  at,
  radius = 0.055,
  mint = false,
}: {
  at: Point;
  radius?: number;
  mint?: boolean;
}) {
  return (
    <mesh position={at}>
      <sphereGeometry args={[radius, 20, 14]} />
      <meshStandardMaterial color={mint ? '#74f1cd' : '#ccacff'} roughness={0.3} metalness={0.15} />
    </mesh>
  );
}

function Orbit({ radius, tilt, mint = false }: { radius: number; tilt: Point; mint?: boolean }) {
  const points = useMemo(
    () =>
      Array.from({ length: 97 }, (_, i): Point => {
        const theta = (i * Math.PI) / 48;
        return [Math.cos(theta) * radius, 0, Math.sin(theta) * radius * 0.78];
      }),
    [radius],
  );
  return (
    <group rotation={tilt}>
      <Line
        points={points}
        color={mint ? '#68dfcb' : '#ad99de'}
        transparent
        opacity={mint ? 0.32 : 0.48}
        lineWidth={0.9}
      />
      <Satellite at={points[mint ? 9 : 67]!} mint={mint} radius={0.087} />
      <Satellite at={points[mint ? 56 : 25]!} mint={!mint} />
    </group>
  );
}

type ModelProps = {
  variant: ArtVariant;
  skills: SkillPoint[];
  selected: number;
  onSelect: (value: number) => void;
};

function Emblem({ variant, skills, selected, onSelect }: ModelProps) {
  if (variant === 'hero')
    return (
      <group>
        <Book level={-0.55} turn={-0.19} color="#9975ce" />
        <Book level={-0.09} turn={0.12} color="#ba98ed" />
        <Book level={0.43} turn={-0.08} color="#c6a0f5" bookmark />
      </group>
    );
  if (variant === 'certificate')
    return (
      <group rotation={[-0.14, 0.35, -0.12]}>
        <Solid size={[2.4, 1.62, 0.13]} position={[0, 0, 0]} color="#d5baff" />
        {[0.44, 0.22, 0.04, -0.3].map((y, i) => (
          <Solid
            key={y}
            size={[i === 3 ? 0.52 : 1.4 - i * 0.12, 0.033, 0.018]}
            position={[-0.17, y, 0.075]}
            color="#8c70ad"
            radius={0.004}
          />
        ))}
        <mesh position={[0.66, -0.35, 0.12]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.22, 0.22, 0.07, 16]} />
          <meshStandardMaterial color="#65e6cc" />
        </mesh>
      </group>
    );
  if (variant === 'skills') {
    const count = Math.min(8, skills.length || 6);
    return (
      <group rotation={[0, 0.42, 0]}>
        <Satellite at={[0, 0, 0]} radius={0.29} />
        {Array.from({ length: count }, (_, i) => {
          const a = (i * 2 * Math.PI) / count;
          const at: Point = [1.2 * Math.cos(a), Math.sin(a) * 0.89, Math.sin(a * 2) * 0.34];
          return (
            <group
              key={i}
              onClick={(event) => {
                event.stopPropagation();
                onSelect(i);
              }}
            >
              <Line points={[[0, 0, 0], at]} color="#ab91d9" lineWidth={1.5} />
              <Satellite
                at={at}
                mint={i % 2 === 0}
                radius={
                  (skills.length > 0 && i === selected ? 0.16 : 0.08) +
                  Math.max(0, Math.min(100, skills[i]?.score ?? 50)) * 0.0014
                }
              />
            </group>
          );
        })}
      </group>
    );
  }
  if (variant === 'achievement')
    return (
      <group rotation={[0.02, 0.48, -0.07]}>
        <group rotation={[0, 0, -0.28]}>
          <Solid size={[0.34, 0.78, 0.09]} position={[-0.1, -0.65, -0.075]} color="#a085de" />
        </group>
        <group rotation={[0, 0, 0.28]}>
          <Solid size={[0.34, 0.78, 0.09]} position={[0.1, -0.65, -0.075]} color="#997bcb" />
        </group>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.12, 0]}>
          <cylinderGeometry args={[0.76, 0.76, 0.2, 8]} />
          <meshStandardMaterial color="#c4a4f4" roughness={0.35} metalness={0.3} />
        </mesh>
        <mesh position={[0, 0.12, 0.14]}>
          <octahedronGeometry args={[0.39]} />
          <meshStandardMaterial color="#81f2cf" roughness={0.23} metalness={0.2} />
        </mesh>
      </group>
    );
  return (
    <group>
      <Satellite at={[0, 0, 0]} radius={0.75} />
      <Orbit radius={1.05} tilt={[0.5, 0, 0.47]} mint />
      <mesh position={[0.27, 0.17, 0.65]}>
        <octahedronGeometry args={[0.26]} />
        <meshStandardMaterial color="#e7fffb" emissive="#548d8d" emissiveIntensity={0.4} />
      </mesh>
    </group>
  );
}

function Sculpture(props: ModelProps) {
  const group = useRef<GroupRef>(null);
  const { viewport } = useThree();
  const scale = Math.min(viewport.width / 4.75, viewport.height / 3.4);
  useFrame(({ clock, pointer }, dt) => {
    if (!group.current) return;
    const t = clock.elapsedTime;
    const ease = Math.min(1, dt * 3);
    group.current.position.y = Math.sin(t * 0.55) * 0.05;
    group.current.rotation.y +=
      (pointer.x * 0.19 + Math.sin(t * 0.24) * 0.055 - group.current.rotation.y) * ease;
    group.current.rotation.x += (-pointer.y * 0.095 - group.current.rotation.x) * ease;
  });
  return (
    <group ref={group} scale={scale}>
      <Orbit radius={2.08} tilt={[-0.17, 0, 0.34]} />
      <Orbit radius={2.14} tilt={[0.23, 0.14, -0.37]} mint />
      <Emblem {...props} />
    </group>
  );
}

function SceneReady({ ready, lost }: { ready: () => void; lost: () => void }) {
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener('webglcontextlost', lost);
    ready();
    return () => canvas.removeEventListener('webglcontextlost', lost);
  }, [gl, lost, ready]);
  return null;
}

export default function LearningScene({
  variant,
  skills,
  selected,
  onSelect,
  active,
  ready,
  lost,
}: ModelProps & { active: boolean; ready: () => void; lost: () => void }) {
  return (
    <Canvas
      camera={{ position: [4.1, 3.1, 6.3], fov: 32 }}
      dpr={[1, 1.4]}
      frameloop={active ? 'always' : 'never'}
      gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
    >
      <hemisphereLight args={['#fff1ff', '#7e73ad', 1.85]} />
      <directionalLight position={[-3, 6, 4]} intensity={2.8} color="#fff3ff" />
      <directionalLight position={[3, 2, -4]} intensity={3} color="#95f6e8" />
      <Sculpture variant={variant} skills={skills} selected={selected} onSelect={onSelect} />
      <SceneReady ready={ready} lost={lost} />
    </Canvas>
  );
}

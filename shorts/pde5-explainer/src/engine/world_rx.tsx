import React, {useMemo} from 'react';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {Txt, useFontReady} from './stage3d';
import {Bill, QMark, Rig, Stars, wcue} from './world3d';
import {Word, clamp, eob} from './ui';

/**
 * The "online prescription road" world: one road, one flying camera. A laptop with the question, three checkpoint arches
 * (questionnaire, licensed provider, licensed pharmacy) and a red shortcut that falls apart. Everything is an ILLUSTRATION;
 * every object changes on the spoken word that names it.
 */
type V3 = [number, number, number];
const ease = (x: number) => { const c = clamp(x); return c * c * (3 - 2 * c); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

const KEYS: Record<string, string> = {
  semaglutide: 'semaglutide', online: 'online', yes: 'yes', three: 'three', checkpoints: 'checkpoints', first: 'first', questionnaire: 'questionnaire',
  history: 'history', medicines: 'medicines', second: 'second', licensed: 'licensed', reviews: 'reviews', no: 'no', third: 'third', prescribed: 'prescribed#2',
  pharmacy: 'pharmacy', fills: 'fills', site: 'site', skips: 'skips', before: 'before', walk: 'walk',
};
type Cu = Record<string, number>;
const cuesOf = (words: Word[]): Cu => {
  const out: Cu = {}; let prev = 0.3;
  for (const [k, v] of Object.entries(KEYS)) { let t = wcue(words, v); if (!Number.isFinite(t)) t = prev + 0.6; out[k] = Math.max(t, prev + 0.05); prev = out[k]; }
  return out;
};

const Z1 = -13, Z2 = -26, Z3 = -39, Z4 = -52;

type Key = {t: number; az: number; el: number; d: number; look: V3};
const keysOf = (c: Cu): Key[] => {
  const k: Key[] = [
    {t: 0, az: -0.45, el: 0.18, d: 10.5, look: [0, 2.2, 0]},
    {t: c.semaglutide, az: 0.1, el: 0.14, d: 11, look: [0, 2.5, 0]},
    {t: c.online, az: 0.45, el: 0.2, d: 11.5, look: [0, 2.3, 0]},
    {t: c.yes, az: 0.3, el: 0.45, d: 22, look: [0, 1.5, -12]},
    {t: c.checkpoints, az: -0.3, el: 0.4, d: 26, look: [0, 1.5, -20]},
    {t: c.first, az: -0.28, el: 0.18, d: 18, look: [0, 2.8, Z1]},
    {t: c.history, az: 0.2, el: 0.14, d: 16, look: [0, 2.6, Z1]},
    {t: c.medicines, az: 0.42, el: 0.22, d: 16.5, look: [0, 2.5, Z1]},
    {t: c.second, az: -0.32, el: 0.18, d: 18, look: [0, 2.8, Z2]},
    {t: c.reviews, az: 0.22, el: 0.12, d: 15.5, look: [0, 2.6, Z2]},
    {t: c.no, az: 0.02, el: 0.1, d: 15, look: [0, 2.5, Z2]},
    {t: c.third, az: -0.38, el: 0.22, d: 19, look: [0, 2.8, Z3]},
    {t: c.pharmacy, az: 0.12, el: 0.16, d: 20, look: [0, 2.6, Z3]},
    {t: c.fills, az: 0.4, el: 0.18, d: 19, look: [0, 2.4, Z3]},
    {t: c.site, az: -0.25, el: 0.4, d: 17, look: [0, 1.8, Z4]},
    {t: c.before, az: 0.3, el: 0.28, d: 16, look: [0, 2.3, Z4]},
    {t: c.walk, az: 0.1, el: 0.34, d: 18.5, look: [0, 1.8, Z4]},
    {t: c.walk + 3, az: -0.3, el: 0.42, d: 21, look: [0, 1.5, Z4]},
  ];
  for (let i = 1; i < k.length; i++) k[i].t = Math.max(k[i].t, k[i - 1].t + 0.35);
  return k;
};
const camAt = (keys: Key[], tg: number) => {
  let i = 0; while (i < keys.length - 2 && tg >= keys[i + 1].t) i++;
  const a = keys[i], b = keys[i + 1], k = ease((tg - a.t) / Math.max(0.3, Math.min(1.4, b.t - a.t)));
  const az = lerp(a.az, b.az, k) + Math.sin(tg * 0.6) * 0.07, el = lerp(a.el, b.el, k), d = lerp(a.d, b.d, k);
  const look: V3 = [lerp(a.look[0], b.look[0], k), lerp(a.look[1], b.look[1], k), lerp(a.look[2], b.look[2], k)];
  const pos: V3 = [look[0] + d * Math.cos(el) * Math.sin(az), look[1] + d * Math.sin(el), look[2] + d * Math.cos(el) * Math.cos(az)];
  return {pos, look};
};

const Box: React.FC<{p: V3; s: V3; color: string; glow?: number; r?: V3; o?: number}> = ({p, s, color, glow = 0.1, r = [0, 0, 0], o = 1}) => (
  <mesh position={p} rotation={r}><boxGeometry args={s} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} roughness={0.4} metalness={0.2} transparent={o < 1} opacity={o} /></mesh>
);
type SP = {tg: number; c: Cu; C: Record<string, string>; cam: V3; ready: boolean};

const Arch: React.FC<SP & {z: number; at: number; label: string}> = ({z, at, label, tg, c, C, cam, ready}) => {
  const rise = ease((tg - c.checkpoints + 0.7 + z * 0.012) / 0.9), lit = ease((tg - at) / 0.4);
  const col = lit > 0.5 ? C.honey : C.honeyDeep;
  return (
    <group position={[0, -6 * (1 - Math.max(rise, ease((tg - c.yes) / 0.8))), z - 1.6]}>
      {[-3, 3].map((x) => <Box key={x} p={[x, 2.2, 0]} s={[0.45, 4.4, 0.45]} color={col} glow={0.15 + lit * 0.55} />)}
      <Box p={[0, 4.6, 0]} s={[6.5, 0.5, 0.5]} color={col} glow={0.15 + lit * 0.55} />
      <Bill text={label} at={[0, 5.35, 0]} cam={[cam[0], cam[1], cam[2] - z + 1.6]} w={4.2} h={0.8} s={0.001 + eob((tg - at) / 0.4)} ready={ready} />
    </group>
  );
};

const Laptop: React.FC<SP> = ({tg, c, C, cam, ready}) => (
  <group position={[0, 0.2, 0]}>
    <group rotation={[0, Math.sin(tg * 0.9) * 0.22, 0]}>
      <Box p={[0, 0.5, 0.9]} s={[3.8, 0.18, 2.3]} color="#c9ced6" />
      {Array.from({length: 24}, (_, i) => <Box key={i} p={[-1.5 + (i % 8) * 0.43, 0.62, 0.4 + Math.floor(i / 8) * 0.42]} s={[0.32, 0.07, 0.3]} color="#3a3f49" />)}
      <group position={[0, 0.55, -0.2]} rotation={[-0.14, 0, 0]}>
        <Box p={[0, 1.35, 0]} s={[3.8, 2.6, 0.16]} color="#c9ced6" />
        <Box p={[0, 1.35, 0.1]} s={[3.5, 2.3, 0.05]} color="#0f2430" glow={0.5} />
        <group position={[0, 1.35, 0.55]}><QMark C={C} spin={tg * 1.7} s={1.05 + 0.25 * Math.exp(-Math.max(0, tg - c.online) * 2) * (tg >= c.online ? 1 : 0)} /></group>
      </group>
    </group>
    <Bill text="Semaglutide" at={[0, 4.1, 0]} cam={cam} w={3} h={0.75} s={0.001 + eob((tg - c.semaglutide) / 0.4)} color={C.honeyLight} ready={ready} />
    {[0, 1].map((i) => { const q = (tg * 0.5 + i * 0.5) % 1; return <mesh key={i} position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={1.5 + q * 2.4}><ringGeometry args={[0.95, 1, 48]} /><meshBasicMaterial color={C.honey} transparent opacity={(1 - q) * 0.55} side={THREE.DoubleSide} /></mesh>; })}
  </group>
);

const Clipboard: React.FC<SP> = ({tg, c, C, cam, ready}) => {
  const rows = [c.questionnaire, c.history, c.medicines];
  return (
    <group position={[0, 0, Z1]}>
      <group position={[0, 2.2, 0]} rotation={[0, Math.sin(tg * 1.1) * 0.35, 0]}>
        <Box p={[0, 0, -0.1]} s={[2.9, 3.7, 0.2]} color={C.honeyDeep} />
        <Box p={[0, -0.1, 0.05]} s={[2.5, 3.2, 0.1]} color="#f7f3e8" glow={0.2} />
        <Box p={[0, 1.8, 0.15]} s={[1, 0.4, 0.25]} color="#c9ced6" />
        {rows.map((at, i) => {
          const k = eob((tg - at) / 0.4);
          return (
            <group key={i} position={[0, 0.8 - i * 0.95, 0.18]}>
              <Box p={[-0.8, 0, 0]} s={[0.45, 0.45, 0.08]} color="#2a2d34" />
              <Box p={[0.35, 0.1, 0]} s={[1.3, 0.13, 0.06]} color="#9aa1ac" />
              <Box p={[0.15, -0.14, 0]} s={[0.9, 0.1, 0.06]} color="#b9bfc8" />
              {k > 0.02 && <group position={[-0.78, 0.04, 0.16]} scale={k}><Box p={[-0.11, -0.05, 0]} s={[0.12, 0.3, 0.1]} r={[0, 0, 0.75]} color="#2fbf71" glow={0.7} /><Box p={[0.11, 0.05, 0]} s={[0.12, 0.55, 0.1]} r={[0, 0, -0.65]} color="#2fbf71" glow={0.7} /></group>}
            </group>
          );
        })}
      </group>
      {tg >= c.medicines && [0, 1, 2].map((i) => { const a = tg * 1.4 + i * 2.1; return <mesh key={i} position={[Math.cos(a) * 2.2, 1.4 + i * 0.6, Math.sin(a) * 2.2]} rotation={[a, 0, a]} scale={eob((tg - c.medicines - i * 0.1) / 0.4)}><capsuleGeometry args={[0.2, 0.45, 8, 16]} /><meshStandardMaterial color={i % 2 ? C.cream : C.honeyLight} roughness={0.25} metalness={0.2} /></mesh>; })}
      <Bill text="History and medicines" at={[0, 4.05, 0.8]} cam={[cam[0], cam[1], cam[2] - Z1]} s={0.001 + eob((tg - c.history) / 0.4)} ready={ready} />
    </group>
  );
};

const Provider: React.FC<SP> = ({tg, c, C, cam, ready}) => {
  const open = ease((tg - c.reviews) / 0.6) * (1 - ease((tg - c.no + 0.15) / 0.35));
  const no = eob((tg - c.no) / 0.4);
  const scan = Math.sin((tg - c.reviews) * 3);
  return (
    <group position={[0, 0, Z2]}>
      <group position={[-1.3, 0, -0.3]} rotation={[0, 0.35 + Math.sin(tg * 0.8) * 0.15, 0]}>
        <mesh position={[0, 1.25, 0]}><capsuleGeometry args={[0.6, 1.2, 10, 24]} /><meshStandardMaterial color="#f7f9fc" roughness={0.45} /></mesh>
        <mesh position={[0, 2.85, 0]}><sphereGeometry args={[0.48, 28, 28]} /><meshStandardMaterial color={C.cream} roughness={0.5} /></mesh>
        <mesh position={[0, 1.75, 0.45]} rotation={[0.35, 0, 0]}><torusGeometry args={[0.36, 0.06, 10, 32]} /><meshStandardMaterial color="#2a2d34" /></mesh>
      </group>
      {tg >= c.reviews - 0.2 && (
        <group position={[0.8 + scan * 0.45, 2.3, 0.5]} scale={eob((tg - c.reviews + 0.2) / 0.4)}>
          <mesh><torusGeometry args={[0.6, 0.1, 16, 48]} /><meshStandardMaterial color={C.honey} emissive={C.honey} emissiveIntensity={0.5} metalness={0.6} /></mesh>
          <mesh><circleGeometry args={[0.56, 40]} /><meshStandardMaterial color="#cfeeff" transparent opacity={0.3} side={THREE.DoubleSide} /></mesh>
          <mesh position={[0.62, -0.62, 0]} rotation={[0, 0, 0.78]}><cylinderGeometry args={[0.1, 0.1, 0.8, 14]} /><meshStandardMaterial color={C.honeyDeep} /></mesh>
        </group>
      )}
      <group position={[2.6, 1.1, 1]} rotation={[0, 0, -open * 1.35]}>
        {Array.from({length: 7}, (_, i) => <Box key={i} p={[-0.35 - i * 0.6, 0, 0]} s={[0.6, 0.26, 0.26]} color={i % 2 ? '#ffffff' : '#e5484d'} glow={0.15 + no * 0.4} />)}
      </group>
      <Box p={[2.75, 0.55, 1]} s={[0.35, 1.2, 0.35]} color="#8d949f" />
      <Bill text="Can say no" at={[0, 3.9, 0.8]} cam={[cam[0], cam[1], cam[2] - Z2]} w={2.8} h={0.75} s={0.001 + no} color="#ffd0ca" ready={ready} />
    </group>
  );
};

const Pharmacy: React.FC<SP> = ({tg, c, C, cam, ready}) => {
  const up = ease((tg - c.third + 0.2) / 0.9), fill = ease((tg - c.fills) / 1.1);
  return (
    <group position={[0, 0, Z3]}>
      <group position={[0, -5 * (1 - up), -1.4]}>
        <Box p={[0, 1.4, 0]} s={[4.4, 2.8, 1.6]} color="#e9e4d6" />
        <mesh position={[0, 3.45, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[3.2, 1.3, 4]} /><meshStandardMaterial color={C.honeyDeep} roughness={0.5} /></mesh>
        <Box p={[0, 0.75, 0.82]} s={[1, 1.5, 0.1]} color="#2a2d34" />
        {[-1.45, 1.45].map((x) => <Box key={x} p={[x, 1.6, 0.82]} s={[0.8, 0.8, 0.1]} color="#9fe0ff" glow={0.6} />)}
        <group position={[0, 2.55, 0.9]}><Box p={[0, 0, 0]} s={[0.2, 0.65, 0.1]} color="#2fbf71" glow={0.9} /><Box p={[0, 0, 0]} s={[0.65, 0.2, 0.1]} color="#2fbf71" glow={0.9} /></group>
      </group>
      <group position={[0, 2.35 + Math.sin(tg * 1.6) * 0.12, 0.7]} rotation={[0, tg * 1.1, 0]} scale={eob((tg - c.prescribed) / 0.45)}>
        <mesh><cylinderGeometry args={[0.55, 0.55, 1.3, 32, 1, true]} /><meshPhysicalMaterial color="#e3f6ff" transparent opacity={0.3} clearcoat={1} roughness={0.05} side={THREE.DoubleSide} depthWrite={false} /></mesh>
        <mesh position={[0, -0.62 + fill * 0.45, 0]} scale={[1, 0.05 + fill * 0.95, 1]}><cylinderGeometry args={[0.48, 0.48, 0.9, 28]} /><meshStandardMaterial color={C.honey} emissive={C.honey} emissiveIntensity={0.35} /></mesh>
        <mesh position={[0, 0.8, 0]}><cylinderGeometry args={[0.36, 0.36, 0.3, 24]} /><meshStandardMaterial color="#c9ced6" metalness={0.9} roughness={0.25} /></mesh>
      </group>
      <Bill text="Only if prescribed" at={[0, 3.95, 0.2]} cam={[cam[0], cam[1], cam[2] - Z3]} w={3.5} s={0.001 + eob((tg - c.prescribed) / 0.4)} ready={ready} />
    </group>
  );
};

const Shortcut: React.FC<SP> = ({tg, c, C, cam, ready}) => {
  const show = ease((tg - c.site + 0.4) / 0.7), fall = clamp((tg - c.walk) / 1.4);
  const rcam: V3 = [cam[0], cam[1], cam[2] - Z4];
  return (
    <group position={[0, 0, Z4]} scale={Math.max(0.001, show)}>
      {Array.from({length: 18}, (_, i) => {
        const col = i % 6, row = Math.floor(i / 6), f = clamp(fall * 2 - ((i * 7) % 18) / 18);
        return <Box key={i} p={[-2.5 + col, 0.25 - f * f * 6, -1.2 + row * 1.2]} s={[0.92, 0.28, 1.1]} r={[f * (i % 3), f, f * (i % 5) * 0.4]} color="#e5484d" glow={0.25 + 0.2 * Math.sin(tg * 5 + i)} />;
      })}
      <group position={[0, 2.5 - fall * 3.5, 0]} rotation={[0, Math.sin(tg * 2) * 0.5, fall]} scale={eob((tg - c.skips) / 0.4)}>
        <mesh><octahedronGeometry args={[1.05, 0]} /><meshStandardMaterial color="#ffb020" emissive="#ff6a00" emissiveIntensity={0.45} flatShading /></mesh>
        {Array.from({length: 5}, (_, i) => <Txt key={i} text="!" w={1} h={1.4} pos={[0, 0, 1.1 - i * 0.04]} color={i === 0 ? '#ffffff' : '#7a1810'} bg={null} ready={ready} />)}
      </group>
      <Bill text="No prescription needed?" at={[0, 4.3, 0]} cam={rcam} w={4.6} h={0.75} s={0.001 + eob((tg - c.skips) / 0.4) * (1 - ease((tg - c.before) / 0.3))} color="#ffd0ca" ready={ready} />
      <Bill text="Yes before any review?" at={[0, 4.3, 0]} cam={rcam} w={4.4} h={0.75} s={0.001 + eob((tg - c.before) / 0.4) * (1 - ease((tg - c.walk) / 0.3))} color="#ffd0ca" ready={ready} />
      <Bill text="Walk away" at={[0, 4.3, 0]} cam={rcam} w={3} h={0.85} s={0.001 + eob((tg - c.walk) / 0.4)} color={C.honeyLight} ready={ready} />
    </group>
  );
};

/** A finished stop shrinks away once the camera moves on, so it never stands between the camera and the next one. */
const Stop: React.FC<{z: number; until: number; tg: number; children: React.ReactNode}> = ({z, until, tg, children}) => {
  const k = 1 - ease((tg - until + 0.15) / 0.45);
  if (k <= 0.01) return null;
  return <group position={[0, 0, z]} scale={k}><group position={[0, 0, -z]}>{children}</group></group>;
};

export const RxPathWorld: React.FC<{w: number; h: number; dy: number; tg: number; words: Word[]; C: Record<string, string>}> = ({w, h, dy, tg, words, C}) => {
  const ready = useFontReady();
  const c = useMemo(() => cuesOf(words), [words]);
  const keys = useMemo(() => keysOf(c), [c]);
  const {pos, look} = camAt(keys, tg);
  const sp = {tg, c, C, cam: pos, ready};
  return (
    <ThreeCanvas width={Math.round(w)} height={Math.round(h)} camera={{fov: 52, position: [0, 4, 10], near: 0.1, far: 100}} gl={{antialias: true, alpha: false}}>
      <color attach="background" args={[C.ink]} />
      <fog attach="fog" args={[C.ink, 24, 70]} />
      <Rig pos={pos} look={look} dy={dy} W={Math.round(w)} H={Math.round(h)} />
      <ambientLight intensity={0.8} />
      <directionalLight position={[6, 10, 7]} intensity={2.3} color="#fff4e0" />
      <pointLight position={[0, 8, Z2]} intensity={90} color={C.honey} />
      <pointLight position={[-8, 4, 2]} intensity={60} color={C.cream} />
      <group position={[0, 0, -22]}><Stars color={C.honeyLight} /></group>
      <gridHelper args={[130, 90, C.honeyDeep, '#2a2f3a']} position={[0, -0.02, -26]} />
      <Box p={[0, -0.12, -26]} s={[4.6, 0.12, 62]} color="#232833" />
      {Array.from({length: 40}, (_, i) => { const run = (tg * 0.8) % 1.5; return <Box key={i} p={[0, -0.03, 3 - i * 1.5 - run]} s={[0.16, 0.04, 0.7]} color={C.honey} glow={0.6} />; })}
      <Stop z={0} until={c.first} tg={tg}><Laptop {...sp} /></Stop>
      <Stop z={Z1} until={c.second} tg={tg}><Arch {...sp} z={Z1} at={c.first} label="1. Health questionnaire" /><Clipboard {...sp} /></Stop>
      <Stop z={Z2} until={c.third} tg={tg}><Arch {...sp} z={Z2} at={c.second} label="2. Licensed provider" /><Provider {...sp} /></Stop>
      <Stop z={Z3} until={c.site} tg={tg}><Arch {...sp} z={Z3} at={c.third} label="3. Licensed pharmacy" /><Pharmacy {...sp} /></Stop>
      <Shortcut {...sp} />
    </ThreeCanvas>
  );
};

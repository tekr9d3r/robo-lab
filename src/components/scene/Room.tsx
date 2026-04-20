'use client'
// Testing lab room — 7m × 7m × 2.8m interior.
// Open on the front face (+Z) so the camera can see in.
// Robot starts at origin (center of room).

const W = 7     // width  (X)
const D = 7     // depth  (Z, extends from -3.5 to +3.5)
const H = 2.8   // height (Y)
const HW = W / 2
const HD = D / 2

const FLOOR_COLOR   = '#e8ecf4'
const WALL_COLOR    = '#f4f6fa'
const CEILING_COLOR = '#f8f9fc'
const LINE_COLOR    = '#c8d0e0'
const ACCENT_COLOR  = '#1e3a8a'

// Thin edge strip used for floor/ceiling borders and wall bases
function Strip({ position, rotation, args }: {
  position: [number, number, number]
  rotation?: [number, number, number]
  args: [number, number, number]
}) {
  return (
    <mesh position={position} rotation={rotation ?? [0, 0, 0]}>
      <boxGeometry args={args} />
      <meshStandardMaterial color={LINE_COLOR} metalness={0.1} roughness={0.8} />
    </mesh>
  )
}

export function Room() {
  return (
    <group>
      {/* ── FLOOR — solid box so arm can't clip through a zero-thickness plane ── */}
      <mesh position={[0, -0.05, 0]} receiveShadow>
        <boxGeometry args={[W, 0.1, D]} />
        <meshStandardMaterial color={FLOOR_COLOR} metalness={0} roughness={0.85} />
      </mesh>

      {/* Floor grid lines — 1m spacing */}
      {[-3,-2,-1,0,1,2,3].map(i => (
        <Strip key={`fx${i}`} position={[i, 0.001, 0]}  rotation={[0,0,0]}           args={[0.01, 0.001, D]} />
      ))}
      {[-3,-2,-1,0,1,2,3].map(i => (
        <Strip key={`fz${i}`} position={[0, 0.001, i]}  rotation={[0, Math.PI/2, 0]} args={[0.01, 0.001, W]} />
      ))}


      {/* ── BACK WALL (−Z) ── */}
      <mesh position={[0, H / 2, -HD]} receiveShadow>
        <planeGeometry args={[W, H]} />
        <meshStandardMaterial color={WALL_COLOR} metalness={0} roughness={0.9} />
      </mesh>
      {/* Accent stripe on back wall */}
      <mesh position={[0, 1.0, -HD + 0.01]}>
        <boxGeometry args={[W, 0.04, 0.01]} />
        <meshStandardMaterial color={ACCENT_COLOR} metalness={0.3} roughness={0.5} />
      </mesh>
      {/* UNIT-7 label on back wall */}
      <mesh position={[0, 1.5, -HD + 0.01]}>
        <boxGeometry args={[1.4, 0.18, 0.01]} />
        <meshStandardMaterial color={ACCENT_COLOR} metalness={0.4} roughness={0.4} />
      </mesh>

      {/* ── LEFT WALL (−X) ── */}
      <mesh position={[-HW, H / 2, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[D, H]} />
        <meshStandardMaterial color={WALL_COLOR} metalness={0} roughness={0.9} />
      </mesh>
      {/* Window cutout suggestion — dark rectangle */}
      <mesh position={[-HW + 0.01, 1.6, -0.5]}>
        <boxGeometry args={[0.01, 0.8, 1.2]} />
        <meshStandardMaterial color="#aabbd4" transparent opacity={0.5} metalness={0.6} roughness={0.1} />
      </mesh>

      {/* ── RIGHT WALL (+X) ── */}
      <mesh position={[HW, H / 2, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[D, H]} />
        <meshStandardMaterial color={WALL_COLOR} metalness={0} roughness={0.9} />
      </mesh>
      {/* Window on right wall */}
      <mesh position={[HW - 0.01, 1.6, 0.5]}>
        <boxGeometry args={[0.01, 0.8, 1.2]} />
        <meshStandardMaterial color="#aabbd4" transparent opacity={0.5} metalness={0.6} roughness={0.1} />
      </mesh>

      {/* ── FLOOR SKIRTING — all four sides ── */}
      <Strip position={[0,    0.02, -HD + 0.01]} args={[W, 0.04, 0.02]} />
      <Strip position={[-HW + 0.01, 0.02, 0]} rotation={[0, Math.PI/2, 0]} args={[D, 0.04, 0.02]} />
      <Strip position={[HW - 0.01,  0.02, 0]} rotation={[0, Math.PI/2, 0]} args={[D, 0.04, 0.02]} />

      {/* ── CORNER COLUMNS ── */}
      {([[-HW, -HD], [HW, -HD], [-HW, HD], [HW, HD]] as [number,number][]).map(([x, z], i) => (
        <mesh key={i} position={[x, H / 2, z]} castShadow>
          <boxGeometry args={[0.08, H, 0.08]} />
          <meshStandardMaterial color={LINE_COLOR} metalness={0.2} roughness={0.6} />
        </mesh>
      ))}

      {/* ── WALKABLE AREA MARKER — dashed cross on floor ── */}
      <Strip position={[0, 0.002, 0]} args={[W * 0.8, 0.002, 0.015]} />
      <Strip position={[0, 0.002, 0]} rotation={[0, Math.PI/2, 0]} args={[D * 0.8, 0.002, 0.015]} />
    </group>
  )
}

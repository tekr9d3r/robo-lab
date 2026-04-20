'use client'
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import { liveBoxPositions } from '@/lib/physics/liveBoxPositions'

const BOX_SCAN_SIZE = 0.32  // slightly larger than actual box for wireframe overlay

export function VisionOverlay() {
  const groupRefs = useRef<(Group | null)[]>(Array(25).fill(null))
  const scanPhase = useRef(0)

  useFrame((_, delta) => {
    scanPhase.current += delta * 2
    for (let i = 0; i < liveBoxPositions.length; i++) {
      const g = groupRefs.current[i]
      if (!g) continue
      const b = liveBoxPositions[i]
      g.position.set(b.x, b.y, b.z)
      // Pulse opacity via scale — subtle breathing effect
      const pulse = 0.95 + Math.sin(scanPhase.current + i * 0.8) * 0.05
      g.scale.setScalar(pulse)
    }
  })

  return (
    <>
      {Array.from({ length: 25 }, (_, i) => (
        <group key={i} ref={(el) => { groupRefs.current[i] = el }}>
          <mesh>
            <boxGeometry args={[BOX_SCAN_SIZE, BOX_SCAN_SIZE, BOX_SCAN_SIZE]} />
            <meshBasicMaterial color="#00ffff" wireframe transparent opacity={0.4} />
          </mesh>
          {/* Corner accent — small bright box */}
          <mesh>
            <boxGeometry args={[BOX_SCAN_SIZE * 1.02, BOX_SCAN_SIZE * 1.02, BOX_SCAN_SIZE * 1.02]} />
            <meshBasicMaterial color="#00aaff" wireframe transparent opacity={0.15} />
          </mesh>
        </group>
      ))}
    </>
  )
}

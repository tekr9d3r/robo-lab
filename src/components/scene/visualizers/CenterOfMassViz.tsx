'use client'
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Mesh } from 'three'
import { useRobotStore } from '@/store/robotStore'

// Approximates center of mass as midpoint of upper torso
// In Phase 2 this will read actual rigid body positions from Rapier
export function CenterOfMassViz() {
  const meshRef = useRef<Mesh>(null)
  const showCoM = useRobotStore((s) => s.showCoM)

  useFrame(() => {
    if (!meshRef.current || !showCoM) return
    // Simple approximation: center of mass hovers around torso center
    // Phase 2: compute weighted average of all rigid body positions
    meshRef.current.position.set(0, 0.55, 0)
  })

  if (!showCoM) return null

  return (
    <mesh ref={meshRef} position={[0, 0.55, 0]}>
      <sphereGeometry args={[0.04, 12, 8]} />
      <meshStandardMaterial
        color="#ff6600"
        transparent
        opacity={0.7}
        emissive="#ff3300"
        emissiveIntensity={0.5}
      />
    </mesh>
  )
}

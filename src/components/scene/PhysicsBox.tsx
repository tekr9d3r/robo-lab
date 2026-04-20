'use client'
import { RigidBody, CuboidCollider } from '@react-three/rapier'

interface PhysicsBoxProps {
  position: [number, number, number]
  size?: number
  color?: string
}

export function PhysicsBox({ position, size = 0.28, color = '#c4a265' }: PhysicsBoxProps) {
  const half = size / 2
  return (
    <RigidBody
      type="dynamic"
      position={position}
      colliders={false}
      friction={0.8}
      restitution={0.15}
      linearDamping={0.3}
      angularDamping={0.4}
    >
      <CuboidCollider args={[half, half, half]} mass={2} />
      <mesh castShadow receiveShadow>
        <boxGeometry args={[size, size, size]} />
        <meshStandardMaterial color={color} metalness={0.05} roughness={0.85} />
      </mesh>
    </RigidBody>
  )
}

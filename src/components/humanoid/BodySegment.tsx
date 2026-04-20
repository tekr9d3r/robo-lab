'use client'
import { forwardRef } from 'react'
import { RigidBody, type RigidBodyProps } from '@react-three/rapier'
import type { RapierRigidBody } from '@react-three/rapier'
import type { Vector3Tuple } from 'three'

type Shape = 'box' | 'capsule' | 'sphere'

interface BoxDims   { shape: 'box';     w: number; h: number; d: number }
interface CapsuleDims { shape: 'capsule'; radius: number; halfHeight: number }
interface SphereDims  { shape: 'sphere';  radius: number }
type Dims = BoxDims | CapsuleDims | SphereDims

interface BodySegmentProps extends Omit<RigidBodyProps, 'ref'> {
  dims: Dims
  position: Vector3Tuple
  color?: string
  wireframe?: boolean
  opacity?: number
}

export const BodySegment = forwardRef<RapierRigidBody, BodySegmentProps>(
  ({ dims, position, color = '#94a3b8', wireframe = false, opacity = 1, children, ...rigidBodyProps }, ref) => {
    const material = (
      <meshStandardMaterial
        color={color}
        wireframe={wireframe}
        transparent={opacity < 1}
        opacity={opacity}
        roughness={0.6}
        metalness={0.3}
      />
    )

    return (
      <RigidBody ref={ref} position={position} {...rigidBodyProps}>
        {dims.shape === 'box' && (
          <mesh castShadow receiveShadow>
            <boxGeometry args={[dims.w, dims.h, dims.d]} />
            {material}
          </mesh>
        )}
        {dims.shape === 'capsule' && (
          <mesh castShadow receiveShadow>
            {/* Three.js CapsuleGeometry: radius, length (not halfHeight), radialSegments, capSegments */}
            <capsuleGeometry args={[dims.radius, dims.halfHeight * 2, 8, 12]} />
            {material}
          </mesh>
        )}
        {dims.shape === 'sphere' && (
          <mesh castShadow receiveShadow>
            <sphereGeometry args={[dims.radius, 16, 12]} />
            {material}
          </mesh>
        )}
        {children}
      </RigidBody>
    )
  }
)
BodySegment.displayName = 'BodySegment'

'use client'
import { useRef } from 'react'
import { RigidBody, CuboidCollider, useBeforePhysicsStep } from '@react-three/rapier'
import type { RapierRigidBody } from '@react-three/rapier'
import { liveArmTransforms } from '@/lib/physics/liveArmTransforms'

export function ArmPhysicsBody() {
  const upperArmRef    = useRef<RapierRigidBody>(null)
  const forearmRef     = useRef<RapierRigidBody>(null)
  const gripperRef     = useRef<RapierRigidBody>(null)
  const leftFingerRef  = useRef<RapierRigidBody>(null)
  const rightFingerRef = useRef<RapierRigidBody>(null)

  const bodies = [
    [upperArmRef, 'upperArm'],
    [forearmRef, 'forearm'],
    [gripperRef, 'gripper'],
    [leftFingerRef, 'leftFinger'],
    [rightFingerRef, 'rightFinger'],
  ] as const

  useBeforePhysicsStep(() => {
    for (const [ref, key] of bodies) {
      if (!ref.current) continue
      const t = liveArmTransforms[key]
      ref.current.setNextKinematicTranslation({ x: t.px, y: t.py, z: t.pz })
      ref.current.setNextKinematicRotation({ x: t.qx, y: t.qy, z: t.qz, w: t.qw })
    }
  })

  return (
    <>
      <RigidBody ref={upperArmRef} type="kinematicPosition" colliders={false}>
        <CuboidCollider args={[0.135, 0.825, 0.135]} />
      </RigidBody>
      <RigidBody ref={forearmRef} type="kinematicPosition" colliders={false}>
        <CuboidCollider args={[0.105, 0.63, 0.105]} />
      </RigidBody>
      <RigidBody ref={gripperRef} type="kinematicPosition" colliders={false}>
        <CuboidCollider args={[0.15, 0.09, 0.12]} />
      </RigidBody>
      <RigidBody ref={leftFingerRef} type="kinematicPosition" colliders={false}>
        <CuboidCollider args={[0.033, 0.21, 0.09]} />
      </RigidBody>
      <RigidBody ref={rightFingerRef} type="kinematicPosition" colliders={false}>
        <CuboidCollider args={[0.033, 0.21, 0.09]} />
      </RigidBody>
    </>
  )
}

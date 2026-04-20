'use client'
// Kinematic Rapier bodies that track liveBodyTransforms each physics step.
// These bodies teleport to match the FK animation — they cannot explode,
// but they push dynamic objects (boxes) on contact.

import { useRef } from 'react'
import { RigidBody, CuboidCollider, CapsuleCollider, useBeforePhysicsStep } from '@react-three/rapier'
import type { RapierRigidBody } from '@react-three/rapier'
import { liveBodyTransforms } from '@/lib/physics/bodyTracker'

export function RobotPhysicsBody() {
  const pelvisRef    = useRef<RapierRigidBody>(null)
  const lUpperArmRef = useRef<RapierRigidBody>(null)
  const rUpperArmRef = useRef<RapierRigidBody>(null)
  const lForearmRef  = useRef<RapierRigidBody>(null)
  const rForearmRef  = useRef<RapierRigidBody>(null)
  const lThighRef    = useRef<RapierRigidBody>(null)
  const rThighRef    = useRef<RapierRigidBody>(null)
  const lShinRef     = useRef<RapierRigidBody>(null)
  const rShinRef     = useRef<RapierRigidBody>(null)

  const bodies = [
    [pelvisRef,    'pelvis'],
    [lUpperArmRef, 'lUpperArm'],
    [rUpperArmRef, 'rUpperArm'],
    [lForearmRef,  'lForearm'],
    [rForearmRef,  'rForearm'],
    [lThighRef,    'lThigh'],
    [rThighRef,    'rThigh'],
    [lShinRef,     'lShin'],
    [rShinRef,     'rShin'],
  ] as const

  useBeforePhysicsStep(() => {
    for (const [ref, key] of bodies) {
      if (!ref.current) continue
      const t = liveBodyTransforms[key]
      ref.current.setNextKinematicTranslation({ x: t.px, y: t.py, z: t.pz })
      ref.current.setNextKinematicRotation({ x: t.qx, y: t.qy, z: t.qz, w: t.qw })
    }
  })

  return (
    <>
      <RigidBody ref={pelvisRef} type="kinematicPosition" colliders={false}>
        <CuboidCollider args={[0.16, 0.08, 0.09]} />
      </RigidBody>

      <RigidBody ref={lUpperArmRef} type="kinematicPosition" colliders={false}>
        <CapsuleCollider args={[0.14, 0.04]} />
      </RigidBody>

      <RigidBody ref={rUpperArmRef} type="kinematicPosition" colliders={false}>
        <CapsuleCollider args={[0.14, 0.04]} />
      </RigidBody>

      <RigidBody ref={lForearmRef} type="kinematicPosition" colliders={false}>
        <CapsuleCollider args={[0.12, 0.035]} />
      </RigidBody>

      <RigidBody ref={rForearmRef} type="kinematicPosition" colliders={false}>
        <CapsuleCollider args={[0.12, 0.035]} />
      </RigidBody>

      <RigidBody ref={lThighRef} type="kinematicPosition" colliders={false}>
        <CapsuleCollider args={[0.19, 0.055]} />
      </RigidBody>

      <RigidBody ref={rThighRef} type="kinematicPosition" colliders={false}>
        <CapsuleCollider args={[0.19, 0.055]} />
      </RigidBody>

      <RigidBody ref={lShinRef} type="kinematicPosition" colliders={false}>
        <CapsuleCollider args={[0.17, 0.04]} />
      </RigidBody>

      <RigidBody ref={rShinRef} type="kinematicPosition" colliders={false}>
        <CapsuleCollider args={[0.17, 0.04]} />
      </RigidBody>
    </>
  )
}

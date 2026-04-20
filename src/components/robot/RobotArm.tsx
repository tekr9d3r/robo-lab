'use client'
// 3-axis industrial robot arm with 2-finger pincer gripper.
// Pure FK: joint groups driven by motorController each frame.
// Writes gripper tip world position to liveGripperState for BoxArena grab logic.

import { useRef, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group, Mesh } from 'three'
import { Vector3, Quaternion } from 'three'
import { tickMotors, readLiveSnapshot, liveJointSnapshot } from '@/lib/physics/motorController'
import { registerJoint, unregisterJoint } from '@/lib/physics/jointRegistry'
import { useRobotStore } from '@/store/robotStore'
import { liveGripperState } from '@/lib/physics/liveGripperState'
import { liveArmTransforms } from '@/lib/physics/liveArmTransforms'

// Scratch objects — zero allocation per frame
const _p = new Vector3()
const _q = new Quaternion()

// ── Colours ──────────────────────────────────────────────────────────────────
const STEEL  = '#ffe000'
const DARK   = '#1a1200'
const BLUE   = '#ffb300'
const SILVER = '#fff176'

let lastUIUpdate = 0

function Mat({ color, metalness = 0.7, roughness = 0.3 }: { color: string; metalness?: number; roughness?: number }) {
  return <meshStandardMaterial color={color} metalness={metalness} roughness={roughness} />
}

export function RobotArm() {
  const wireframe        = useRobotStore((s) => s.showDebugWireframe)
  const setJointReadouts = useRobotStore((s) => s.setJointReadouts)

  // Joint groups — each driven by motorController
  const baseRotateRef  = useRef<Group>(null)
  const shoulderRef    = useRef<Group>(null)
  const elbowRef       = useRef<Group>(null)
  const wristRef       = useRef<Group>(null)
  const leftFingerRef  = useRef<Group>(null)
  const rightFingerRef = useRef<Group>(null)

  // Gripper tip marker for world-position tracking
  const gripperTipRef  = useRef<Mesh>(null)

  // Arm segment mesh refs for liveArmTransforms
  const upperArmRef       = useRef<Mesh>(null)
  const forearmRef        = useRef<Mesh>(null)
  const gripperRef        = useRef<Mesh>(null)
  const leftFingerMeshRef = useRef<Mesh>(null)
  const rightFingerMeshRef = useRef<Mesh>(null)

  useEffect(() => {
    if (baseRotateRef.current)  registerJoint('baseRotate',  baseRotateRef.current,  'y')
    if (shoulderRef.current)    registerJoint('shoulder',    shoulderRef.current,    'x')
    if (elbowRef.current)       registerJoint('elbow',       elbowRef.current,       'x')
    if (wristRef.current)       registerJoint('wrist',       wristRef.current,       'x')
    if (leftFingerRef.current)  registerJoint('leftFinger',  leftFingerRef.current,  'z')
    if (rightFingerRef.current) registerJoint('rightFinger', rightFingerRef.current, 'z')

    return () => {
      ;(['baseRotate', 'shoulder', 'elbow', 'wrist', 'leftFinger', 'rightFinger'] as const)
        .forEach(unregisterJoint)
    }
  }, [])

  useFrame(() => {
    try {
      const now = performance.now()
      tickMotors(now)

      // Write gripper tip world position to liveGripperState
      if (gripperTipRef.current) {
        gripperTipRef.current.updateWorldMatrix(true, false)
        gripperTipRef.current.getWorldPosition(_p)
        gripperTipRef.current.getWorldQuaternion(_q)
        liveGripperState.px = _p.x
        liveGripperState.py = _p.y
        liveGripperState.pz = _p.z
        // Gripper is closed when leftFinger < 0.08
        const lf = liveJointSnapshot['leftFinger']
        liveGripperState.isGripping = typeof lf === 'number' && lf < 0.08
      }

      // Populate liveArmTransforms for each arm segment
      const armSegs = [
        [upperArmRef, 'upperArm'],
        [forearmRef, 'forearm'],
        [gripperRef, 'gripper'],
        [leftFingerMeshRef, 'leftFinger'],
        [rightFingerMeshRef, 'rightFinger'],
      ] as const
      for (const [ref, key] of armSegs) {
        if (!ref.current) continue
        ref.current.updateWorldMatrix(true, false)
        ref.current.getWorldPosition(_p)
        ref.current.getWorldQuaternion(_q)
        const t = liveArmTransforms[key]
        t.px = _p.x; t.py = _p.y; t.pz = _p.z
        t.qx = _q.x; t.qy = _q.y; t.qz = _q.z; t.qw = _q.w
      }

      if (now - lastUIUpdate > 100) {
        lastUIUpdate = now
        setJointReadouts(readLiveSnapshot())
      }
    } catch (e) {
      console.error('[RobotArm useFrame]', e)
    }
  })

  return (
    <group position={[0, 0, 0]} scale={3}>
      {/* ── BASE PLATE — fixed to floor ── */}
      <mesh position={[0, 0.025, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[0.22, 0.26, 0.05, 32]} />
        <Mat color={DARK} />
      </mesh>

      {/* ── BASE ROTATOR — yaw (Y-axis) ── */}
      <group ref={baseRotateRef} position={[0, 0.05, 0]}>
        {/* Rotating drum */}
        <mesh position={[0, 0.10, 0]} castShadow>
          <cylinderGeometry args={[0.10, 0.12, 0.20, 24]} />
          <Mat color={STEEL} />
        </mesh>
        {/* Blue accent ring */}
        <mesh position={[0, 0.185, 0]}>
          <cylinderGeometry args={[0.105, 0.105, 0.012, 24]} />
          <Mat color={BLUE} metalness={0.5} roughness={0.4} />
        </mesh>

        {/* ── SHOULDER JOINT ── */}
        {/*
            shoulderRef at Y=0.20 above base rotator (top of rotating drum).
            Shoulder X-rotation swings the upper arm forward (toward −Z in world space).
            0 = arm vertical, +1.5 = arm horizontal forward.
        */}
        <group ref={shoulderRef} position={[0, 0.20, 0]}>
          {/* Shoulder housing */}
          <mesh position={[0, 0.06, 0]} castShadow>
            <boxGeometry args={[0.18, 0.12, 0.18]} />
            <Mat color={BLUE} />
          </mesh>

          {/* ── UPPER ARM — extends upward in local +Y ── */}
          <mesh ref={upperArmRef} position={[0, 0.34, 0]} castShadow>
            <boxGeometry args={[0.09, 0.55, 0.09]} />
            <Mat color={STEEL} />
          </mesh>
          {/* Cable conduit stripe */}
          <mesh position={[0.025, 0.34, 0]} castShadow>
            <boxGeometry args={[0.02, 0.50, 0.02]} />
            <Mat color={SILVER} metalness={0.9} roughness={0.1} />
          </mesh>

          {/* ── ELBOW JOINT ── */}
          {/*
              elbowRef at Y=0.62 (top of upper arm: 0.06 housing + 0.55 upper arm + 0.01 gap).
              Elbow X-rotation bends the forearm.
              0 = forearm straight up, positive = forearm folds toward camera.
          */}
          <group ref={elbowRef} position={[0, 0.62, 0]}>
            {/* Elbow housing */}
            <mesh position={[0, 0.05, 0]} castShadow>
              <boxGeometry args={[0.15, 0.10, 0.15]} />
              <Mat color={BLUE} />
            </mesh>

            {/* ── FOREARM ── */}
            <mesh ref={forearmRef} position={[0, 0.30, 0]} castShadow>
              <boxGeometry args={[0.07, 0.42, 0.07]} />
              <Mat color={STEEL} />
            </mesh>
            <mesh position={[-0.02, 0.30, 0]}>
              <boxGeometry args={[0.015, 0.38, 0.015]} />
              <Mat color={SILVER} metalness={0.9} roughness={0.1} />
            </mesh>

            {/* ── WRIST JOINT ── */}
            {/*
                wristRef at Y=0.52 (top of forearm: 0.10 + 0.42).
                Wrist X-rotation tilts the gripper.
                Negative = gripper tips down (useful for picking from floor).
            */}
            <group ref={wristRef} position={[0, 0.52, 0]}>
              {/* Wrist housing */}
              <mesh position={[0, 0.035, 0]} castShadow>
                <cylinderGeometry args={[0.055, 0.065, 0.07, 16]} />
                <Mat color={BLUE} />
              </mesh>

              {/* ── GRIPPER PALM ── */}
              <mesh ref={gripperRef} position={[0, 0.10, 0]} castShadow>
                <boxGeometry args={[0.10, 0.06, 0.08]} />
                <Mat color={DARK} />
              </mesh>

              {/* ── LEFT FORK JAW ── pivot at palm left edge ── */}
              {/*
                  Pivot at [-0.038, 0.10, 0] in wristRef.
                  Z-rotation: 0=closed, positive=jaw opens left.
                  Two vertical prongs hang down from the jaw arm, offset in Z.
                  Prongs stay fully on the left side (x < 0 in wristRef) — no crossing.
              */}
              <group ref={leftFingerRef} position={[-0.038, 0.10, 0]}>
                {/* Jaw arm */}
                <mesh ref={leftFingerMeshRef} position={[-0.018, -0.07, 0]} castShadow>
                  <boxGeometry args={[0.024, 0.14, 0.065]} />
                  <Mat color={STEEL} />
                </mesh>
                {/* Front prong — hangs further down, offset +Z */}
                <mesh position={[-0.018, -0.185, 0.024]} castShadow>
                  <boxGeometry args={[0.022, 0.090, 0.015]} />
                  <Mat color={STEEL} metalness={0.85} roughness={0.2} />
                </mesh>
                {/* Back prong — offset -Z */}
                <mesh position={[-0.018, -0.185, -0.024]} castShadow>
                  <boxGeometry args={[0.022, 0.090, 0.015]} />
                  <Mat color={STEEL} metalness={0.85} roughness={0.2} />
                </mesh>
                {/* Rubber grip pads on inner (right-facing) face of prongs */}
                <mesh position={[-0.005, -0.185, 0.024]}>
                  <boxGeometry args={[0.004, 0.080, 0.013]} />
                  <meshStandardMaterial color="#1a1a1a" roughness={0.95} metalness={0} />
                </mesh>
                <mesh position={[-0.005, -0.185, -0.024]}>
                  <boxGeometry args={[0.004, 0.080, 0.013]} />
                  <meshStandardMaterial color="#1a1a1a" roughness={0.95} metalness={0} />
                </mesh>
              </group>

              {/* ── RIGHT FORK JAW — exact mirror of left ── */}
              <group ref={rightFingerRef} position={[0.038, 0.10, 0]}>
                {/* Jaw arm */}
                <mesh ref={rightFingerMeshRef} position={[0.018, -0.07, 0]} castShadow>
                  <boxGeometry args={[0.024, 0.14, 0.065]} />
                  <Mat color={STEEL} />
                </mesh>
                {/* Front prong */}
                <mesh position={[0.018, -0.185, 0.024]} castShadow>
                  <boxGeometry args={[0.022, 0.090, 0.015]} />
                  <Mat color={STEEL} metalness={0.85} roughness={0.2} />
                </mesh>
                {/* Back prong */}
                <mesh position={[0.018, -0.185, -0.024]} castShadow>
                  <boxGeometry args={[0.022, 0.090, 0.015]} />
                  <Mat color={STEEL} metalness={0.85} roughness={0.2} />
                </mesh>
                {/* Rubber grip pads on inner (left-facing) face */}
                <mesh position={[0.005, -0.185, 0.024]}>
                  <boxGeometry args={[0.004, 0.080, 0.013]} />
                  <meshStandardMaterial color="#1a1a1a" roughness={0.95} metalness={0} />
                </mesh>
                <mesh position={[0.005, -0.185, -0.024]}>
                  <boxGeometry args={[0.004, 0.080, 0.013]} />
                  <meshStandardMaterial color="#1a1a1a" roughness={0.95} metalness={0} />
                </mesh>
              </group>

              {/* Gripper tip marker — invisible mesh, used only for world-position tracking */}
              {/* Positioned at the center of the fingertip gap, ~0.16m below wrist */}
              <mesh ref={gripperTipRef} position={[0, -0.06, 0]} visible={wireframe}>
                <sphereGeometry args={[0.025, 8, 8]} />
                <meshStandardMaterial color="#ff4400" emissive="#ff2200" emissiveIntensity={1} />
              </mesh>
            </group>
          </group>
        </group>
      </group>
    </group>
  )
}

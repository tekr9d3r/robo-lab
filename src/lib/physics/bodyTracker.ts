// World-space transforms for each major body segment.
// Written every frame by HumanoidRobot useFrame, read by RobotPhysicsBody.
// Plain mutable object — zero allocation per frame. Same pattern as liveRootMotion.

export type SegmentTransform = {
  px: number; py: number; pz: number   // world position
  qx: number; qy: number; qz: number; qw: number  // world quaternion
}

function identity(): SegmentTransform {
  return { px: 0, py: 0, pz: 0, qx: 0, qy: 0, qz: 0, qw: 1 }
}

export const liveBodyTransforms: Record<string, SegmentTransform> = {
  pelvis:    { px: 0, py: 0.85, pz: 0, qx: 0, qy: 0, qz: 0, qw: 1 },
  lUpperArm: identity(),
  rUpperArm: identity(),
  lForearm:  identity(),
  rForearm:  identity(),
  lThigh:    { px: -0.10, py: 0.58, pz: 0, qx: 0, qy: 0, qz: 0, qw: 1 },
  rThigh:    { px:  0.10, py: 0.58, pz: 0, qx: 0, qy: 0, qz: 0, qw: 1 },
  lShin:     { px: -0.10, py: 0.22, pz: 0, qx: 0, qy: 0, qz: 0, qw: 1 },
  rShin:     { px:  0.10, py: 0.22, pz: 0, qx: 0, qy: 0, qz: 0, qw: 1 },
}

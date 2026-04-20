// All measurements in Three.js meters.
// Ground plane is at Y = 0. Robot stands upright.
//
// POSITIONS ARE DERIVED FROM JOINT ANCHORS — if you change an anchor offset,
// recalculate all positions downstream. The math is commented inline.
//
// Spine stack (bottom to top, working up from ground):
//   foot top  = 0.05
//   ankle     = 0.05  (foot center + foot.h/2)
//   lower leg center = ankle + 0.17        = 0.22   (ankle + halfHeight)
//   knee      = lower leg center + 0.17   = 0.39   (center + halfHeight)
//   upper leg center = knee + 0.19        = 0.58   (knee + halfHeight)
//   upper leg top    = 0.58 + 0.19        = 0.77
//   pelvis center    = 0.77 + 0.08        = 0.85   (top + h/2)
//   lumbar    = pelvis center + 0.08      = 0.93
//   lowerTorso center = lumbar + 0.11     = 1.04   (lumbar + h/2)
//   thoracic  = lowerTorso center + 0.11  = 1.15
//   upperTorso center = thoracic + 0.14   = 1.29
//   cervical  = upperTorso center + 0.14  = 1.43
//   neck center = cervical + 0.06         = 1.49
//   head joint  = neck center + 0.06      = 1.55
//   head center = head joint + 0.12       = 1.67
//
// Arm stack (down from shoulder):
//   shoulder  = upperTorso center + 0.10  = 1.39  (at upper torso top-quarter)
//   upper arm center = shoulder - 0.14    = 1.25
//   elbow     = upper arm center - 0.14   = 1.11
//   lower arm center = elbow - 0.12       = 0.99
//   wrist     = lower arm center - 0.12   = 0.87
//   hand center = wrist - 0.05            = 0.82

export const BODY = {
  head:       { radius: 0.12 },
  neck:       { radius: 0.04, halfHeight: 0.06 },
  upperTorso: { w: 0.36, h: 0.28, d: 0.18 },
  lowerTorso: { w: 0.30, h: 0.22, d: 0.16 },
  pelvis:     { w: 0.32, h: 0.16, d: 0.18 },
  upperArm:   { radius: 0.04, halfHeight: 0.14 },
  lowerArm:   { radius: 0.035, halfHeight: 0.12 },
  hand:       { w: 0.08, h: 0.10, d: 0.03 },
  upperLeg:   { radius: 0.055, halfHeight: 0.19 },
  lowerLeg:   { radius: 0.04, halfHeight: 0.17 },
  foot:       { w: 0.10, h: 0.05, d: 0.22 },
} as const

// Joint anchor offsets (in each body's LOCAL coordinate space).
// Both anchors for a joint must resolve to the SAME world-space point.
export const JOINT_ANCHORS = {
  lumbar: {
    anchorInPelvis:     [0,  0.08, 0] as [number,number,number],  // top of pelvis
    anchorInLowerTorso: [0, -0.11, 0] as [number,number,number],  // bottom of lower torso
  },
  thoracic: {
    anchorInLowerTorso: [0,  0.11, 0] as [number,number,number],
    anchorInUpperTorso: [0, -0.14, 0] as [number,number,number],
  },
  cervical: {
    anchorInUpperTorso: [0,  0.14, 0] as [number,number,number],
    anchorInNeck:       [0, -0.06, 0] as [number,number,number],
  },
  headJoint: {
    anchorInNeck: [0,  0.06, 0] as [number,number,number],
    anchorInHead: [0, -0.12, 0] as [number,number,number],
  },
  leftShoulder: {
    anchorInUpperTorso: [-0.20, 0.10, 0] as [number,number,number],
    anchorInUpperArm:   [0,  0.14, 0]    as [number,number,number],
  },
  rightShoulder: {
    anchorInUpperTorso: [ 0.20, 0.10, 0] as [number,number,number],
    anchorInUpperArm:   [0,  0.14, 0]    as [number,number,number],
  },
  leftElbow: {
    anchorInUpperArm: [0, -0.14, 0] as [number,number,number],
    anchorInLowerArm: [0,  0.12, 0] as [number,number,number],
  },
  rightElbow: {
    anchorInUpperArm: [0, -0.14, 0] as [number,number,number],
    anchorInLowerArm: [0,  0.12, 0] as [number,number,number],
  },
  leftWrist: {
    anchorInLowerArm: [0, -0.12, 0] as [number,number,number],
    anchorInHand:     [0,  0.05, 0] as [number,number,number],
  },
  rightWrist: {
    anchorInLowerArm: [0, -0.12, 0] as [number,number,number],
    anchorInHand:     [0,  0.05, 0] as [number,number,number],
  },
  leftHip: {
    anchorInPelvis:   [-0.10, -0.08, 0] as [number,number,number],
    anchorInUpperLeg: [0,  0.19, 0]     as [number,number,number],
  },
  rightHip: {
    anchorInPelvis:   [ 0.10, -0.08, 0] as [number,number,number],
    anchorInUpperLeg: [0,  0.19, 0]     as [number,number,number],
  },
  leftKnee: {
    anchorInUpperLeg: [0, -0.19, 0] as [number,number,number],
    anchorInLowerLeg: [0,  0.17, 0] as [number,number,number],
  },
  rightKnee: {
    anchorInUpperLeg: [0, -0.19, 0] as [number,number,number],
    anchorInLowerLeg: [0,  0.17, 0] as [number,number,number],
  },
  leftAnkle: {
    anchorInLowerLeg: [0, -0.17, 0]   as [number,number,number],
    anchorInFoot:     [0,  0.025, -0.04] as [number,number,number],
  },
  rightAnkle: {
    anchorInLowerLeg: [0, -0.17, 0]   as [number,number,number],
    anchorInFoot:     [0,  0.025, -0.04] as [number,number,number],
  },
} as const

// World-space initial positions derived from the joint anchor math above.
// Verified: every joint resolves to the same world-space Y from both sides.
export const INITIAL_POSITIONS = {
  pelvis:        [0,    0.85, 0],
  lowerTorso:    [0,    1.04, 0],
  upperTorso:    [0,    1.29, 0],
  neck:          [0,    1.49, 0],
  head:          [0,    1.67, 0],
  leftUpperArm:  [-0.26, 1.25, 0],
  rightUpperArm: [ 0.26, 1.25, 0],
  leftLowerArm:  [-0.26, 0.99, 0],
  rightLowerArm: [ 0.26, 0.99, 0],
  leftHand:      [-0.26, 0.82, 0],
  rightHand:     [ 0.26, 0.82, 0],
  leftUpperLeg:  [-0.10, 0.58, 0],
  rightUpperLeg: [ 0.10, 0.58, 0],
  leftLowerLeg:  [-0.10, 0.22, 0],
  rightLowerLeg: [ 0.10, 0.22, 0],
  leftFoot:      [-0.10, 0.025, 0.04],
  rightFoot:     [ 0.10, 0.025, 0.04],
} as const

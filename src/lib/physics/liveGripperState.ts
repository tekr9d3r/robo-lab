// World-space gripper tip state written every frame by RobotArm, read by BoxArena.
// Plain mutable object — zero allocation per frame.

export const liveGripperState = {
  px: 0, py: 0, pz: 0,   // world position of gripper tip
  isGripping: false,       // true when fingers are nearly closed
}

export type SegTransform = { px: number; py: number; pz: number; qx: number; qy: number; qz: number; qw: number }
function id(): SegTransform { return { px:0, py:0, pz:0, qx:0, qy:0, qz:0, qw:1 } }
export const liveArmTransforms: Record<string, SegTransform> = {
  upperArm: id(), forearm: id(), gripper: id(), leftFinger: id(), rightFinger: id(),
}

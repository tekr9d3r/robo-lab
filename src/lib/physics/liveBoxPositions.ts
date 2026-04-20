// Written by BoxArena every frame, read by stateEncoder for Claude context
export type LiveBox = { x: number; y: number; z: number; held: boolean }
export const liveBoxPositions: LiveBox[] = Array(25).fill(null).map(() => ({ x: 0, y: 0, z: 0, held: false }))

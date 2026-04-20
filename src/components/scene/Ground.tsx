'use client'
import { Grid } from '@react-three/drei'

export function Ground() {
  return (
    <>
      {/* Fine grid — subtle squares */}
      <Grid
        position={[0, 0, 0]}
        args={[40, 40]}
        cellSize={0.5}
        cellThickness={0.3}
        cellColor="#c0cce0"
        sectionSize={2}
        sectionThickness={0.6}
        sectionColor="#8aa0c0"
        fadeDistance={22}
        fadeStrength={1.2}
        followCamera={false}
        infiniteGrid
      />
      {/* Shadow receiver */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <shadowMaterial opacity={0.12} />
      </mesh>
    </>
  )
}

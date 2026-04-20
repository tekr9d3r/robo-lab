'use client'
import { Suspense, Component, ReactNode, useEffect, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Physics, RigidBody, CuboidCollider } from '@react-three/rapier'
import { Color } from 'three'
import { RobotArm } from '@/components/robot/RobotArm'
import { Room } from './Room'
import { BoxArena } from './BoxArena'
import { ArmPhysicsBody } from './ArmPhysicsBody'

function LoadingFallback() {
  return (
    <mesh position={[0, 0.5, 0]}>
      <boxGeometry args={[0.2, 0.2, 0.2]} />
      <meshStandardMaterial color="#1e3a5f" wireframe />
    </mesh>
  )
}

class SceneErrorBoundary extends Component<{ children: ReactNode }, { error: string | null }> {
  state = { error: null }
  static getDerivedStateFromError(e: Error) { return { error: e.message } }
  render() {
    if (this.state.error) {
      return (
        <div style={{ color: '#ef4444', padding: 24, fontFamily: 'monospace', background: '#080808', height: '100%' }}>
          <strong>Render error:</strong> {this.state.error}
          <br />
          <button
            onClick={() => this.setState({ error: null })}
            style={{ marginTop: 8, color: '#60a5fa', background: 'none', border: '1px solid #60a5fa', padding: '4px 12px', cursor: 'pointer' }}
          >
            Retry
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

function GlobalErrorOverlay() {
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    const onError = (e: ErrorEvent) => setError(`JS Error: ${e.message} (${e.filename}:${e.lineno})`)
    const onUnhandled = (e: PromiseRejectionEvent) => setError(`Unhandled rejection: ${String(e.reason)}`)
    window.addEventListener('error', onError)
    window.addEventListener('unhandledrejection', onUnhandled)
    return () => { window.removeEventListener('error', onError); window.removeEventListener('unhandledrejection', onUnhandled) }
  }, [])
  if (!error) return null
  return (
    <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, background: '#1a0000', color: '#f87171', padding: '8px 16px', fontFamily: 'monospace', fontSize: 12, zIndex: 9999, borderTop: '1px solid #7f1d1d' }}>
      ⚠ {error} —{' '}
      <button onClick={() => setError(null)} style={{ color: '#60a5fa', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}>
        dismiss
      </button>
    </div>
  )
}

export function HumanoidScene() {
  return (
    <>
      <GlobalErrorOverlay />
      <SceneErrorBoundary>
        <Canvas
          camera={{ position: [3.5, 2.5, 4.5], fov: 50 }}
          shadows
          gl={{ antialias: true, alpha: false }}
          onCreated={({ gl, scene }) => {
            gl.domElement.addEventListener('webglcontextlost', (e) => console.error('WebGL context lost', e))
            scene.background = new Color('#d8e4f0')
          }}
        >
          <ambientLight intensity={0.85} />
          <directionalLight
            position={[5, 10, 4]}
            intensity={1.8}
            castShadow
            shadow-mapSize={[1024, 1024]}
            shadow-camera-far={20}
            shadow-camera-left={-5}
            shadow-camera-right={5}
            shadow-camera-top={5}
            shadow-camera-bottom={-5}
          />
          <pointLight position={[-4, 3, -2]} intensity={0.5} color="#6090ff" />
          <pointLight position={[0, 2, 5]}   intensity={0.4} color="#ffffff" />

          <Suspense fallback={<LoadingFallback />}>
            <Physics timeStep="vary" gravity={[0, -9.81, 0]}>
              {/* Floor */}
              <RigidBody type="fixed" colliders={false}>
                <CuboidCollider args={[3.5, 0.05, 3.5]} position={[0, -0.05, 0]} />
              </RigidBody>
              {/* Back wall */}
              <RigidBody type="fixed" colliders={false} position={[0, 1.4, -3.5]}>
                <CuboidCollider args={[3.5, 1.4, 0.05]} />
              </RigidBody>
              {/* Left wall */}
              <RigidBody type="fixed" colliders={false} position={[-3.5, 1.4, 0]}>
                <CuboidCollider args={[0.05, 1.4, 3.5]} />
              </RigidBody>
              {/* Right wall */}
              <RigidBody type="fixed" colliders={false} position={[3.5, 1.4, 0]}>
                <CuboidCollider args={[0.05, 1.4, 3.5]} />
              </RigidBody>

              <BoxArena />
              <ArmPhysicsBody />
            </Physics>

            <RobotArm />
            <Room />
          </Suspense>

          <OrbitControls
            target={[0, 0.8, 0]}
            minDistance={2}
            maxDistance={9}
            maxPolarAngle={Math.PI / 2.05}
            enablePan={false}
            dampingFactor={0.05}
            enableDamping
          />
        </Canvas>
      </SceneErrorBoundary>
    </>
  )
}

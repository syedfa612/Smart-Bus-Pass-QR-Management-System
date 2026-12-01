import React, { useEffect, useRef } from 'react'
import * as THREE from 'three'

/**
 * 3D Emergency Satellite Radar & Dispatch Sphere
 * Features:
 * - 3D holographic wireframe globe
 * - Real-time spherical distress pulses
 * - Orbiting transit rescue satellites & coordinates readout
 */
export default function SOSRadar3D({ active = false, location = 'Bangalore Transit Corridor' }) {
  const mountRef = useRef(null)

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    const width = container.clientWidth
    const height = container.clientHeight || 280

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100)
    camera.position.set(0, 5, 12)
    camera.lookAt(0, 0, 0)

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setSize(width, height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    container.appendChild(renderer.domElement)

    // Holographic Globe
    const globeGeo = new THREE.SphereGeometry(3.2, 24, 24)
    const globeMat = new THREE.MeshBasicMaterial({
      color: active ? 0xef4444 : 0x3b82f6,
      wireframe: true,
      transparent: true,
      opacity: active ? 0.35 : 0.2,
    })
    const globe = new THREE.Mesh(globeGeo, globeMat)
    scene.add(globe)

    // Inner glowing core
    const coreGeo = new THREE.SphereGeometry(2.4, 16, 16)
    const coreMat = new THREE.MeshBasicMaterial({
      color: active ? 0xdc2626 : 0x1d4ed8,
      transparent: true,
      opacity: 0.15,
    })
    const core = new THREE.Mesh(coreGeo, coreMat)
    scene.add(core)

    // Orbiting Satellite Rings
    const ringGeo = new THREE.RingGeometry(4.4, 4.45, 64)
    const ringMat = new THREE.MeshBasicMaterial({
      color: active ? 0xf87171 : 0x60a5fa,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.5,
    })
    const ring = new THREE.Mesh(ringGeo, ringMat)
    ring.rotation.x = Math.PI / 3
    scene.add(ring)

    // Satellite marker
    const satGeo = new THREE.BoxGeometry(0.3, 0.3, 0.3)
    const satMat = new THREE.MeshBasicMaterial({ color: 0xffffff })
    const sat = new THREE.Mesh(satGeo, satMat)
    scene.add(sat)

    // Dispatch Pulse Wave
    const pulseGeo = new THREE.RingGeometry(0.1, 0.3, 32)
    const pulseMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 1,
    })
    const pulse = new THREE.Mesh(pulseGeo, pulseMat)
    pulse.position.set(0, 3.2, 0)
    pulse.rotation.x = -Math.PI / 2
    scene.add(pulse)

    let animId
    const clock = new THREE.Clock()

    const animate = () => {
      animId = requestAnimationFrame(animate)
      const time = clock.getElapsedTime()

      globe.rotation.y = time * 0.4
      core.rotation.y = -time * 0.2
      ring.rotation.z = time * 0.3

      // Satellite orbit
      const satAngle = time * 1.2
      sat.position.set(
        Math.cos(satAngle) * 4.4,
        Math.sin(satAngle) * 2.2,
        Math.sin(satAngle) * 3.8
      )

      // Pulse expansion
      const pScale = (time * 2.5) % 3.5
      pulse.scale.set(pScale, pScale, pScale)
      pulse.material.opacity = Math.max(0, 1 - pScale / 3.5)

      renderer.render(scene, camera)
    }

    animate()

    const handleResize = () => {
      if (!container) return
      const w = container.clientWidth
      const h = container.clientHeight || 280
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    window.addEventListener('resize', handleResize)

    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener('resize', handleResize)
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement)
      }
      renderer.dispose()
    }
  }, [active])

  return (
    <div className="relative w-full h-64 rounded-2xl bg-slate-950 overflow-hidden border border-slate-800 shadow-inner flex items-center justify-center">
      <div ref={mountRef} className="w-full h-full" />
      <div className="absolute top-3 left-3 z-10 px-2.5 py-1 rounded-full bg-slate-900/80 backdrop-blur-md border border-slate-700 text-[10px] font-bold text-slate-300 flex items-center gap-1.5">
        <span
          className={`h-2 w-2 rounded-full ${
            active ? 'bg-rose-500 animate-ping' : 'bg-blue-400'
          }`}
        />
        <span>{active ? 'GPS SATELLITE DISPATCH ACTIVE' : '3D SATELLITE RADAR STANDBY'}</span>
      </div>
      <div className="absolute bottom-3 left-3 z-10 text-[10px] text-slate-400 font-mono">
        LOC: {location || 'Lat 12.9716° N, Lon 77.5946° E'}
      </div>
    </div>
  )
}

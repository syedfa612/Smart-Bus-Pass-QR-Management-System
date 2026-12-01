import React, { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { createDetailedBus } from './DetailedBusModel'

/**
 * 3D Floating Realistic Transit Bus Hero Animation
 * Built for the Login Page. Features:
 * - High-poly realistic Volvo/Electric City Bus model from DetailedBusModel
 * - Dual LED destination displays ("500-D KBS ⇄ SILK BOARD")
 * - Headlights projecting dynamic illumination cones onto speed particles
 * - Interactive mouse parallax: the 3D bus smoothly banks and turns toward the cursor
 * - Rotating alloy wheels and illuminated interior seating visible through panoramic glass
 */
export default function HeroTransit3D() {
  const mountRef = useRef(null)

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    const width = container.clientWidth
    const height = container.clientHeight || 450

    // 1. Scene, Camera, Renderer
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 1000)
    camera.position.set(15, 8, 22)
    camera.lookAt(0, 1.2, 0)

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setSize(width, height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    container.appendChild(renderer.domElement)

    // 2. Realistic Studio Lighting
    const ambientLight = new THREE.AmbientLight(0x334155, 1.6)
    scene.add(ambientLight)

    const keyLight = new THREE.DirectionalLight(0x38bdf8, 2.5)
    keyLight.position.set(20, 35, 20)
    scene.add(keyLight)

    const rimLight = new THREE.DirectionalLight(0x818cf8, 2.0)
    rimLight.position.set(-20, 20, -20)
    scene.add(rimLight)

    // 3. Create the Detailed 3D Bus
    const detailedBus = createDetailedBus({
      color: 0x1d4ed8, // Royal BMTC Blue
      stripeColor: 0x38bdf8,
      destinationText: '500-D KBS ⇄ SILK BOARD',
      scale: 1.15,
    })

    const busGroup = detailedBus.group
    scene.add(busGroup)

    // 4. Moving Transit Speed Lines / Road Particles
    const particleCount = 180
    const particleGeo = new THREE.BufferGeometry()
    const particlePositions = new Float32Array(particleCount * 3)

    for (let i = 0; i < particleCount; i++) {
      particlePositions[i * 3] = (Math.random() - 0.5) * 50
      particlePositions[i * 3 + 1] = Math.random() * 8
      particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 60
    }

    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3))
    const particleMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.28,
      transparent: true,
      opacity: 0.55,
    })
    const particles = new THREE.Points(particleGeo, particleMat)
    scene.add(particles)

    // 5. Interactive Mouse Parallax Tracking
    let targetRotY = 0.35
    let targetRotX = 0.05
    let currentRotY = 0.35
    let currentRotX = 0.05

    const handleMouseMove = (e) => {
      const rect = container.getBoundingClientRect()
      const nx = ((e.clientX - rect.left) / width) * 2 - 1
      const ny = -(((e.clientY - rect.top) / height) * 2 - 1)
      targetRotY = 0.35 + nx * 0.45
      targetRotX = 0.05 + ny * 0.18
    }
    window.addEventListener('mousemove', handleMouseMove)

    // 6. Animation Loop
    let animId
    const clock = new THREE.Clock()

    const animate = () => {
      animId = requestAnimationFrame(animate)
      const delta = clock.getDelta()
      const time = clock.getElapsedTime()

      // Bus gentle floating suspension oscillation
      busGroup.position.y = Math.sin(time * 2.2) * 0.22

      // Smooth mouse follow interpolation
      currentRotY += (targetRotY - currentRotY) * 0.06
      currentRotX += (targetRotX - currentRotX) * 0.06
      busGroup.rotation.y = currentRotY
      busGroup.rotation.x = currentRotX

      // Rotate wheels to simulate driving forward
      detailedBus.rotateWheels(delta * 4.5)

      // Move road speed particles backward
      const pos = particleGeo.attributes.position.array
      for (let i = 0; i < particleCount; i++) {
        pos[i * 3 + 2] += delta * 36
        if (pos[i * 3 + 2] > 30) {
          pos[i * 3 + 2] = -30
        }
      }
      particleGeo.attributes.position.needsUpdate = true

      renderer.render(scene, camera)
    }

    animate()

    const handleResize = () => {
      if (!container) return
      const w = container.clientWidth
      const h = container.clientHeight || 450
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    window.addEventListener('resize', handleResize)

    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('resize', handleResize)
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement)
      }
      renderer.dispose()
    }
  }, [])

  return (
    <div className="relative w-full h-full min-h-[380px] flex items-center justify-center pointer-events-none select-none">
      <div ref={mountRef} className="w-full h-full pointer-events-auto" />
      <div className="absolute bottom-4 left-4 z-10 px-3 py-1 rounded-full bg-slate-900/70 backdrop-blur-md border border-slate-700/60 text-[10px] font-bold text-blue-300">
        3D BMTC Volvo Electric Bus · Mouse Parallax Active
      </div>
    </div>
  )
}

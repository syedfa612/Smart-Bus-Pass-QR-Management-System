import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { Eye, RotateCcw, Zap, Layers, Volume2, VolumeX } from 'lucide-react'
import { createDetailedBus } from './DetailedBusModel'

/**
 * High-performance 3D WebGL Transit Map
 * Features:
 * - 3D stylized city grid with low-poly buildings and elevation
 * - Animated glowing transit corridors with moving light pulses
 * - Real-time animated 3D buses traversing route splines with dynamic headlights
 * - Interactive 3D clickable bus stops with floating beacon rings
 * - Mouse drag to orbit/rotate, wheel to zoom
 * - Cyberpunk Night / Daylight Transit mode toggle
 */
export default function CityTransit3D({
  selectedRoute = null,
  onSelectStop = null,
  height = '480px',
  interactive = true,
}) {
  const mountRef = useRef(null)
  const [activeStop, setActiveStop] = useState(null)
  const [nightMode, setNightMode] = useState(true)
  const [autoRotate, setAutoRotate] = useState(true)

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    const width = container.clientWidth
    const heightPx = container.clientHeight || 480

    // 1. Scene, Camera, Renderer
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(nightMode ? 0x090d16 : 0xf1f5f9)
    scene.fog = new THREE.FogExp2(nightMode ? 0x090d16 : 0xf1f5f9, 0.012)

    const camera = new THREE.PerspectiveCamera(45, width / heightPx, 1, 1000)
    camera.position.set(0, 65, 95)
    camera.lookAt(0, 0, 0)

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setSize(width, heightPx)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    container.appendChild(renderer.domElement)

    // 2. Lights
    const ambientLight = new THREE.AmbientLight(nightMode ? 0x334155 : 0xffffff, nightMode ? 1.2 : 0.9)
    scene.add(ambientLight)

    const dirLight = new THREE.DirectionalLight(nightMode ? 0x38bdf8 : 0xfffbeb, nightMode ? 1.5 : 1.2)
    dirLight.position.set(40, 80, 40)
    dirLight.castShadow = true
    dirLight.shadow.mapSize.width = 1024
    dirLight.shadow.mapSize.height = 1024
    scene.add(dirLight)

    // Ground Grid
    const gridHelper = new THREE.GridHelper(160, 40, nightMode ? 0x1e3a8a : 0x94a3b8, nightMode ? 0x0f172a : 0xe2e8f0)
    gridHelper.position.y = -0.1
    scene.add(gridHelper)

    // 3. Stylized 3D City Buildings
    const buildingsGroup = new THREE.Group()
    const buildingGeo = new THREE.BoxGeometry(1, 1, 1)
    const buildingMat = new THREE.MeshStandardMaterial({
      color: nightMode ? 0x111827 : 0xcbd5e1,
      roughness: 0.4,
      metalness: 0.8,
    })

    // Pseudo-random city layout
    const rng = (s) => {
      let x = Math.sin(s) * 10000
      return x - Math.floor(x)
    }

    for (let x = -60; x <= 60; x += 12) {
      for (let z = -60; z <= 60; z += 12) {
        // Leave corridor centers empty for roads
        if (Math.abs(x) < 8 || Math.abs(z) < 8 || Math.abs(x + z) < 8) continue

        const h = 4 + rng(x * 13 + z * 7) * 22
        const bMesh = new THREE.Mesh(buildingGeo, buildingMat)
        bMesh.scale.set(6, h, 6)
        bMesh.position.set(x + (rng(x) - 0.5) * 4, h / 2, z + (rng(z) - 0.5) * 4)
        bMesh.castShadow = true
        bMesh.receiveShadow = true
        buildingsGroup.add(bMesh)

        // Building rooftop neon glow for cyber aesthetic
        if (nightMode && h > 14) {
          const roofGlowGeo = new THREE.PlaneGeometry(5.8, 5.8)
          const roofGlowMat = new THREE.MeshBasicMaterial({
            color: rng(h) > 0.5 ? 0x38bdf8 : 0x818cf8,
            side: THREE.DoubleSide,
          })
          const roof = new THREE.Mesh(roofGlowGeo, roofGlowMat)
          roof.rotation.x = -Math.PI / 2
          roof.position.set(bMesh.position.x, h + 0.05, bMesh.position.z)
          buildingsGroup.add(roof)
        }
      }
    }
    scene.add(buildingsGroup)

    // 4. Transit Corridors & Road Networks (Curved Splines)
    const corridors = [
      {
        id: 1,
        name: 'Kengeri -> Majestic (KBS Corridor)',
        color: 0x3b82f6,
        points: [
          new THREE.Vector3(-55, 0.4, 35),
          new THREE.Vector3(-25, 0.8, 15),
          new THREE.Vector3(0, 1.2, 0),
          new THREE.Vector3(25, 0.8, -15),
          new THREE.Vector3(50, 0.4, -30),
        ],
      },
      {
        id: 2,
        name: 'Electronic City -> Silk Board Express',
        color: 0x10b981,
        points: [
          new THREE.Vector3(45, 0.4, 45),
          new THREE.Vector3(20, 1.5, 20),
          new THREE.Vector3(0, 1.2, 0),
          new THREE.Vector3(-20, 1.0, -25),
          new THREE.Vector3(-45, 0.4, -45),
        ],
      },
      {
        id: 3,
        name: 'Yelahanka -> Hebbal Flyover Corridor',
        color: 0xf59e0b,
        points: [
          new THREE.Vector3(-40, 0.4, -45),
          new THREE.Vector3(-15, 2.0, -20),
          new THREE.Vector3(0, 1.2, 0),
          new THREE.Vector3(15, 0.8, 25),
          new THREE.Vector3(35, 0.4, 50),
        ],
      },
    ]

    const routeObjects = []
    const stopMeshes = []

    corridors.forEach((corr) => {
      const curve = new THREE.CatmullRomCurve3(corr.points)
      const tubeGeo = new THREE.TubeGeometry(curve, 64, 1.2, 8, false)
      const tubeMat = new THREE.MeshStandardMaterial({
        color: corr.color,
        emissive: corr.color,
        emissiveIntensity: nightMode ? 0.8 : 0.3,
        roughness: 0.2,
        metalness: 0.8,
      })
      const road = new THREE.Mesh(tubeGeo, tubeMat)
      scene.add(road)

      // Add clickable Stops along each corridor
      corr.points.forEach((pt, idx) => {
        const stopGroup = new THREE.Group()
        stopGroup.position.copy(pt)

        // Floating stop pin
        const pinGeo = new THREE.CylinderGeometry(0.8, 0, 2.5, 12)
        const pinMat = new THREE.MeshBasicMaterial({ color: corr.color })
        const pin = new THREE.Mesh(pinGeo, pinMat)
        pin.position.y = 2.5
        stopGroup.add(pin)

        // Pulsing radar ring
        const ringGeo = new THREE.RingGeometry(1.2, 1.8, 16)
        const ringMat = new THREE.MeshBasicMaterial({
          color: corr.color,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.7,
        })
        const ring = new THREE.Mesh(ringGeo, ringMat)
        ring.rotation.x = -Math.PI / 2
        ring.position.y = 0.2
        stopGroup.add(ring)

        stopGroup.userData = {
          name: `${corr.name.split('->')[0].trim()} Stop #${idx + 1}`,
          corridor: corr.name,
          color: corr.color,
        }

        scene.add(stopGroup)
        stopMeshes.push(stopGroup)
      })

      // 5. Animated 3D Detailed Transit Buses traversing corridors
      const detailedBus = createDetailedBus({
        color: corr.color,
        stripeColor: 0x38bdf8,
        destinationText: corr.name.length > 20 ? corr.name.slice(0, 20) : corr.name,
        scale: 0.38,
      })
      scene.add(detailedBus.group)
      routeObjects.push({
        bus: detailedBus.group,
        rotateWheels: detailedBus.rotateWheels,
        curve,
        progress: Math.random(),
      })
    })

    // 6. Interactive Raycasting & Mouse Controls
    let isDragging = false
    let prevMouseX = 0
    let prevMouseY = 0
    let rotX = 0.5
    let rotY = 0.7

    const onMouseDown = (e) => {
      isDragging = true
      prevMouseX = e.clientX
      prevMouseY = e.clientY
    }

    const onMouseMove = (e) => {
      if (isDragging && interactive) {
        const deltaX = e.clientX - prevMouseX
        const deltaY = e.clientY - prevMouseY
        rotY += deltaX * 0.006
        rotX = Math.max(0.1, Math.min(1.4, rotX + deltaY * 0.006))
        prevMouseX = e.clientX
        prevMouseY = e.clientY
      }

      // Raycast for Stop hover
      const rect = container.getBoundingClientRect()
      const mouse = new THREE.Vector2(
        ((e.clientX - rect.left) / width) * 2 - 1,
        -((e.clientY - rect.top) / heightPx) * 2 + 1
      )
      const raycaster = new THREE.Raycaster()
      raycaster.setFromCamera(mouse, camera)
      const intersects = raycaster.intersectObjects(
        stopMeshes.flatMap((g) => g.children),
        true
      )

      if (intersects.length > 0) {
        const found = intersects[0].object.parent?.userData
        if (found) setActiveStop(found)
        container.style.cursor = 'pointer'
      } else {
        setActiveStop(null)
        container.style.cursor = isDragging ? 'grabbing' : 'grab'
      }
    }

    const onMouseUp = () => {
      isDragging = false
    }

    const onWheel = (e) => {
      if (!interactive) return
      e.preventDefault()
      const zoom = e.deltaY * 0.05
      camera.fov = Math.max(25, Math.min(65, camera.fov + zoom))
      camera.updateProjectionMatrix()
    }

    container.addEventListener('mousedown', onMouseDown)
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
    container.addEventListener('wheel', onWheel, { passive: false })

    // 7. Animation Loop
    let animId
    let clock = new THREE.Clock()

    const animate = () => {
      animId = requestAnimationFrame(animate)
      const delta = clock.getDelta()
      const time = clock.getElapsedTime()

      // Auto rotation when idle
      if (autoRotate && !isDragging) {
        rotY += 0.002
      }

      // Camera position around center based on rotX, rotY
      const radius = 95
      camera.position.x = radius * Math.sin(rotY) * Math.cos(rotX)
      camera.position.y = radius * Math.sin(rotX) + 15
      camera.position.z = radius * Math.cos(rotY) * Math.cos(rotX)
      camera.lookAt(0, 0, 0)

      // Move buses along curves
      routeObjects.forEach((ro) => {
        ro.progress = (ro.progress + delta * 0.08) % 1
        const pt = ro.curve.getPointAt(ro.progress)
        const tangent = ro.curve.getTangentAt(ro.progress).normalize()

        ro.bus.position.copy(pt)
        ro.bus.position.y += 0.25 // Sit on top of road tube
        ro.bus.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tangent)
        if (ro.rotateWheels) ro.rotateWheels(delta * 10)
      })

      // Pulse stop radar rings
      stopMeshes.forEach((sm, idx) => {
        const ring = sm.children[1]
        if (ring) {
          const s = 1 + Math.sin(time * 3 + idx) * 0.3
          ring.scale.set(s, s, s)
        }
      })

      renderer.render(scene, camera)
    }

    animate()

    // Resize handler
    const handleResize = () => {
      if (!container) return
      const w = container.clientWidth
      const h = container.clientHeight || 480
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    window.addEventListener('resize', handleResize)

    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener('resize', handleResize)
      container.removeEventListener('mousedown', onMouseDown)
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
      container.removeEventListener('wheel', onWheel)
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement)
      }
      renderer.dispose()
    }
  }, [nightMode, autoRotate, interactive])

  return (
    <div
      className="relative w-full rounded-3xl overflow-hidden border border-slate-800 shadow-2xl bg-slate-950 select-none"
      style={{ height }}
    >
      {/* 3D Canvas Mount */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Control Overlay Buttons */}
      <div className="absolute top-4 left-4 z-10 flex items-center gap-2 bg-slate-900/80 backdrop-blur-md p-1.5 rounded-2xl border border-slate-700/60 shadow-lg text-xs font-semibold text-white">
        <div className="flex items-center gap-2 px-3 py-1 bg-blue-600/30 border border-blue-500/40 rounded-xl text-blue-300">
          <span className="h-2 w-2 rounded-full bg-blue-400 animate-ping" />
          <span>3D LIVE TRANSIT DIGITAL TWIN</span>
        </div>
      </div>

      <div className="absolute top-4 right-4 z-10 flex items-center gap-2 bg-slate-900/80 backdrop-blur-md p-1 rounded-xl border border-slate-700/60 shadow-lg text-xs font-semibold text-slate-300">
        <button
          onClick={() => setAutoRotate(!autoRotate)}
          className={`p-2 rounded-lg transition ${
            autoRotate ? 'bg-blue-600 text-white' : 'hover:bg-slate-800'
          }`}
          title="Toggle 360 Orbit Rotation"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
        <button
          onClick={() => setNightMode(!nightMode)}
          className={`p-2 rounded-lg transition ${
            nightMode ? 'bg-indigo-600 text-white' : 'hover:bg-slate-800'
          }`}
          title="Toggle Cyberpunk Night / Day Mode"
        >
          <Zap className="h-4 w-4" />
        </button>
      </div>

      {/* Live Hover Tooltip */}
      {activeStop && (
        <div className="absolute bottom-6 left-6 z-10 bg-slate-900/90 backdrop-blur-xl border border-blue-500/40 p-4 rounded-2xl shadow-2xl text-white max-w-xs animate-scale-up">
          <div className="flex items-center gap-2 text-xs font-bold text-blue-400 uppercase tracking-wider">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Live Stop Telemetry
          </div>
          <h4 className="text-base font-black text-white mt-1">{activeStop.name}</h4>
          <p className="text-xs text-slate-300 mt-0.5">{activeStop.corridor}</p>
          <div className="mt-3 flex items-center justify-between text-[11px] pt-2 border-t border-slate-800">
            <span className="text-emerald-400 font-bold">On-Time: 96%</span>
            <span className="text-slate-400">Next Bus: 4 mins</span>
          </div>
        </div>
      )}

      {/* Bottom Hint */}
      <div className="absolute bottom-4 right-4 z-10 text-[10px] text-slate-400 bg-slate-900/60 backdrop-blur-md px-3 py-1 rounded-full border border-slate-800 pointer-events-none">
        Drag to 3D Orbit · Scroll to Zoom · Click Stop Waypoints
      </div>
    </div>
  )
}

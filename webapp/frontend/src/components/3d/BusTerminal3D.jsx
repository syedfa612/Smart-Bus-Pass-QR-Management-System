import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { createDetailedBus } from './DetailedBusModel'
import { Bus, BatteryCharging, Users, Gauge, Clock, ShieldCheck, RotateCcw } from 'lucide-react'

/**
 * 3D Interactive Bus Terminal & Fleet Depot Inspector
 * Features:
 * - 3D Bangalore Central Bus Terminal with covered passenger platforms & bus bays
 * - 4 Detailed 3D buses parked in bays (BMTC Electric Blue, Eco Green, Airport Express)
 * - EV Bus Charging Station with illuminated charging docks
 * - Click any bus in 3D to inspect real-time fleet diagnostics:
 *   Passenger load, battery %, route corridor, driver/conductor, mechanical health
 * - Orbit controls (drag to rotate, scroll to zoom)
 */
export default function BusTerminal3D({ height = '480px' }) {
  const mountRef = useRef(null)
  const [selectedBus, setSelectedBus] = useState(null)
  const [autoRotate, setAutoRotate] = useState(true)

  const busFleetData = [
    {
      id: 1,
      regNo: 'KA-01-FA-1092',
      model: 'Volvo 9400 B11R City Express',
      route: '500-D · Majestic (KBS) ⇄ Silk Board',
      bay: 'Terminal Bay 1 (Active Boarding)',
      driver: 'Manjunath K',
      conductor: 'Ramesh B',
      passengerLoad: 38,
      capacity: 45,
      battery: 88,
      status: 'BOARDING',
      health: 'Optimal · 98% Score',
      speed: '0 km/h (Stationary)',
      nextDept: '3 mins',
      color: 0x1e40af, // BMTC Blue
    },
    {
      id: 2,
      regNo: 'KA-01-GA-3421',
      model: 'Switch Mobility EiV 12 Electric',
      route: '335-E · Kempegowda Bus Stand ⇄ ITPL Whitefield',
      bay: 'Terminal Bay 2 (Scheduled)',
      driver: 'Suresh Patil',
      conductor: 'Anand Kumar',
      passengerLoad: 24,
      capacity: 42,
      battery: 94,
      status: 'ON TIME',
      health: 'Optimal · 99% Score',
      speed: '0 km/h (Stationary)',
      nextDept: '8 mins',
      color: 0x059669, // Eco Green
    },
    {
      id: 3,
      regNo: 'KA-01-HA-8840',
      model: 'Vayu Vajra Airport Volvo Express',
      route: 'KIA-9 · Majestic ⇄ Kempegowda Int. Airport',
      bay: 'Terminal Bay 3 (Express Line)',
      driver: 'Venkatesh R',
      conductor: 'Gopal Krishna',
      passengerLoad: 41,
      capacity: 45,
      battery: 76,
      status: 'FINAL CALL',
      health: 'Optimal · 95% Score',
      speed: '0 km/h (Stationary)',
      nextDept: '1 min',
      color: 0x0284c7, // Sky Blue
    },
    {
      id: 4,
      regNo: 'KA-01-EA-5512',
      model: 'Tata Starbus EV Smart Transit',
      route: 'G-4 · Electronic City Phase 1 ⇄ Hebbal',
      bay: 'EV Rapid Charging Dock #2',
      driver: 'Shivanna M',
      conductor: 'Pradeep N',
      passengerLoad: 0,
      capacity: 40,
      battery: 62,
      status: 'FAST CHARGING',
      health: 'Optimal · 97% Score',
      speed: '0 km/h (Charging)',
      nextDept: '18 mins',
      color: 0xd97706, // Amber Gold
    },
  ]

  useEffect(() => {
    // Select first bus by default
    setSelectedBus(busFleetData[0])

    const container = mountRef.current
    if (!container) return

    const width = container.clientWidth
    const heightPx = container.clientHeight || 480

    // 1. Scene, Camera, Renderer
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x0a0f1d)
    scene.fog = new THREE.FogExp2(0x0a0f1d, 0.01)

    const camera = new THREE.PerspectiveCamera(45, width / heightPx, 1, 1000)
    camera.position.set(22, 28, 48)
    camera.lookAt(0, 2, 0)

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setSize(width, heightPx)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    container.appendChild(renderer.domElement)

    // 2. Lighting (Depot Floodlights)
    const ambientLight = new THREE.AmbientLight(0x334155, 1.2)
    scene.add(ambientLight)

    const mainSun = new THREE.DirectionalLight(0xfffbeb, 1.8)
    mainSun.position.set(30, 60, 30)
    mainSun.castShadow = true
    mainSun.shadow.mapSize.width = 1024
    mainSun.shadow.mapSize.height = 1024
    scene.add(mainSun)

    // Terminal Canopy Floodlights
    const floodlight1 = new THREE.PointLight(0x38bdf8, 3.5, 45)
    floodlight1.position.set(-15, 14, 0)
    scene.add(floodlight1)

    const floodlight2 = new THREE.PointLight(0x38bdf8, 3.5, 45)
    floodlight2.position.set(15, 14, 0)
    scene.add(floodlight2)

    // 3. Depot Asphalt Ground & Painted Bus Bay Lines
    const groundGeo = new THREE.PlaneGeometry(120, 100)
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.85,
      metalness: 0.1,
    })
    const ground = new THREE.Mesh(groundGeo, groundMat)
    ground.rotation.x = -Math.PI / 2
    ground.receiveShadow = true
    scene.add(ground)

    // Terminal Platform Canopy (Covered Bus Station Shelter)
    const canopyGeo = new THREE.BoxGeometry(45, 0.8, 14)
    const canopyMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.8,
      roughness: 0.3,
    })
    const canopy = new THREE.Mesh(canopyGeo, canopyMat)
    canopy.position.set(0, 11, -12)
    canopy.castShadow = true
    scene.add(canopy)

    // Canopy Support Pillars (6 steel columns)
    const pillarGeo = new THREE.CylinderGeometry(0.35, 0.35, 11, 16)
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.9 })
    for (let x = -18; x <= 18; x += 9) {
      const p1 = new THREE.Mesh(pillarGeo, pillarMat)
      p1.position.set(x, 5.5, -6)
      scene.add(p1)

      const p2 = new THREE.Mesh(pillarGeo, pillarMat)
      p2.position.set(x, 5.5, -18)
      scene.add(p2)
    }

    // Concrete Passenger Raised Platform
    const platformGeo = new THREE.BoxGeometry(45, 0.6, 10)
    const platformMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 })
    const platform = new THREE.Mesh(platformGeo, platformMat)
    platform.position.set(0, 0.3, -13)
    platform.receiveShadow = true
    scene.add(platform)

    // Yellow Safety Line along platform edge
    const yellowLineGeo = new THREE.BoxGeometry(45, 0.05, 0.25)
    const yellowLineMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    const yellowLine = new THREE.Mesh(yellowLineGeo, yellowLineMat)
    yellowLine.position.set(0, 0.62, -7.9)
    scene.add(yellowLine)

    // 4. Spawn 4 Detailed 3D Buses in the Bays
    const busMeshes = []
    const busBayPositions = [
      { x: -14, z: 0, rotY: 0 },
      { x: -4.5, z: 0, rotY: 0 },
      { x: 5, z: 0, rotY: 0 },
      { x: 14.5, z: 0, rotY: 0 },
    ]

    busFleetData.forEach((data, index) => {
      const pos = busBayPositions[index]
      const detailedBus = createDetailedBus({
        color: data.color,
        stripeColor: index === 1 ? 0x34d399 : 0x38bdf8,
        destinationText: data.route.split('·')[1]?.trim() || 'BANGALORE TRANSIT',
        scale: 0.9,
      })

      detailedBus.group.position.set(pos.x, 0, pos.z)
      detailedBus.group.rotation.y = pos.rotY
      detailedBus.group.userData = { fleetId: data.id, fleetData: data }

      // Bay indicator sign above each bus
      const signCanvas = document.createElement('canvas')
      signCanvas.width = 256
      signCanvas.height = 64
      const sctx = signCanvas.getContext('2d')
      sctx.fillStyle = '#0f172a'
      sctx.fillRect(0, 0, 256, 64)
      sctx.fillStyle = '#38bdf8'
      sctx.font = 'bold 26px sans-serif'
      sctx.textAlign = 'center'
      sctx.textBaseline = 'middle'
      sctx.fillText(`BAY ${index + 1}`, 128, 32)

      const signTex = new THREE.CanvasTexture(signCanvas)
      const signGeo = new THREE.PlaneGeometry(3.5, 0.9)
      const signMat = new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
      const sign = new THREE.Mesh(signGeo, signMat)
      sign.position.set(pos.x, 7.5, -6)
      scene.add(sign)

      // Painted Bay parking guide lines on ground
      const bayLineGeo = new THREE.BoxGeometry(0.18, 0.04, 12)
      const bayLineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc })
      const bayLineL = new THREE.Mesh(bayLineGeo, bayLineMat)
      bayLineL.position.set(pos.x - 2.6, 0.02, 0)
      scene.add(bayLineL)

      const bayLineR = new THREE.Mesh(bayLineGeo, bayLineMat)
      bayLineR.position.set(pos.x + 2.6, 0.02, 0)
      scene.add(bayLineR)

      scene.add(detailedBus.group)
      busMeshes.push(detailedBus)
    })

    // 5. Electric Bus Charging Station Pillar (Bay 4)
    const chargerGeo = new THREE.BoxGeometry(1.2, 3.8, 1.2)
    const chargerMat = new THREE.MeshStandardMaterial({
      color: 0x059669,
      roughness: 0.3,
      metalness: 0.8,
    })
    const charger = new THREE.Mesh(chargerGeo, chargerMat)
    charger.position.set(18, 1.9, 0)
    scene.add(charger)

    // Glowing green EV indicator
    const evGlow = new THREE.PointLight(0x10b981, 2, 8)
    evGlow.position.set(18, 3.2, 0)
    scene.add(evGlow)

    // 6. Interactive Raycasting (Click Bus to Inspect)
    const raycaster = new THREE.Raycaster()
    const mouse = new THREE.Vector2()
    let isDragging = false
    let prevX = 0
    let prevY = 0
    let rotX = 0.55
    let rotY = 0.65

    const onMouseDown = (e) => {
      isDragging = false
      prevX = e.clientX
      prevY = e.clientY
    }

    const onMouseMove = (e) => {
      const deltaX = e.clientX - prevX
      const deltaY = e.clientY - prevY
      if (Math.abs(deltaX) > 3 || Math.abs(deltaY) > 3) {
        isDragging = true
        rotY += deltaX * 0.005
        rotX = Math.max(0.15, Math.min(1.2, rotX + deltaY * 0.005))
        prevX = e.clientX
        prevY = e.clientY
      }

      // Hover cursor
      const rect = container.getBoundingClientRect()
      mouse.x = ((e.clientX - rect.left) / width) * 2 - 1
      mouse.y = -((e.clientY - rect.top) / heightPx) * 2 + 1
      raycaster.setFromCamera(mouse, camera)
      const hits = raycaster.intersectObjects(
        busMeshes.flatMap((b) => b.group.children),
        true
      )
      container.style.cursor = hits.length > 0 ? 'pointer' : isDragging ? 'grabbing' : 'grab'
    }

    const onMouseUp = (e) => {
      if (!isDragging) {
        // Clicked without dragging: select bus
        const rect = container.getBoundingClientRect()
        mouse.x = ((e.clientX - rect.left) / width) * 2 - 1
        mouse.y = -((e.clientY - rect.top) / heightPx) * 2 + 1
        raycaster.setFromCamera(mouse, camera)

        for (let i = 0; i < busMeshes.length; i++) {
          const hits = raycaster.intersectObjects(busMeshes[i].group.children, true)
          if (hits.length > 0) {
            setSelectedBus(busFleetData[i])
            break
          }
        }
      }
    }

    const onWheel = (e) => {
      e.preventDefault()
      camera.fov = Math.max(25, Math.min(65, camera.fov + e.deltaY * 0.05))
      camera.updateProjectionMatrix()
    }

    container.addEventListener('mousedown', onMouseDown)
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
    container.addEventListener('wheel', onWheel, { passive: false })

    // 7. Animation Loop
    let animId
    const clock = new THREE.Clock()

    const animate = () => {
      animId = requestAnimationFrame(animate)
      const time = clock.getElapsedTime()

      if (autoRotate && !isDragging) {
        rotY += 0.0015
      }

      // Orbital camera calculation
      const dist = 52
      camera.position.x = dist * Math.sin(rotY) * Math.cos(rotX)
      camera.position.y = dist * Math.sin(rotX) + 8
      camera.position.z = dist * Math.cos(rotY) * Math.cos(rotX)
      camera.lookAt(0, 3, 0)

      // Idle bus slight suspension vibrations
      busMeshes.forEach((bm, i) => {
        bm.group.position.y = Math.sin(time * 3 + i) * 0.02
      })

      renderer.render(scene, camera)
    }

    animate()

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
  }, [autoRotate])

  return (
    <div
      className="relative w-full rounded-3xl overflow-hidden border border-slate-800 bg-slate-950 shadow-2xl select-none"
      style={{ height }}
    >
      {/* 3D WebGL Canvas */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Header Overlay */}
      <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
        <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-2xl bg-slate-900/90 backdrop-blur-md border border-slate-700/60 shadow-lg text-xs font-bold text-white">
          <Bus className="h-4 w-4 text-blue-400" />
          <span>BANGALORE CENTRAL TERMINAL · 3D FLEET DEPOT</span>
        </div>
      </div>

      <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
        <button
          onClick={() => setAutoRotate(!autoRotate)}
          className={`p-2 rounded-xl border border-slate-700/60 text-xs font-semibold backdrop-blur-md transition shadow-md ${
            autoRotate ? 'bg-blue-600 text-white' : 'bg-slate-900/80 text-slate-300'
          }`}
          title="Toggle Auto 360 Orbit"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>

      {/* Selected Bus Live Telemetry Card (Bottom Left Overlay) */}
      {selectedBus && (
        <div className="absolute bottom-4 left-4 z-10 w-full max-w-md p-4 rounded-2xl bg-slate-900/90 backdrop-blur-xl border border-blue-500/40 shadow-2xl text-white animate-scale-up">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-mono text-xs font-bold text-blue-400">{selectedBus.regNo}</span>
              <span className="text-[10px] text-slate-400">{selectedBus.bay}</span>
            </div>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              {selectedBus.status}
            </span>
          </div>

          <div className="mt-3">
            <h4 className="text-sm font-black text-white">{selectedBus.route}</h4>
            <p className="text-[11px] text-slate-400 mt-0.5">{selectedBus.model}</p>
          </div>

          <div className="grid grid-cols-3 gap-2 mt-3 pt-2 border-t border-slate-800 text-[11px]">
            <div className="flex items-center gap-1.5 text-slate-300">
              <Users className="h-3.5 w-3.5 text-blue-400 flex-shrink-0" />
              <div>
                <span className="block text-[9px] text-slate-400">Occupancy</span>
                <span className="font-bold">
                  {selectedBus.passengerLoad}/{selectedBus.capacity}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-slate-300">
              <BatteryCharging className="h-3.5 w-3.5 text-emerald-400 flex-shrink-0" />
              <div>
                <span className="block text-[9px] text-slate-400">Battery</span>
                <span className="font-bold text-emerald-400">{selectedBus.battery}%</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-slate-300">
              <Clock className="h-3.5 w-3.5 text-amber-400 flex-shrink-0" />
              <div>
                <span className="block text-[9px] text-slate-400">Departure</span>
                <span className="font-bold text-amber-400">{selectedBus.nextDept}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-800/60 text-[10px] text-slate-400">
            <span>Crew: {selectedBus.driver} (Driver) · {selectedBus.conductor} (Conductor)</span>
            <span className="text-blue-300 font-bold">{selectedBus.health}</span>
          </div>
        </div>
      )}

      {/* Hint Footer */}
      <div className="absolute bottom-4 right-4 z-10 text-[10px] text-slate-400 bg-slate-900/70 backdrop-blur-md px-3 py-1 rounded-full border border-slate-800 pointer-events-none">
        Click any 3D Bus to Inspect Live Fleet Telemetry · Drag to Orbit
      </div>
    </div>
  )
}

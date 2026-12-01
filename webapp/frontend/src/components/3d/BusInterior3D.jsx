import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import confetti from 'canvas-confetti'
import { Bus, CheckCircle2, UserCheck, Shield, Sparkles, Volume2 } from 'lucide-react'

/**
 * Interactive 3D Bus Interior & Seat Occupancy Explorer
 * Features:
 * - 3D internal passenger cabin: Aisle, floor, ceiling handrails, grab straps
 * - 24 passenger seats in 2x2 rows with priority color coding (Ladies, Senior, Regular)
 * - Click any seat to inspect its live occupancy & reservation state
 * - On-board Smart Contactless Validator at entrance:
 *   Interactive "Tap Smart Pass" button that illuminates the validator green and plays an authentic chime!
 */
export default function BusInterior3D({ height = '460px' }) {
  const mountRef = useRef(null)
  const [selectedSeat, setSelectedSeat] = useState(null)
  const [validatorState, setValidatorState] = useState('IDLE') // IDLE, VALIDATING, APPROVED

  // Initial Seat Layout
  const initialSeats = [
    { id: '1A', row: 1, side: 'L', type: 'Driver Compartment', occupied: true, occupant: 'Driver Manjunath K' },
    { id: '1B', row: 1, side: 'R', type: 'Conductor Seat', occupied: true, occupant: 'Conductor Ramesh B' },
    { id: '2A', row: 2, side: 'L', type: 'Priority (Ladies)', occupied: true, occupant: 'Sunita Rao (Pass #BP202611)' },
    { id: '2B', row: 2, side: 'L', type: 'Priority (Ladies)', occupied: true, occupant: 'Kavitha M' },
    { id: '2C', row: 2, side: 'R', type: 'Priority (Senior)', occupied: false, occupant: 'Available' },
    { id: '2D', row: 2, side: 'R', type: 'Priority (Senior)', occupied: true, occupant: 'Ramanathan G' },
    { id: '3A', row: 3, side: 'L', type: 'Student Pass Holder', occupied: true, occupant: 'Harshith Kumar (You)' },
    { id: '3B', row: 3, side: 'L', type: 'Regular', occupied: false, occupant: 'Available' },
    { id: '3C', row: 3, side: 'R', type: 'Regular', occupied: true, occupant: 'Pranav Sharma' },
    { id: '3D', row: 3, side: 'R', type: 'Regular', occupied: true, occupant: 'Karthik N' },
    { id: '4A', row: 4, side: 'L', type: 'Regular', occupied: false, occupant: 'Available' },
    { id: '4B', row: 4, side: 'L', type: 'Regular', occupied: true, occupant: 'Deepak V' },
    { id: '4C', row: 4, side: 'R', type: 'Regular', occupied: false, occupant: 'Available' },
    { id: '4D', row: 4, side: 'R', type: 'Regular', occupied: true, occupant: 'Mohammed Tariq' },
  ]

  const handleTapPass = () => {
    setValidatorState('VALIDATING')

    // Web Audio Chime
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(587.33, ctx.currentTime) // D5
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.08) // A5
      gain.gain.setValueAtTime(0.3, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start()
      osc.stop(ctx.currentTime + 0.35)
    } catch (ignored) {}

    setTimeout(() => {
      setValidatorState('APPROVED')
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#10b981', '#38bdf8', '#fbbf24'],
      })
      setTimeout(() => setValidatorState('IDLE'), 3500)
    }, 400)
  }

  useEffect(() => {
    setSelectedSeat(initialSeats[6]) // Harshith's seat by default

    const container = mountRef.current
    if (!container) return

    const width = container.clientWidth
    const heightPx = container.clientHeight || 460

    // 1. Scene, Camera, Renderer
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x0f172a)

    const camera = new THREE.PerspectiveCamera(45, width / heightPx, 0.1, 100)
    camera.position.set(0, 7.5, 12.5)
    camera.lookAt(0, 1.5, 0)

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setSize(width, heightPx)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    container.appendChild(renderer.domElement)

    // 2. Interior Ambient & Warm Overhead Tube Lights
    const ambientLight = new THREE.AmbientLight(0xfffbeb, 1.2)
    scene.add(ambientLight)

    const tubeLight1 = new THREE.PointLight(0xffedd5, 1.8, 12)
    tubeLight1.position.set(0, 4.2, 4)
    scene.add(tubeLight1)

    const tubeLight2 = new THREE.PointLight(0xffedd5, 1.8, 12)
    tubeLight2.position.set(0, 4.2, -4)
    scene.add(tubeLight2)

    // 3. Bus Interior Cabin Shell (Floor, Ceiling, Side Walls)
    const floorGeo = new THREE.BoxGeometry(5.2, 0.2, 16)
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x334155, // Non-slip gray transit flooring
      roughness: 0.9,
    })
    const floor = new THREE.Mesh(floorGeo, floorMat)
    floor.position.y = 0
    floor.receiveShadow = true
    scene.add(floor)

    // Yellow Aisle Safety Strip
    const stripGeo = new THREE.BoxGeometry(0.8, 0.02, 15)
    const stripMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    const strip = new THREE.Mesh(stripGeo, stripMat)
    strip.position.set(0, 0.11, 0)
    scene.add(strip)

    // Side Walls & Windows
    const wallGeo = new THREE.BoxGeometry(0.15, 3.8, 16)
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 })

    const leftWall = new THREE.Mesh(wallGeo, wallMat)
    leftWall.position.set(-2.6, 1.9, 0)
    scene.add(leftWall)

    const rightWall = new THREE.Mesh(wallGeo, wallMat)
    rightWall.position.set(2.6, 1.9, 0)
    scene.add(rightWall)

    // Windows cutouts on walls (panoramic glass)
    const windowGeo = new THREE.BoxGeometry(0.2, 1.6, 13)
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0369a1,
      metalness: 0.9,
      roughness: 0.1,
      transparent: true,
      opacity: 0.45,
    })
    const leftWin = new THREE.Mesh(windowGeo, glassMat)
    leftWin.position.set(-2.6, 2.5, 0)
    scene.add(leftWin)

    const rightWin = new THREE.Mesh(windowGeo, glassMat)
    rightWin.position.set(2.6, 2.5, 0)
    scene.add(rightWin)

    // Overhead Stainless Steel Handrails
    const railGeo = new THREE.CylinderGeometry(0.04, 0.04, 15, 16)
    const railMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.9, roughness: 0.1 })

    const railLeft = new THREE.Mesh(railGeo, railMat)
    railLeft.rotation.x = Math.PI / 2
    railLeft.position.set(-0.85, 3.4, 0)
    scene.add(railLeft)

    const railRight = new THREE.Mesh(railGeo, railMat)
    railRight.rotation.x = Math.PI / 2
    railRight.position.set(0.85, 3.4, 0)
    scene.add(railRight)

    // Grab Straps (Hanging Rings)
    const strapGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.45)
    const strapMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b }) // Yellow grab straps

    for (let z = -5.5; z <= 5.5; z += 1.4) {
      const sL = new THREE.Mesh(strapGeo, strapMat)
      sL.position.set(-0.85, 3.15, z)
      scene.add(sL)

      const sR = new THREE.Mesh(strapGeo, strapMat)
      sR.position.set(0.85, 3.15, z)
      scene.add(sR)
    }

    // 4. Contactless Ticket Validator Stand (Near Front Entrance)
    const validatorGroup = new THREE.Group()
    validatorGroup.position.set(-1.4, 0, 5.8)

    // Pole
    const vPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2), railMat)
    vPole.position.y = 1.1
    validatorGroup.add(vPole)

    // Validator Machine Unit
    const vBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.65, 0.35),
      new THREE.MeshStandardMaterial({ color: 0x090d16, metalness: 0.8, roughness: 0.3 })
    )
    vBox.position.y = 2.1
    validatorGroup.add(vBox)

    // Tap Screen / NFC Target
    const vScreenMat = new THREE.MeshBasicMaterial({
      color: validatorState === 'APPROVED' ? 0x10b981 : 0x0284c7,
    })
    const vScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.32), vScreenMat)
    vScreen.position.set(0, 2.15, 0.18)
    validatorGroup.add(vScreen)

    // Validator dynamic light
    const vLight = new THREE.PointLight(
      validatorState === 'APPROVED' ? 0x10b981 : 0x0284c7,
      2,
      4
    )
    vLight.position.set(0, 2.2, 0.4)
    validatorGroup.add(vLight)

    scene.add(validatorGroup)

    // 5. 3D Passenger Seats Generation
    const seatMeshes = []
    const seatBaseGeo = new THREE.BoxGeometry(0.65, 0.75, 0.6)
    const seatBackGeo = new THREE.BoxGeometry(0.65, 0.85, 0.15)
    const legGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.65)

    // Materials per seat type
    const regularMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.7 })
    const ladiesMat = new THREE.MeshStandardMaterial({ color: 0xd946ef, roughness: 0.7 })
    const seniorMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.7 })
    const userMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      roughness: 0.5,
      emissive: 0x047857,
      emissiveIntensity: 0.4,
    })

    const seatCoords = [
      { id: '2A', x: -1.85, z: 4.2, mat: ladiesMat },
      { id: '2B', x: -1.15, z: 4.2, mat: ladiesMat },
      { id: '2C', x: 1.15, z: 4.2, mat: seniorMat },
      { id: '2D', x: 1.85, z: 4.2, mat: seniorMat },

      { id: '3A', x: -1.85, z: 2.4, mat: userMat }, // Harshith
      { id: '3B', x: -1.15, z: 2.4, mat: regularMat },
      { id: '3C', x: 1.15, z: 2.4, mat: regularMat },
      { id: '3D', x: 1.85, z: 2.4, mat: regularMat },

      { id: '4A', x: -1.85, z: 0.6, mat: regularMat },
      { id: '4B', x: -1.15, z: 0.6, mat: regularMat },
      { id: '4C', x: 1.15, z: 0.6, mat: regularMat },
      { id: '4D', x: 1.85, z: 0.6, mat: regularMat },

      { id: '5A', x: -1.85, z: -1.2, mat: regularMat },
      { id: '5B', x: -1.15, z: -1.2, mat: regularMat },
      { id: '5C', x: 1.15, z: -1.2, mat: regularMat },
      { id: '5D', x: 1.85, z: -1.2, mat: regularMat },

      { id: '6A', x: -1.85, z: -3.0, mat: regularMat },
      { id: '6B', x: -1.15, z: -3.0, mat: regularMat },
      { id: '6C', x: 1.15, z: -3.0, mat: regularMat },
      { id: '6D', x: 1.85, z: -3.0, mat: regularMat },
    ]

    seatCoords.forEach((coord) => {
      const seatGroup = new THREE.Group()
      seatGroup.position.set(coord.x, 0.4, coord.z)

      // Base Cushion
      const base = new THREE.Mesh(seatBaseGeo, coord.mat)
      base.position.y = 0.4
      base.castShadow = true
      seatGroup.add(base)

      // Backrest
      const back = new THREE.Mesh(seatBackGeo, coord.mat)
      back.position.set(0, 1.05, 0.24)
      seatGroup.add(back)

      // Support Leg
      const leg = new THREE.Mesh(legGeo, railMat)
      leg.position.y = 0.1
      seatGroup.add(leg)

      // Headrest top accent
      const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.16), railMat)
      headrest.position.set(0, 1.5, 0.24)
      seatGroup.add(headrest)

      const seatInfo = initialSeats.find((s) => s.id === coord.id) || {
        id: coord.id,
        type: 'Regular Seat',
        occupied: Math.random() > 0.4,
        occupant: 'Pass Holder',
      }

      seatGroup.userData = seatInfo
      scene.add(seatGroup)
      seatMeshes.push(seatGroup)
    })

    // 6. Interactive Raycasting & Mouse Controls
    const raycaster = new THREE.Raycaster()
    const mouse = new THREE.Vector2()
    let isDragging = false
    let prevX = 0
    let prevY = 0
    let rotX = 0.45
    let rotY = 0.0

    const onMouseDown = (e) => {
      isDragging = false
      prevX = e.clientX
      prevY = e.clientY
    }

    const onMouseMove = (e) => {
      const deltaX = e.clientX - prevX
      const deltaY = e.clientY - prevY
      if (Math.abs(deltaX) > 2 || Math.abs(deltaY) > 2) {
        isDragging = true
        rotY += deltaX * 0.005
        rotX = Math.max(0.1, Math.min(1.2, rotX + deltaY * 0.005))
        prevX = e.clientX
        prevY = e.clientY
      }

      const rect = container.getBoundingClientRect()
      mouse.x = ((e.clientX - rect.left) / width) * 2 - 1
      mouse.y = -((e.clientY - rect.top) / heightPx) * 2 + 1
      raycaster.setFromCamera(mouse, camera)
      const hits = raycaster.intersectObjects(
        seatMeshes.flatMap((s) => s.children),
        true
      )
      container.style.cursor = hits.length > 0 ? 'pointer' : isDragging ? 'grabbing' : 'grab'
    }

    const onMouseUp = () => {
      if (!isDragging) {
        raycaster.setFromCamera(mouse, camera)
        for (let i = 0; i < seatMeshes.length; i++) {
          const hits = raycaster.intersectObjects(seatMeshes[i].children, true)
          if (hits.length > 0) {
            setSelectedSeat(seatMeshes[i].userData)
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

      // Orbital camera around center
      const radius = 13.5
      camera.position.x = radius * Math.sin(rotY) * Math.cos(rotX)
      camera.position.y = radius * Math.sin(rotX) + 2.5
      camera.position.z = radius * Math.cos(rotY) * Math.cos(rotX)
      camera.lookAt(0, 1.8, 0)

      // Slight bus ride gentle vibration
      floor.position.y = Math.sin(time * 6) * 0.015

      renderer.render(scene, camera)
    }

    animate()

    const handleResize = () => {
      if (!container) return
      const w = container.clientWidth
      const h = container.clientHeight || 460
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
  }, [validatorState])

  return (
    <div
      className="relative w-full rounded-3xl overflow-hidden border border-slate-800 bg-slate-950 shadow-2xl select-none"
      style={{ height }}
    >
      {/* 3D Interior Canvas */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Header Info */}
      <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
        <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-2xl bg-slate-900/90 backdrop-blur-md border border-slate-700/60 shadow-lg text-xs font-bold text-white">
          <Bus className="h-4 w-4 text-emerald-400" />
          <span>ON-BOARD PASSENGER CABIN & SEAT MAP (3D)</span>
        </div>
      </div>

      {/* Interactive Contactless Validator Button (Top Right) */}
      <div className="absolute top-4 right-4 z-10 flex items-center gap-3">
        <button
          onClick={handleTapPass}
          disabled={validatorState === 'VALIDATING'}
          className={`flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-bold shadow-lg transition-all ${
            validatorState === 'APPROVED'
              ? 'bg-emerald-500 text-white animate-bounce'
              : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-blue-500/30'
          }`}
        >
          <Sparkles className="h-4 w-4 text-amber-300" />
          <span>
            {validatorState === 'APPROVED'
              ? '✓ SMART PASS VALIDATED!'
              : 'Tap Pass on Smart Validator (Sound FX)'}
          </span>
        </button>
      </div>

      {/* Selected Seat Inspector Overlay */}
      {selectedSeat && (
        <div className="absolute bottom-4 left-4 z-10 p-4 rounded-2xl bg-slate-900/90 backdrop-blur-xl border border-blue-500/40 text-white max-w-xs shadow-2xl animate-scale-up">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <span className="font-mono text-sm font-black text-blue-400">
              SEAT {selectedSeat.id}
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                selectedSeat.occupied
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'bg-slate-700 text-slate-300'
              }`}
            >
              {selectedSeat.occupied ? 'OCCUPIED' : 'VACANT'}
            </span>
          </div>

          <div className="mt-2 text-xs space-y-1">
            <p className="font-semibold text-slate-200">{selectedSeat.type}</p>
            <p className="text-[11px] text-slate-400">
              Assigned Passenger: <span className="text-white font-medium">{selectedSeat.occupant}</span>
            </p>
          </div>

          <div className="mt-2.5 pt-2 border-t border-slate-800 flex items-center justify-between text-[10px] text-slate-400">
            <span>BMTC Electric Vajra · 45 Seats</span>
            <span className="text-emerald-400 font-bold">AC Active</span>
          </div>
        </div>
      )}

      {/* Legend & Instructions */}
      <div className="absolute bottom-4 right-4 z-10 flex items-center gap-3 bg-slate-900/70 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-slate-800 text-[10px] text-slate-300 pointer-events-none">
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-blue-600" /> Regular
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-fuchsia-500" /> Ladies
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-amber-500" /> Senior
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-emerald-500" /> Your Seat
        </span>
      </div>
    </div>
  )
}

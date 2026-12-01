import * as THREE from 'three'

/**
 * Creates an ultra-detailed, realistic 3D City Bus model (BMTC Volvo / Electric Transit).
 * Includes:
 * - Contoured aerodynamic chassis with wheel arches & bumper
 * - Front panoramic windshield with wipers
 * - Tinted passenger windows showing 3D interior seats & driver cabin
 * - Dual passenger entry/exit doors with glass panes
 * - Roof-mounted AC unit with cooling fan grilles
 * - Alloy wheels with rubber tires & center hubcaps (rotatable)
 * - Side rearview mirrors
 * - Procedural glowing LED destination signs (Front, Side, Rear)
 * - Working headlights, turn signals, taillights, and interior ambient glow
 */
export function createDetailedBus({
  color = 0x1e40af, // Royal BMTC Transit Blue
  stripeColor = 0x38bdf8,
  destinationText = '500-D KBS ⇄ SILK BOARD',
  scale = 1.0,
} = {}) {
  const bus = new THREE.Group()

  // 1. Textures for LED Destination Displays
  const createLEDTexture = (text, width = 512, height = 96) => {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')

    ctx.fillStyle = '#05070f'
    ctx.fillRect(0, 0, width, height)

    // Dot-matrix grid pattern
    ctx.fillStyle = '#0f172a'
    for (let x = 0; x < width; x += 4) {
      for (let y = 0; y < height; y += 4) {
        ctx.fillRect(x, y, 2, 2)
      }
    }

    // Glowing Amber LED Text
    ctx.fillStyle = '#f59e0b'
    ctx.font = 'bold 38px monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.shadowColor = '#fbbf24'
    ctx.shadowBlur = 12
    ctx.fillText(text, width / 2, height / 2)

    const texture = new THREE.CanvasTexture(canvas)
    texture.minFilter = THREE.LinearFilter
    return texture
  }

  // 2. Materials
  const bodyPaintMat = new THREE.MeshStandardMaterial({
    color: color,
    metalness: 0.65,
    roughness: 0.25,
  })

  const whitePaintMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    metalness: 0.5,
    roughness: 0.3,
  })

  const blackTrimMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.8,
    metalness: 0.2,
  })

  const darkGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1329,
    metalness: 0.9,
    roughness: 0.1,
    transparent: true,
    opacity: 0.75,
    transmission: 0.4,
    ior: 1.5,
  })

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.95,
    roughness: 0.1,
  })

  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.9,
    metalness: 0.1,
  })

  const seatMat = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    roughness: 0.8,
  })

  const driverSeatMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.7,
  })

  // 3. Main Chassis & Lower Body
  // Lower body (length 11.2, height 2.6, width 3.6)
  const lowerBodyGeo = new THREE.BoxGeometry(3.6, 1.4, 11.2)
  const lowerBody = new THREE.Mesh(lowerBodyGeo, bodyPaintMat)
  lowerBody.position.y = 1.3
  lowerBody.castShadow = true
  lowerBody.receiveShadow = true
  bus.add(lowerBody)

  // White upper body shell around windows
  const upperBodyGeo = new THREE.BoxGeometry(3.6, 1.3, 11.2)
  const upperBody = new THREE.Mesh(upperBodyGeo, whitePaintMat)
  upperBody.position.y = 2.65
  upperBody.castShadow = true
  bus.add(upperBody)

  // Curved Aerodynamic Roof
  const roofGeo = new THREE.BoxGeometry(3.55, 0.45, 11.1)
  const roof = new THREE.Mesh(roofGeo, bodyPaintMat)
  roof.position.y = 3.5
  bus.add(roof)

  // Front Aerodynamic Nose
  const frontNoseGeo = new THREE.CylinderGeometry(1.8, 1.8, 2.6, 16, 1, false, -Math.PI / 2, Math.PI)
  const frontNose = new THREE.Mesh(frontNoseGeo, bodyPaintMat)
  frontNose.rotation.z = Math.PI / 2
  frontNose.position.set(0, 1.9, 5.6)
  frontNose.scale.set(1, 0.35, 1)
  bus.add(frontNose)

  // Front & Rear Bumpers
  const frontBumperGeo = new THREE.BoxGeometry(3.65, 0.5, 0.6)
  const frontBumper = new THREE.Mesh(frontBumperGeo, blackTrimMat)
  frontBumper.position.set(0, 0.85, 5.7)
  bus.add(frontBumper)

  const rearBumperGeo = new THREE.BoxGeometry(3.65, 0.5, 0.6)
  const rearBumper = new THREE.Mesh(rearBumperGeo, blackTrimMat)
  rearBumper.position.set(0, 0.85, -5.7)
  bus.add(rearBumper)

  // BMTC Side Accent Stripe
  const stripeGeo = new THREE.BoxGeometry(3.64, 0.2, 11.1)
  const stripeMat = new THREE.MeshBasicMaterial({ color: stripeColor })
  const stripe = new THREE.Mesh(stripeGeo, stripeMat)
  stripe.position.y = 1.85
  bus.add(stripe)

  // 4. Windows
  // Front Curved Windshield
  const frontWindshieldGeo = new THREE.PlaneGeometry(3.3, 1.25)
  const frontWindshield = new THREE.Mesh(frontWindshieldGeo, darkGlassMat)
  frontWindshield.position.set(0, 2.7, 5.62)
  bus.add(frontWindshield)

  // Windshield Center Pillar & Wipers
  const wiperGeo = new THREE.BoxGeometry(0.04, 0.65, 0.05)
  const wiper1 = new THREE.Mesh(wiperGeo, blackTrimMat)
  wiper1.position.set(-0.6, 2.35, 5.66)
  wiper1.rotation.z = -0.3
  bus.add(wiper1)

  const wiper2 = new THREE.Mesh(wiperGeo, blackTrimMat)
  wiper2.position.set(0.6, 2.35, 5.66)
  wiper2.rotation.z = -0.3
  bus.add(wiper2)

  // Rear Window
  const rearWindowGeo = new THREE.PlaneGeometry(3.1, 1.1)
  const rearWindow = new THREE.Mesh(rearWindowGeo, darkGlassMat)
  rearWindow.position.set(0, 2.7, -5.62)
  rearWindow.rotation.y = Math.PI
  bus.add(rearWindow)

  // Side Windows (Left & Right Panoramic Glass Strips)
  const sideGlassGeo = new THREE.BoxGeometry(3.66, 1.15, 8.8)
  const sideWindows = new THREE.Mesh(sideGlassGeo, darkGlassMat)
  sideWindows.position.set(0, 2.7, -0.3)
  bus.add(sideWindows)

  // Black Window Pillars (Vertical separators for realistic panes)
  for (let z = -4.2; z <= 3.8; z += 1.8) {
    const pillarGeo = new THREE.BoxGeometry(3.68, 1.18, 0.12)
    const pillar = new THREE.Mesh(pillarGeo, blackTrimMat)
    pillar.position.set(0, 2.7, z)
    bus.add(pillar)
  }

  // 5. Interior (Seats, Aisle, Driver Cabin)
  const interiorGroup = new THREE.Group()

  // Interior Floor
  const floorGeo = new THREE.BoxGeometry(3.3, 0.1, 10.4)
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 })
  const floor = new THREE.Mesh(floorGeo, floorMat)
  floor.position.y = 1.95
  interiorGroup.add(floor)

  // Driver Cockpit Dashboard
  const dashGeo = new THREE.BoxGeometry(1.4, 0.65, 0.9)
  const dashMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.8 })
  const dash = new THREE.Mesh(dashGeo, dashMat)
  dash.position.set(0.85, 2.3, 4.9)
  interiorGroup.add(dash)

  // Steering Wheel
  const wheelTorus = new THREE.TorusGeometry(0.22, 0.04, 8, 16)
  const steeringWheel = new THREE.Mesh(wheelTorus, blackTrimMat)
  steeringWheel.position.set(0.85, 2.65, 4.5)
  steeringWheel.rotation.x = Math.PI / 4
  interiorGroup.add(steeringWheel)

  // Driver Seat
  const dSeatGeo = new THREE.BoxGeometry(0.55, 0.65, 0.55)
  const dSeat = new THREE.Mesh(dSeatGeo, driverSeatMat)
  dSeat.position.set(0.85, 2.35, 4.1)
  interiorGroup.add(dSeat)

  // Passenger Seat Rows (2x2 seating layout)
  const seatGeo = new THREE.BoxGeometry(0.5, 0.55, 0.45)
  for (let z = -4.6; z <= 3.2; z += 1.1) {
    // Left row (pair)
    const sL1 = new THREE.Mesh(seatGeo, seatMat)
    sL1.position.set(-1.25, 2.3, z)
    interiorGroup.add(sL1)

    const sL2 = new THREE.Mesh(seatGeo, seatMat)
    sL2.position.set(-0.7, 2.3, z)
    interiorGroup.add(sL2)

    // Right row (pair, skipping door spaces)
    if (Math.abs(z - 1.2) > 0.6 && Math.abs(z - 4.1) > 0.6) {
      const sR1 = new THREE.Mesh(seatGeo, seatMat)
      sR1.position.set(0.7, 2.3, z)
      interiorGroup.add(sR1)

      const sR2 = new THREE.Mesh(seatGeo, seatMat)
      sR2.position.set(1.25, 2.3, z)
      interiorGroup.add(sR2)
    }
  }

  // Soft Interior Ambient Lighting
  const interiorLight1 = new THREE.PointLight(0xffedd5, 1.2, 7)
  interiorLight1.position.set(0, 3.2, 1.5)
  interiorGroup.add(interiorLight1)

  const interiorLight2 = new THREE.PointLight(0xffedd5, 1.2, 7)
  interiorLight2.position.set(0, 3.2, -2.5)
  interiorGroup.add(interiorLight2)

  bus.add(interiorGroup)

  // 6. Passenger Doors (Front & Center Folding Doors on Left/Right side)
  const doorGeo = new THREE.BoxGeometry(0.08, 1.9, 0.95)
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7 })

  // Left side door (Indian left-hand traffic boarding side)
  const frontDoor = new THREE.Mesh(doorGeo, doorMat)
  frontDoor.position.set(-1.81, 2.15, 3.9)
  bus.add(frontDoor)

  const centerDoor = new THREE.Mesh(doorGeo, doorMat)
  centerDoor.position.set(-1.81, 2.15, 0.5)
  bus.add(centerDoor)

  // 7. Roof AC Unit & Emergency Hatches
  const acUnitGeo = new THREE.BoxGeometry(2.4, 0.55, 3.8)
  const acUnitMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    metalness: 0.6,
    roughness: 0.4,
  })
  const acUnit = new THREE.Mesh(acUnitGeo, acUnitMat)
  acUnit.position.set(0, 3.95, -0.6)
  acUnit.castShadow = true
  bus.add(acUnit)

  // AC Grilles / Fans (Circles)
  const fanGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.05, 16)
  const fanMat = new THREE.MeshBasicMaterial({ color: 0x1e293b })

  const fan1 = new THREE.Mesh(fanGeo, fanMat)
  fan1.position.set(0, 4.25, -1.6)
  bus.add(fan1)

  const fan2 = new THREE.Mesh(fanGeo, fanMat)
  fan2.position.set(0, 4.25, 0.4)
  bus.add(fan2)

  // Roof Escape Hatches
  const hatchGeo = new THREE.BoxGeometry(1.2, 0.08, 1.2)
  const hatchMat = new THREE.MeshStandardMaterial({ color: 0xdc2626 }) // Red hatch
  const hatch1 = new THREE.Mesh(hatchGeo, hatchMat)
  hatch1.position.set(0, 3.75, 3.2)
  bus.add(hatch1)

  const hatch2 = new THREE.Mesh(hatchGeo, hatchMat)
  hatch2.position.set(0, 3.75, -4.2)
  bus.add(hatch2)

  // 8. Wheels (Detailed Tires + Alloy Rims + Hubcaps)
  const wheels = []
  const createWheel = () => {
    const wGroup = new THREE.Group()

    // Outer Rubber Tire
    const tireGeo = new THREE.CylinderGeometry(0.78, 0.78, 0.48, 20)
    const tire = new THREE.Mesh(tireGeo, rubberMat)
    tire.castShadow = true
    wGroup.add(tire)

    // Inner Metallic Alloy Rim
    const rimGeo = new THREE.CylinderGeometry(0.52, 0.52, 0.5, 16)
    const rim = new THREE.Mesh(rimGeo, chromeMat)
    wGroup.add(rim)

    // Hubcap center nut
    const capGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.54, 8)
    const cap = new THREE.Mesh(capGeo, blackTrimMat)
    wGroup.add(cap)

    wGroup.rotation.z = Math.PI / 2
    return wGroup
  }

  const wheelCoords = [
    [-1.75, 0.78, 3.6],  // Front Left
    [1.75, 0.78, 3.6],   // Front Right
    [-1.75, 0.78, -3.2], // Rear Left Outer
    [1.75, 0.78, -3.2],  // Rear Right Outer
  ]

  wheelCoords.forEach(([x, y, z]) => {
    const wheel = createWheel()
    wheel.position.set(x, y, z)
    bus.add(wheel)
    wheels.push(wheel)
  })

  // 9. Side View Mirrors
  const mirrorGeo = new THREE.BoxGeometry(0.18, 0.45, 0.25)
  const mirrorMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.8 })

  const leftMirror = new THREE.Mesh(mirrorGeo, mirrorMat)
  leftMirror.position.set(-2.0, 2.8, 5.4)
  bus.add(leftMirror)

  const rightMirror = new THREE.Mesh(mirrorGeo, mirrorMat)
  rightMirror.position.set(2.0, 2.8, 5.4)
  bus.add(rightMirror)

  // Mirror arms
  const armGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.45)
  const leftArm = new THREE.Mesh(armGeo, blackTrimMat)
  leftArm.rotation.z = Math.PI / 3
  leftArm.position.set(-1.88, 2.65, 5.3)
  bus.add(leftArm)

  const rightArm = new THREE.Mesh(armGeo, blackTrimMat)
  rightArm.rotation.z = -Math.PI / 3
  rightArm.position.set(1.88, 2.65, 5.3)
  bus.add(rightArm)

  // 10. Front & Rear LED Destination Display Boards
  const ledTex = createLEDTexture(destinationText)
  const ledBoardMat = new THREE.MeshBasicMaterial({ map: ledTex })

  // Front Destination Board (above windshield)
  const frontLedGeo = new THREE.PlaneGeometry(2.8, 0.5)
  const frontLed = new THREE.Mesh(frontLedGeo, ledBoardMat)
  frontLed.position.set(0, 3.55, 5.61)
  bus.add(frontLed)

  // Side Route Display
  const sideLedTex = createLEDTexture(destinationText, 384, 80)
  const sideLedGeo = new THREE.PlaneGeometry(1.8, 0.38)
  const sideLed = new THREE.Mesh(sideLedGeo, new THREE.MeshBasicMaterial({ map: sideLedTex }))
  sideLed.position.set(-1.82, 3.35, 1.8)
  sideLed.rotation.y = -Math.PI / 2
  bus.add(sideLed)

  // Rear Route Number Plate
  const rearLedTex = createLEDTexture(destinationText.split(' ')[0] || '500-D', 160, 80)
  const rearLedGeo = new THREE.PlaneGeometry(0.9, 0.45)
  const rearLed = new THREE.Mesh(rearLedGeo, new THREE.MeshBasicMaterial({ map: rearLedTex }))
  rearLed.position.set(0, 3.45, -5.62)
  rearLed.rotation.y = Math.PI
  bus.add(rearLed)

  // License Plate: KA-01-FA-1092
  const plateGeo = new THREE.PlaneGeometry(1.1, 0.28)
  const plateCanvas = document.createElement('canvas')
  plateCanvas.width = 256
  plateCanvas.height = 64
  const pctx = plateCanvas.getContext('2d')
  pctx.fillStyle = '#facc15' // Indian yellow commercial plate
  pctx.fillRect(0, 0, 256, 64)
  pctx.fillStyle = '#000000'
  pctx.font = 'bold 30px monospace'
  pctx.textAlign = 'center'
  pctx.textBaseline = 'middle'
  pctx.fillText('KA-01-FA-1092', 128, 32)

  const plateTex = new THREE.CanvasTexture(plateCanvas)
  const plateMat = new THREE.MeshBasicMaterial({ map: plateTex })

  const frontPlate = new THREE.Mesh(plateGeo, plateMat)
  frontPlate.position.set(0, 0.85, 6.01)
  bus.add(frontPlate)

  const rearPlate = new THREE.Mesh(plateGeo, plateMat)
  rearPlate.position.set(0, 0.85, -6.01)
  rearPlate.rotation.y = Math.PI
  bus.add(rearPlate)

  // 11. Lighting (Projector Headlights & Taillights)
  // Dual LED Headlights
  const headLightMat = new THREE.MeshBasicMaterial({ color: 0xffffff })
  const hlGeo = new THREE.CircleGeometry(0.24, 16)

  const hlL = new THREE.Mesh(hlGeo, headLightMat)
  hlL.position.set(-1.25, 1.25, 5.75)
  bus.add(hlL)

  const hlR = new THREE.Mesh(hlGeo, headLightMat)
  hlR.position.set(1.25, 1.25, 5.75)
  bus.add(hlR)

  // Headlight PointLights projecting beams forward
  const lightBeamL = new THREE.PointLight(0xfffbeb, 4, 22)
  lightBeamL.position.set(-1.25, 1.25, 6.2)
  bus.add(lightBeamL)

  const lightBeamR = new THREE.PointLight(0xfffbeb, 4, 22)
  lightBeamR.position.set(1.25, 1.25, 6.2)
  bus.add(lightBeamR)

  // Amber Turn Signals
  const turnMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b })
  const turnL = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.14), turnMat)
  turnL.position.set(-1.6, 1.25, 5.74)
  bus.add(turnL)

  const turnR = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.14), turnMat)
  turnR.position.set(1.6, 1.25, 5.74)
  bus.add(turnR)

  // Red Tail / Brake Lights
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 })
  const tailL = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.7), tailMat)
  tailL.position.set(-1.45, 1.45, -5.72)
  tailL.rotation.y = Math.PI
  bus.add(tailL)

  const tailR = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.7), tailMat)
  tailR.position.set(1.45, 1.45, -5.72)
  tailR.rotation.y = Math.PI
  bus.add(tailR)

  const tailGlow = new THREE.PointLight(0xef4444, 2, 8)
  tailGlow.position.set(0, 1.45, -6.0)
  bus.add(tailGlow)

  // Underglow Accent
  const underglow = new THREE.PointLight(color, 2.5, 9)
  underglow.position.set(0, 0.4, 0)
  bus.add(underglow)

  // Scale adjustment
  bus.scale.set(scale, scale, scale)

  return {
    group: bus,
    wheels: wheels,
    rotateWheels: (speed = 0.05) => {
      wheels.forEach((w) => {
        w.rotation.x += speed
      })
    },
  }
}

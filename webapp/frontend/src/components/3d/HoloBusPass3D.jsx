import React, { useState, useRef } from 'react'
import confetti from 'canvas-confetti'
import { CheckCircle2, RotateCw, Sparkles, Shield, QrCode, Bus } from 'lucide-react'

/**
 * Interactive 3D Holographic Tilt Bus Pass Card
 * Features:
 * - 3D physics-based mouse-following card tilt with smooth spring damping
 * - Dynamic rainbow holographic sheen reflection that shifts with the viewing angle
 * - Metallic embedded gold microchip & security hologram badge
 * - 3D Card flip animation (Front side: Digital QR pass; Back side: Magnetic stripe & terms)
 * - Confetti celebration burst on interactive pass validation
 */
export default function HoloBusPass3D({ pass }) {
  const cardRef = useRef(null)
  const [rotateX, setRotateX] = useState(0)
  const [rotateY, setRotateY] = useState(0)
  const [glarePos, setGlarePos] = useState({ x: 50, y: 50, opacity: 0 })
  const [isFlipped, setIsFlipped] = useState(false)

  if (!pass) return null

  const handleMouseMove = (e) => {
    if (!cardRef.current || isFlipped) return
    const rect = cardRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top

    const centerX = rect.width / 2
    const centerY = rect.height / 2

    // Max rotation 18 degrees
    const rX = -((y - centerY) / centerY) * 16
    const rY = ((x - centerX) / centerX) * 16

    setRotateX(rX)
    setRotateY(rY)
    setGlarePos({
      x: (x / rect.width) * 100,
      y: (y / rect.height) * 100,
      opacity: 0.65,
    })
  }

  const handleMouseLeave = () => {
    setRotateX(0)
    setRotateY(0)
    setGlarePos((prev) => ({ ...prev, opacity: 0 }))
  }

  const handleCelebrate = (e) => {
    e.stopPropagation()
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'],
    })
  }

  return (
    <div className="flex flex-col items-center">
      {/* 3D Perspective Container */}
      <div
        className="w-full max-w-lg select-none"
        style={{ perspective: '1200px' }}
      >
        <div
          ref={cardRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          onClick={() => setIsFlipped(!isFlipped)}
          className="relative w-full aspect-[1.65/1] rounded-3xl transition-transform duration-300 cursor-pointer shadow-[0_25px_60px_-15px_rgba(30,58,95,0.4)]"
          style={{
            transformStyle: 'preserve-3d',
            transform: isFlipped
              ? 'rotateY(180deg)'
              : `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
            transition: isFlipped
              ? 'transform 0.6s cubic-bezier(0.4, 0, 0.2, 1)'
              : 'transform 0.1s ease-out',
          }}
        >
          {/* ================= CARD FRONT ================= */}
          <div
            className="absolute inset-0 rounded-3xl overflow-hidden p-6 sm:p-7 flex flex-col justify-between text-white backface-hidden border border-white/20 shadow-2xl"
            style={{
              backfaceVisibility: 'hidden',
              background:
                'linear-gradient(135deg, #0f172a 0%, #1e3a5f 45%, #1d4ed8 75%, #0f172a 100%)',
            }}
          >
            {/* Dynamic Iridescent Holographic Sheen */}
            <div
              className="absolute inset-0 pointer-events-none transition-opacity duration-300 mix-blend-color-dodge"
              style={{
                opacity: glarePos.opacity,
                background: `radial-gradient(circle at ${glarePos.x}% ${glarePos.y}%, rgba(255,255,255,0.85) 0%, rgba(56,189,248,0.4) 25%, rgba(236,72,153,0.3) 50%, transparent 80%)`,
              }}
            />

            {/* Geometric watermark lines */}
            <div className="absolute -right-16 -bottom-16 w-64 h-64 border-8 border-white/5 rounded-full pointer-events-none" />
            <div className="absolute right-20 -top-20 w-48 h-48 border-4 border-white/5 rounded-full pointer-events-none" />

            {/* Top row */}
            <div className="relative z-10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-blue-500/30 backdrop-blur-md border border-white/30 flex items-center justify-center text-white shadow-inner">
                  <Bus className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-xs font-black tracking-widest uppercase text-white">
                    BANGALORE TRANSIT
                  </h4>
                  <p className="text-[10px] text-blue-200 font-semibold tracking-wider uppercase">
                    Student Mobility Pass
                  </p>
                </div>
              </div>

              {/* Holographic Security Seal */}
              <div className="flex items-center gap-2">
                <div className="px-2.5 py-1 rounded-full bg-emerald-500/20 backdrop-blur-md border border-emerald-400/40 text-[10px] font-bold text-emerald-300 flex items-center gap-1.5 shadow-sm">
                  <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                  VERIFIED ACTIVE
                </div>
              </div>
            </div>

            {/* Middle Section: Smart Chip & Corridor */}
            <div className="relative z-10 flex items-center justify-between my-2">
              <div className="flex items-center gap-4">
                {/* 3D Gold Smart Chip */}
                <div className="w-12 h-9 rounded-lg bg-gradient-to-br from-amber-200 via-amber-400 to-amber-600 border border-amber-300/60 p-1.5 shadow-md flex flex-col justify-between">
                  <div className="w-full h-1 bg-amber-700/30 rounded-full" />
                  <div className="flex justify-between w-full">
                    <div className="w-2.5 h-2.5 rounded-sm border border-amber-800/40" />
                    <div className="w-2.5 h-2.5 rounded-sm border border-amber-800/40" />
                  </div>
                  <div className="w-full h-1 bg-amber-700/30 rounded-full" />
                </div>

                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-300">
                    Permitted Route
                  </span>
                  <p className="text-base sm:text-lg font-black text-white tracking-tight leading-snug truncate max-w-[220px]">
                    {pass.routeName}
                  </p>
                </div>
              </div>

              {/* QR Mini Code Visual */}
              <div className="bg-white p-2 rounded-xl shadow-lg border border-white/40 flex flex-col items-center">
                <div className="w-14 h-14 bg-slate-900 rounded-lg flex items-center justify-center font-mono text-[8px] text-emerald-400 font-bold p-1 text-center">
                  <span>QR TOKEN VALID</span>
                </div>
              </div>
            </div>

            {/* Bottom Row: Pass Code, Name, Expiry */}
            <div className="relative z-10 grid grid-cols-3 gap-2 pt-3 border-t border-white/10 text-xs">
              <div>
                <span className="text-[9px] uppercase tracking-wider text-blue-300 font-semibold block">
                  PASS CODE
                </span>
                <span className="font-mono font-black text-white text-xs sm:text-sm tracking-wider">
                  {pass.passCode}
                </span>
              </div>
              <div>
                <span className="text-[9px] uppercase tracking-wider text-blue-300 font-semibold block">
                  CARD HOLDER
                </span>
                <span className="font-bold text-white text-xs sm:text-sm truncate block">
                  {pass.studentName}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[9px] uppercase tracking-wider text-blue-300 font-semibold block">
                  EXPIRES
                </span>
                <span className="font-bold text-emerald-300 text-xs sm:text-sm">
                  {pass.validUntil}
                </span>
              </div>
            </div>
          </div>

          {/* ================= CARD BACK ================= */}
          <div
            className="absolute inset-0 rounded-3xl overflow-hidden p-6 sm:p-7 flex flex-col justify-between text-slate-200 backface-hidden border border-slate-700/60 shadow-2xl"
            style={{
              backfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
              background: 'linear-gradient(135deg, #090d16 0%, #1e293b 60%, #0f172a 100%)',
            }}
          >
            {/* Magnetic Stripe */}
            <div className="-mx-7 -mt-1 h-12 bg-slate-950 border-y border-slate-800 shadow-inner flex items-center justify-end px-6">
              <span className="font-mono text-[9px] text-slate-500 tracking-widest">
                SMARTBUS NFC RFID CHIP EMBEDDED
              </span>
            </div>

            {/* Signature & Security Panel */}
            <div className="space-y-3 my-2">
              <div className="flex items-center gap-3">
                <div className="flex-1 h-8 bg-slate-200 rounded flex items-center px-3 font-mono text-[10px] text-slate-800 font-bold italic tracking-wider">
                  Authorized Student Signature Verified
                </div>
                <div className="w-14 h-8 bg-amber-400 text-slate-950 rounded flex items-center justify-center font-mono font-bold text-xs">
                  894 CVC
                </div>
              </div>

              <div className="text-[10px] text-slate-400 space-y-1 leading-relaxed">
                <p>
                  • Non-transferable. Valid only on designated BMTC Bangalore urban bus corridors.
                </p>
                <p>
                  • Must be produced with valid College ID card upon on-board conductor inspection.
                </p>
                <p>
                  • Report lost/stolen pass immediately on the transit portal or call 1800-425-1663.
                </p>
              </div>
            </div>

            {/* Barcode & Flip Hint */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-800">
              <div className="font-mono text-xs font-bold tracking-widest text-slate-400">
                ||| | ||||| || |||| ||||| |||
              </div>
              <span className="text-[10px] text-blue-400 font-semibold">
                Click anywhere to flip front
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Card Action Controls */}
      <div className="flex items-center gap-3 mt-5">
        <button
          onClick={() => setIsFlipped(!isFlipped)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 shadow-sm transition"
        >
          <RotateCw className="h-3.5 w-3.5 text-blue-400" />
          <span>Flip to {isFlipped ? 'Front' : 'Back'} (3D)</span>
        </button>

        <button
          onClick={handleCelebrate}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-xs font-bold text-white shadow-md shadow-blue-500/20 transition"
        >
          <Sparkles className="h-3.5 w-3.5 text-amber-300" />
          <span>Verify & Celebrate</span>
        </button>
      </div>
    </div>
  )
}

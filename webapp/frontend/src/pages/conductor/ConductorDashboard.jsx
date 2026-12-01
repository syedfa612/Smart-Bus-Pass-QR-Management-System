import React, { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../../api/client'
import {
  QrCode,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Users,
  Play,
  Square,
  Plus,
  Clock,
  History,
  Bus,
  Layers,
} from 'lucide-react'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import Table from '../../components/ui/Table'
import Badge from '../../components/ui/Badge'
import CityTransit3D from '../../components/3d/CityTransit3D'
import BusInterior3D from '../../components/3d/BusInterior3D'
import confetti from 'canvas-confetti'
import toast from 'react-hot-toast'

// Web Audio sound synthesizer for high-tech crew terminal feedback
const playTerminalChime = (type) => {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    if (type === 'success') {
      osc.type = 'sine'
      osc.frequency.setValueAtTime(523.25, ctx.currentTime) // C5
      osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.08) // G5
      gain.gain.setValueAtTime(0.25, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35)
    } else {
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(220, ctx.currentTime) // A3
      osc.frequency.setValueAtTime(146.83, ctx.currentTime + 0.1) // D3
      gain.gain.setValueAtTime(0.35, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35)
    }
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.35)
  } catch (ignored) {}
}

export default function ConductorDashboard() {
  const [passCodeInput, setPassCodeInput] = useState('')
  const [verificationResult, setVerificationResult] = useState(null)
  const [selectedRouteId, setSelectedRouteId] = useState('')
  const [view3D, setView3D] = useState('cabin') // 'cabin' | 'corridor'
  const queryClient = useQueryClient()

  // Fetch routes
  const { data: routesData } = useQuery({
    queryKey: ['routes'],
    queryFn: async () => {
      const res = await api.get('/routes')
      return res.data?.data || []
    },
  })

  // Fetch active shift
  const { data: activeShift, isLoading: shiftLoading } = useQuery({
    queryKey: ['activeShift'],
    queryFn: async () => {
      const res = await api.get('/shifts/active')
      return res.data?.data || null
    },
  })

  // Fetch verification history
  const { data: scansHistory = [], isLoading: scansLoading } = useQuery({
    queryKey: ['verificationHistory'],
    queryFn: async () => {
      const res = await api.get('/verify/history')
      return res.data?.data || []
    },
  })

  // Set default route when available
  useEffect(() => {
    if (routesData && routesData.length > 0 && !selectedRouteId) {
      setSelectedRouteId(routesData[0].id)
    }
  }, [routesData, selectedRouteId])

  // Start shift mutation
  const startShiftMutation = useMutation({
    mutationFn: async (routeId) => {
      const res = await api.post('/shifts/start', { routeId })
      return res.data
    },
    onSuccess: () => {
      toast.success('Shift started successfully!')
      queryClient.invalidateQueries({ queryKey: ['activeShift'] })
    },
    onError: (err) => toast.error(err.message),
  })

  // End shift mutation
  const endShiftMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post('/shifts/end')
      return res.data
    },
    onSuccess: (data) => {
      const count = data?.data?.passengersBoarded || 0
      toast.success(`Shift ended. Total passengers boarded: ${count}`)
      queryClient.invalidateQueries({ queryKey: ['activeShift'] })
    },
    onError: (err) => toast.error(err.message),
  })

  // Increment passenger counter
  const incrementPassengerMutation = useMutation({
    mutationFn: async () => {
      await api.post('/shifts/increment')
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activeShift'] })
    },
  })

  // Verify pass mutation
  const verifyMutation = useMutation({
    mutationFn: async (code) => {
      const res = await api.post('/verify', { passCode: code })
      return res.data
    },
    onSuccess: (data) => {
      setVerificationResult(data)
      if (data.result === 'VALID') {
        playTerminalChime('success')
        confetti({
          particleCount: 60,
          spread: 60,
          origin: { y: 0.6 },
          colors: ['#10b981', '#3b82f6', '#38bdf8'],
        })
        toast.success(`BOARDING APPROVED: ${data.pass?.studentName}`)
        if (activeShift) incrementPassengerMutation.mutate()
      } else if (data.result === 'EXPIRED') {
        playTerminalChime('error')
        toast.error('Pass has EXPIRED')
      } else {
        playTerminalChime('error')
        toast.error('INVALID PASS — Access Denied')
      }
      queryClient.invalidateQueries({ queryKey: ['verificationHistory'] })
    },
    onError: (err) => {
      playTerminalChime('error')
      toast.error(err.message)
      setVerificationResult({ result: 'INVALID', error: err.message })
    },
  })

  const handleVerify = (e) => {
    if (e) e.preventDefault()
    if (!passCodeInput.trim()) {
      toast.error('Please enter a Pass Code or scan QR')
      return
    }
    verifyMutation.mutate(passCodeInput.trim())
  }

  const columns = [
    { key: 'verifiedAt', header: 'Timestamp' },
    {
      key: 'passCode',
      header: 'Pass Code',
      render: (_, r) => (
        <span className="font-mono font-bold text-blue-400">
          {r.pass?.passCode || '--'}
        </span>
      ),
    },
    {
      key: 'studentName',
      header: 'Passenger',
      render: (_, r) => (
        <span className="font-semibold text-slate-200">
          {r.pass?.studentName || '--'}
        </span>
      ),
    },
    {
      key: 'routeName',
      header: 'Route Corridor',
      render: (_, r) => r.pass?.routeName || '--',
    },
    {
      key: 'result',
      header: 'Validation',
      render: (val) => (
        <Badge
          variant={val === 'VALID' ? 'success' : val === 'EXPIRED' ? 'warning' : 'danger'}
        >
          {val}
        </Badge>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Top Banner: Shift Status */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Active Shift Card */}
        <Card className="bg-slate-800 border-slate-700 text-slate-200 md:col-span-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs uppercase font-bold text-slate-400 tracking-wider">
                Shift Status
              </span>
              {activeShift ? (
                <div className="mt-1">
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full bg-emerald-400 animate-ping" />
                    <h2 className="text-lg font-bold text-white">
                      Active: {activeShift.routeName}
                    </h2>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Started at: {activeShift.startTime}
                  </p>
                </div>
              ) : (
                <div className="mt-1">
                  <h2 className="text-lg font-bold text-amber-400">No Active Shift</h2>
                  <p className="text-xs text-slate-400">
                    Select your operating corridor below and start your crew shift.
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              {activeShift ? (
                <Button
                  variant="danger"
                  onClick={() => endShiftMutation.mutate()}
                  loading={endShiftMutation.isPending}
                  className="flex items-center gap-2"
                >
                  <Square className="h-4 w-4" />
                  End Shift
                </Button>
              ) : (
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <select
                    value={selectedRouteId}
                    onChange={(e) => setSelectedRouteId(e.target.value)}
                    className="bg-slate-900 border border-slate-700 text-slate-200 text-xs rounded-lg px-3 py-2 outline-none focus:border-blue-500"
                  >
                    {(routesData || []).map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                  <Button
                    variant="primary"
                    onClick={() => startShiftMutation.mutate(selectedRouteId)}
                    loading={startShiftMutation.isPending}
                    className="flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Play className="h-4 w-4" />
                    Start Shift
                  </Button>
                </div>
              )}
            </div>
          </div>
        </Card>

        {/* Boarding Counter Card */}
        <Card className="bg-slate-800 border-slate-700 text-slate-200 flex flex-col justify-between">
          <div>
            <span className="text-xs uppercase font-bold text-slate-400 tracking-wider">
              Passengers Boarded
            </span>
            <div className="flex items-baseline gap-3 mt-1">
              <span className="text-3xl font-extrabold text-white">
                {activeShift ? activeShift.passengersBoarded : 0}
              </span>
              <span className="text-xs text-emerald-400 font-semibold">Active Trip</span>
            </div>
          </div>

          <div className="mt-3">
            <button
              onClick={() => incrementPassengerMutation.mutate()}
              disabled={!activeShift || incrementPassengerMutation.isPending}
              className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-blue-600/30 hover:bg-blue-600 border border-blue-500/40 text-blue-200 hover:text-white text-xs font-bold transition disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              Manual +1 Passenger
            </button>
          </div>
        </Card>
      </div>

      {/* Main Scanner Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Scan Input & Action Card */}
        <Card className="bg-slate-800 border-slate-700 text-slate-200 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-blue-400 font-bold text-sm uppercase tracking-wider mb-2">
              <QrCode className="h-5 w-5" />
              Boarding Pass Validation
            </div>
            <p className="text-xs text-slate-400 mb-6">
              Enter the student's digital pass code or scan their physical/digital QR token.
            </p>

            <form onSubmit={handleVerify} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  PASS CODE / QR STRING
                </label>
                <input
                  type="text"
                  value={passCodeInput}
                  onChange={(e) => setPassCodeInput(e.target.value)}
                  placeholder="e.g. BP202611202555100"
                  className="w-full font-mono text-base font-bold uppercase tracking-wider bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white placeholder-slate-600 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                />
              </div>

              <div className="flex items-center gap-3">
                <Button
                  type="submit"
                  variant="primary"
                  loading={verifyMutation.isPending}
                  className="flex-1 py-3 text-sm font-bold justify-center"
                >
                  Verify & Approve Boarding
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    // Quick test demo pass code
                    setPassCodeInput('BP202611202555100')
                  }}
                  className="text-xs py-3 bg-slate-700 text-slate-200 hover:bg-slate-600 border-none"
                >
                  Demo Pass
                </Button>
              </div>
            </form>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-700/60 text-[11px] text-slate-400 flex items-center justify-between">
            <span>Validation engine: Instant SQLite Index</span>
            <span className="text-emerald-400">Sub-5ms Latency</span>
          </div>
        </Card>

        {/* Verification Display Badge */}
        <div className="flex flex-col justify-center">
          {verificationResult ? (
            <div
              className={`rounded-2xl p-8 border flex flex-col items-center text-center transition-all animate-bounce-in ${
                verificationResult.result === 'VALID'
                  ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-200'
                  : verificationResult.result === 'EXPIRED'
                  ? 'bg-amber-950/40 border-amber-500/50 text-amber-200'
                  : 'bg-rose-950/40 border-rose-500/50 text-rose-200'
              }`}
            >
              {verificationResult.result === 'VALID' ? (
                <CheckCircle2 className="h-16 w-16 text-emerald-400 mb-3" />
              ) : verificationResult.result === 'EXPIRED' ? (
                <AlertTriangle className="h-16 w-16 text-amber-400 mb-3" />
              ) : (
                <XCircle className="h-16 w-16 text-rose-400 mb-3" />
              )}

              <h3 className="text-2xl font-black tracking-tight">
                {verificationResult.result === 'VALID'
                  ? 'BOARDING APPROVED'
                  : verificationResult.result === 'EXPIRED'
                  ? 'PASS EXPIRED'
                  : 'ACCESS DENIED'}
              </h3>

              {verificationResult.pass ? (
                <div className="mt-4 space-y-1.5 text-sm">
                  <p className="font-bold text-white text-base">
                    {verificationResult.pass.studentName}
                  </p>
                  <p className="text-xs text-slate-300">
                    Route: <span className="font-semibold">{verificationResult.pass.routeName}</span>
                  </p>
                  <p className="text-xs text-slate-300">
                    Valid Until: <span className="font-semibold">{verificationResult.pass.validUntil}</span>
                  </p>
                  <p className="text-[11px] font-mono text-slate-400">
                    ID: {verificationResult.pass.passCode}
                  </p>
                </div>
              ) : (
                <p className="mt-2 text-xs text-rose-300">
                  No registered active pass found matching this code.
                </p>
              )}
            </div>
          ) : (
            <div className="h-full rounded-2xl border border-dashed border-slate-700 bg-slate-900/40 p-8 flex flex-col items-center justify-center text-center text-slate-500">
              <QrCode className="h-12 w-12 text-slate-600 mb-3" />
              <p className="text-sm font-semibold text-slate-400">Awaiting Pass Scan</p>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">
                Scan or submit a student pass code to see the live verification result here.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* 3D Bus Cabin & Fleet Telemetry for Conductor */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <Bus className="h-4 w-4 text-blue-400" />
              On-Board 3D Cabin & Fleet Telemetry
            </h3>
            <p className="text-[11px] text-slate-400">
              {view3D === 'cabin'
                ? 'Live passenger seating layout, priority reservations, and validator machine chimes'
                : 'Corridor digital twin with real-time transit telemetry along assigned route'}
            </p>
          </div>

          <div className="flex items-center bg-slate-900/80 p-1 rounded-xl border border-slate-700">
            <button
              onClick={() => setView3D('cabin')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition ${
                view3D === 'cabin'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Bus className="h-3.5 w-3.5" />
              3D Passenger Cabin
            </button>
            <button
              onClick={() => setView3D('corridor')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition ${
                view3D === 'corridor'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              3D Route Corridor
            </button>
          </div>
        </div>

        {view3D === 'cabin' ? (
          <BusInterior3D height="420px" />
        ) : (
          <CityTransit3D height="380px" />
        )}
      </div>

      {/* Verification History Table */}
      <Card className="bg-slate-800 border-slate-700 text-slate-200">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-blue-400" />
            <h3 className="text-sm font-bold text-white">Recent Passenger Verifications</h3>
          </div>
          <span className="text-xs text-slate-400">{scansHistory.length} total today</span>
        </div>

        <Table
          columns={columns}
          data={scansHistory}
          loading={scansLoading}
          emptyMessage="No scans performed yet today."
          className="bg-slate-900 border-slate-800 text-slate-300"
        />
      </Card>
    </div>
  )
}

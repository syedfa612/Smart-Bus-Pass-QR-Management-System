import React, { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import api from '../../api/client'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import {
  AlertTriangle,
  Send,
  Bus,
  Wrench,
  Clock,
  ShieldAlert,
  MapPin,
  Flame,
  Radio,
} from 'lucide-react'
import toast from 'react-hot-toast'

export default function IncidentReport() {
  const navigate = useNavigate()
  const [routeId, setRouteId] = useState('')
  const [issueType, setIssueType] = useState('BREAKDOWN')
  const [severity, setSeverity] = useState('HIGH')
  const [stopLocation, setStopLocation] = useState('')
  const [description, setDescription] = useState('')

  const { data: routes = [] } = useQuery({
    queryKey: ['routes'],
    queryFn: async () => {
      const res = await api.get('/routes')
      return res.data?.data || []
    },
  })

  const crewPresets = [
    {
      title: 'Engine Breakdown / Radiator Leak',
      category: 'BREAKDOWN',
      sev: 'HIGH',
      desc: 'Vehicle stalled on road. Engine overheating. Requesting replacement bus and depot recovery truck.',
    },
    {
      title: 'Severe Gridlock / Traffic Stagnation',
      category: 'TRAFFIC_DELAY',
      sev: 'MEDIUM',
      desc: 'Corridor backed up > 35 minutes due to heavy flyover congestion. Passengers informed.',
    },
    {
      title: 'Flat Tire / Suspension Damage',
      category: 'BREAKDOWN',
      sev: 'HIGH',
      desc: 'Rear dual tire punctured. Bus parked at roadside safely. Passengers shifting to following feeder.',
    },
    {
      title: 'Collision / Minor Road Accident',
      category: 'ACCIDENT',
      sev: 'CRITICAL',
      desc: 'Bus impacted by private vehicle. All passengers safe. Traffic police and patrol unit requested.',
    },
  ]

  const applyPreset = (preset) => {
    setIssueType(preset.category)
    setSeverity(preset.sev)
    setDescription(preset.desc)
  }

  const reportMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.post('/issues', payload)
      return res.data
    },
    onSuccess: () => {
      // Audio cue
      try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)()
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sawtooth'
        osc.frequency.setValueAtTime(440, ctx.currentTime)
        osc.frequency.setValueAtTime(880, ctx.currentTime + 0.1)
        gain.gain.setValueAtTime(0.2, ctx.currentTime)
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start()
        osc.stop(ctx.currentTime + 0.3)
      } catch (ignored) {}

      toast.success('Incident transmitted to Central Transit Control Room!')
      navigate('/conductor')
    },
    onError: (err) => toast.error(err.message),
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!description.trim()) {
      toast.error('Please describe the incident.')
      return
    }
    reportMutation.mutate({
      routeId: routeId || (routes[0]?.id ?? 1),
      issueType,
      severity,
      stopLocation,
      description,
    })
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-black text-white flex items-center gap-2">
          <AlertTriangle className="h-6 w-6 text-rose-500" />
          Crew Route Incident & Breakdown Dispatch
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Broadcast vehicle failure, traffic delays, or emergency assist requests directly from onboard terminal
        </p>
      </div>

      <Card className="bg-slate-800 border-slate-700 text-slate-200">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Corridor */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1 flex items-center gap-1.5">
              <Bus className="h-4 w-4 text-blue-400" />
              Operating Corridor Line
            </label>
            <select
              value={routeId}
              onChange={(e) => setRouteId(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none focus:border-rose-500"
            >
              {routes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          {/* Quick presets */}
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5 flex items-center gap-1">
              <Radio className="h-3.5 w-3.5 text-rose-400" />
              Quick Emergency Incident Presets:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {crewPresets.map((preset) => (
                <button
                  key={preset.title}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-700 hover:border-rose-500 text-left text-xs transition group"
                >
                  <p className="font-bold text-slate-200 group-hover:text-rose-400">{preset.title}</p>
                  <span className="text-[10px] text-slate-400">{preset.sev} Priority</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Incident Category</label>
              <select
                value={issueType}
                onChange={(e) => setIssueType(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none focus:border-rose-500"
              >
                <option value="BREAKDOWN">Vehicle Breakdown / Mechanical</option>
                <option value="TRAFFIC_DELAY">Heavy Traffic Delay (&gt;20m)</option>
                <option value="ROAD_DIVERSION">Road Diversion / Block</option>
                <option value="ACCIDENT">Collision / Road Accident</option>
                <option value="OVERCROWDING">Severe Overcrowding</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Severity Level</label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none focus:border-rose-500"
              >
                <option value="LOW">LOW — Advisory Only</option>
                <option value="MEDIUM">MEDIUM — Expected Delay</option>
                <option value="HIGH">HIGH — Vehicle Stalled</option>
                <option value="CRITICAL">CRITICAL — Immediate Recovery Needed</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1 flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-slate-400" />
              Current Landmark / Road Location
            </label>
            <input
              type="text"
              value={stopLocation}
              onChange={(e) => setStopLocation(e.target.value)}
              placeholder="e.g. Near Silk Board Flyover Ramp / Electronic City Toll"
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none focus:border-rose-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">
              Incident Situation & Vehicle Telemetry
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe situation, vehicle state, passenger safety, and assistance required..."
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none focus:border-rose-500"
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            disabled={reportMutation.isPending}
            className="w-full py-3 text-xs font-bold shadow-md flex items-center justify-center gap-2 bg-rose-600 hover:bg-rose-500 text-white"
          >
            <Send className="h-4 w-4" />
            {reportMutation.isPending ? 'Transmitting to Control...' : 'Transmit Incident Broadcast to Depot'}
          </Button>
        </form>
      </Card>
    </div>
  )
}

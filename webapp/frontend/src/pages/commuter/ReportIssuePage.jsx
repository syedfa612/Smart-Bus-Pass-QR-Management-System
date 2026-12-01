import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import api from '../../api/client'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import {
  AlertTriangle,
  Send,
  Bus,
  Clock,
  Users,
  Wrench,
  Navigation,
  MapPin,
  CheckCircle2,
} from 'lucide-react'
import toast from 'react-hot-toast'

export default function ReportIssuePage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [routeId, setRouteId] = useState('')
  const [issueType, setIssueType] = useState('TRAFFIC_DELAY')
  const [severity, setSeverity] = useState('MEDIUM')
  const [stopLocation, setStopLocation] = useState('')
  const [description, setDescription] = useState('')

  const { data: routes = [] } = useQuery({
    queryKey: ['routes'],
    queryFn: async () => {
      const res = await api.get('/routes')
      return res.data?.data || []
    },
  })

  const issueCategories = [
    { id: 'TRAFFIC_DELAY', label: 'Traffic Delay', icon: Clock, desc: 'Heavy road congestion or gridlock' },
    { id: 'OVERCROWDING', label: 'Overcrowding', icon: Users, desc: 'Bus at 100%+ capacity, no boarding space' },
    { id: 'ROAD_DIVERSION', label: 'Road Diversion', icon: Navigation, desc: 'Metro work, waterlogging, or blockade' },
    { id: 'BREAKDOWN', label: 'Bus Breakdown', icon: Wrench, desc: 'Engine failure, flat tire, or AC breakdown' },
    { id: 'PUNCTUALITY', label: 'Skipped Stop', icon: MapPin, desc: 'Bus failed to stop or departed early' },
  ]

  const issueMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.post('/issues', payload)
      return res.data
    },
    onSuccess: () => {
      toast.success('Route issue reported to Transit Control Room!')
      queryClient.invalidateQueries({ queryKey: ['myIssues'] })
      navigate('/commuter')
    },
    onError: (err) => toast.error(err.message),
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!description.trim()) {
      toast.error('Please describe what happened.')
      return
    }
    issueMutation.mutate({
      routeId: routeId || (routes[0]?.id ?? 1),
      issueType,
      severity,
      stopLocation,
      description,
    })
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <AlertTriangle className="h-6 w-6 text-amber-500" />
          Report Route Delay or Incident
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Help transit authorities monitor road diversions, bus overcrowding, or punctuality issues
        </p>
      </div>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Corridor selector */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
              <Bus className="h-4 w-4 text-blue-600" />
              Affected Bus Corridor
            </label>
            <select
              value={routeId}
              onChange={(e) => setRouteId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 font-medium outline-none focus:border-blue-500 focus:bg-white transition"
            >
              {routes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          {/* Visual Category Grid */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              Select Issue Category
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {issueCategories.map((cat) => {
                const Icon = cat.icon
                const selected = issueType === cat.id
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setIssueType(cat.id)}
                    className={`p-3 rounded-2xl border text-left transition-all ${
                      selected
                        ? 'border-blue-600 bg-blue-50/80 ring-2 ring-blue-500/20'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <div
                        className={`h-6 w-6 rounded-lg flex items-center justify-center ${
                          selected ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <span className="text-xs font-bold text-slate-900">{cat.label}</span>
                    </div>
                    <p className="text-[10px] text-slate-500 line-clamp-1">{cat.desc}</p>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Severity Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              Severity Level
            </label>
            <div className="grid grid-cols-3 gap-3">
              {[
                { id: 'LOW', label: 'Minor Delay (<10m)', color: 'text-blue-700 bg-blue-50 border-blue-200' },
                { id: 'MEDIUM', label: 'Moderate (15-30m)', color: 'text-amber-700 bg-amber-50 border-amber-200' },
                { id: 'CRITICAL', label: 'Critical / Breakdown', color: 'text-rose-700 bg-rose-50 border-rose-200' },
              ].map((sev) => (
                <button
                  key={sev.id}
                  type="button"
                  onClick={() => setSeverity(sev.id)}
                  className={`p-2.5 rounded-xl border text-center text-xs font-bold transition ${
                    severity === sev.id
                      ? `${sev.color} ring-2 ring-blue-500/30`
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  {sev.label}
                </button>
              ))}
            </div>
          </div>

          {/* Location Landmark */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-slate-500" />
              Nearest Bus Stop or Landmark
            </label>
            <input
              type="text"
              value={stopLocation}
              onChange={(e) => setStopLocation(e.target.value)}
              placeholder="e.g. Silk Board Junction Flyover / Marathahalli Bridge"
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-blue-500 focus:bg-white transition"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Description & Details
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain the situation in detail to assist transit dispatchers..."
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-blue-500 focus:bg-white transition"
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            disabled={issueMutation.isPending}
            className="w-full py-3 text-xs font-bold shadow-md flex items-center justify-center gap-2"
          >
            <Send className="h-4 w-4" />
            {issueMutation.isPending ? 'Broadcasting Report...' : 'Transmit Report to Control Center'}
          </Button>
        </form>
      </Card>
    </div>
  )
}

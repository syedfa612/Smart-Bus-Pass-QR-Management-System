import React, { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../../api/client'
import Card from '../../components/ui/Card'
import Table from '../../components/ui/Table'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import {
  Bell,
  Plus,
  Radio,
  Search,
  AlertTriangle,
  Info,
  ShieldAlert,
  Trash2,
  Sparkles,
} from 'lucide-react'
import toast from 'react-hot-toast'

export default function AlertsPage() {
  const queryClient = useQueryClient()
  const [searchTerm, setSearchTerm] = useState('')
  const [severityFilter, setSeverityFilter] = useState('ALL')
  const [showBroadcast, setShowBroadcast] = useState(false)
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [severity, setSeverity] = useState('INFO')

  const { data: alerts = [], isLoading } = useQuery({
    queryKey: ['adminAlerts'],
    queryFn: async () => {
      const res = await api.get('/alerts')
      return res.data?.data || []
    },
  })

  // Broadcast alert
  const broadcastMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.post('/alerts', payload)
      return res.data
    },
    onSuccess: () => {
      toast.success('Live broadcast dispatched to all commuters & crew!')
      setShowBroadcast(false)
      setTitle('')
      setMessage('')
      queryClient.invalidateQueries({ queryKey: ['adminAlerts'] })
    },
    onError: (err) => toast.error(err.message),
  })

  // Dismiss alert
  const dismissMutation = useMutation({
    mutationFn: async (alertId) => {
      const res = await api.delete(`/alerts/${alertId}`)
      return res.data
    },
    onSuccess: () => {
      toast.success('Broadcast dismissed.')
      queryClient.invalidateQueries({ queryKey: ['adminAlerts'] })
    },
    onError: (err) => toast.error(err.message),
  })

  const handleBroadcast = (e) => {
    e.preventDefault()
    if (!title.trim() || !message.trim()) {
      toast.error('Title and message are required.')
      return
    }
    broadcastMutation.mutate({ title, message, severity })
  }

  // Quick preset template
  const applyPreset = (presetTitle, presetMsg, presetSev) => {
    setTitle(presetTitle)
    setMessage(presetMsg)
    setSeverity(presetSev)
  }

  // Filtered
  const filteredAlerts = useMemo(() => {
    return alerts.filter((a) => {
      const matchesSearch =
        (a.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (a.message || '').toLowerCase().includes(searchTerm.toLowerCase())
      const matchesSeverity =
        severityFilter === 'ALL' || (a.severity || '').toUpperCase() === severityFilter
      return matchesSearch && matchesSeverity
    })
  }, [alerts, searchTerm, severityFilter])

  // Summary Metrics
  const totalAlerts = alerts.length
  const criticalAlerts = alerts.filter((a) => a.severity === 'CRITICAL').length
  const warningAlerts = alerts.filter((a) => a.severity === 'WARNING').length

  const columns = [
    {
      key: 'id',
      header: 'ID',
      render: (val) => (
        <span className="font-mono text-xs font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
          #{val}
        </span>
      ),
    },
    {
      key: 'title',
      header: 'Advisory Headline',
      render: (val) => <span className="font-bold text-slate-900 text-xs">{val}</span>,
    },
    {
      key: 'message',
      header: 'Public Broadcast Message',
      render: (val) => <p className="text-xs text-slate-700 max-w-md truncate">{val}</p>,
    },
    {
      key: 'severity',
      header: 'Priority Level',
      render: (val) => (
        <Badge variant={val === 'CRITICAL' ? 'danger' : val === 'WARNING' ? 'warning' : 'info'}>
          {val}
        </Badge>
      ),
    },
    { key: 'createdBy', header: 'Issued By' },
    { key: 'createdAt', header: 'Timestamp' },
    {
      key: 'actions',
      header: 'Action',
      render: (_, a) => (
        <Button
          variant="ghost"
          onClick={() => dismissMutation.mutate(a.id)}
          className="text-xs py-1 px-2.5 text-rose-600 hover:bg-rose-50 flex items-center gap-1"
        >
          <Trash2 className="h-3 w-3" />
          Dismiss
        </Button>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Radio className="h-6 w-6 text-blue-600" />
            Live Transit Broadcasts & Emergency Advisories
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Publish networkwide alerts displayed instantly on passenger mobile passes and conductor crew tablets
          </p>
        </div>

        <Button
          variant="primary"
          onClick={() => setShowBroadcast(true)}
          className="text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto shadow-sm"
        >
          <Plus className="h-4 w-4" />
          Broadcast Advisory
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
            <Bell className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Active Broadcasts</span>
            <p className="text-2xl font-black text-slate-900">{totalAlerts}</p>
            <span className="text-[11px] text-slate-500">Live in user feeds</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center flex-shrink-0">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Critical Alerts</span>
            <p className="text-2xl font-black text-rose-600">{criticalAlerts}</p>
            <span className="text-[11px] text-rose-700 font-semibold">Immediate push notifications</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Advisories & Traffic</span>
            <p className="text-2xl font-black text-amber-600">{warningAlerts}</p>
            <span className="text-[11px] text-amber-700 font-semibold">Route diversions / delays</span>
          </div>
        </div>
      </div>

      {/* Toolbar & Filter */}
      <Card>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter broadcasts by headline or message..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-blue-500 focus:bg-white transition"
            />
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
            {['ALL', 'CRITICAL', 'WARNING', 'INFO'].map((st) => (
              <button
                key={st}
                onClick={() => setSeverityFilter(st)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                  severityFilter === st
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <Table
          columns={columns}
          data={filteredAlerts}
          loading={isLoading}
          emptyMessage="No broadcast advisories currently active."
        />
      </Card>

      {/* Broadcast Modal */}
      {showBroadcast && (
        <Modal
          isOpen={true}
          onClose={() => setShowBroadcast(false)}
          title="Dispatch Live Network Broadcast"
        >
          <form onSubmit={handleBroadcast} className="space-y-4">
            {/* Quick Templates */}
            <div>
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                Quick Template Presets:
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    applyPreset(
                      'Silk Board Junction Roadwork Delay',
                      'Heavy metro construction near Silk Board flyover. Expect 20-25 min delays on 500-D corridor.',
                      'WARNING'
                    )
                  }
                  className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-semibold hover:bg-amber-100"
                >
                  🚧 Silk Board Delay
                </button>
                <button
                  type="button"
                  onClick={() =>
                    applyPreset(
                      'Severe Monsoon Waterlogging Alert',
                      'Hebbal flyover underpass waterlogged. All KIA Airport routes rerouted via Outer Ring Road.',
                      'CRITICAL'
                    )
                  }
                  className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-800 border border-rose-200 text-[11px] font-semibold hover:bg-rose-100"
                >
                  ⛈️ Monsoon Waterlogging
                </button>
                <button
                  type="button"
                  onClick={() =>
                    applyPreset(
                      'Special Late Night Metro Feeder Frequency',
                      'Additional buses deployed on Whitefield ITPL corridor until 11:30 PM today.',
                      'INFO'
                    )
                  }
                  className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-800 border border-blue-200 text-[11px] font-semibold hover:bg-blue-100"
                >
                  🚌 Late Night Feeder
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Advisory Headline
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Silk Board Junction Roadwork Delay"
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-blue-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Priority Severity
              </label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-blue-500 focus:bg-white"
              >
                <option value="INFO">INFO — General Service Update</option>
                <option value="WARNING">WARNING — Traffic Delay / Diversion</option>
                <option value="CRITICAL">CRITICAL — Emergency Safety Notice</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Advisory Details & Guidance
              </label>
              <textarea
                required
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe alternate routes, expected wait time, and passenger advice..."
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-blue-500 focus:bg-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setShowBroadcast(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Dispatch Broadcast
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

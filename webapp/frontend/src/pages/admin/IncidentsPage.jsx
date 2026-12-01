import React, { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../../api/client'
import Card from '../../components/ui/Card'
import Table from '../../components/ui/Table'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import {
  AlertTriangle,
  CheckCircle,
  Download,
  Search,
  Clock,
  ShieldAlert,
  Edit3,
  MapPin,
  RefreshCw,
} from 'lucide-react'
import toast from 'react-hot-toast'

export default function IncidentsPage() {
  const queryClient = useQueryClient()
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [selectedIssue, setSelectedIssue] = useState(null)
  const [status, setStatus] = useState('RESOLVED')
  const [adminNotes, setAdminNotes] = useState('')

  const { data: issues = [], isLoading, refetch } = useQuery({
    queryKey: ['adminIssues'],
    queryFn: async () => {
      const res = await api.get('/issues')
      return res.data?.data || []
    },
  })

  const updateMutation = useMutation({
    mutationFn: async ({ id, status, adminNotes }) => {
      const res = await api.put(`/issues/${id}/status`, { status, adminNotes })
      return res.data
    },
    onSuccess: () => {
      toast.success('Incident status and dispatch notes saved!')
      setSelectedIssue(null)
      queryClient.invalidateQueries({ queryKey: ['adminIssues'] })
    },
    onError: (err) => toast.error(err.message),
  })

  const openUpdateModal = (issue) => {
    setSelectedIssue(issue)
    setStatus(issue.status || 'RESOLVED')
    setAdminNotes(issue.adminNotes || '')
  }

  const handleUpdate = (e) => {
    e.preventDefault()
    if (!selectedIssue) return
    updateMutation.mutate({
      id: selectedIssue.id,
      status,
      adminNotes,
    })
  }

  const downloadCsv = () => {
    window.open('/api/export/issues.csv', '_blank')
  }

  // Filtered issues
  const filteredIssues = useMemo(() => {
    return issues.filter((i) => {
      const matchesSearch =
        (i.routeName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (i.issueType || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (i.stopLocation || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (i.reporterName || '').toLowerCase().includes(searchTerm.toLowerCase())
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'CRITICAL' ? i.severity === 'CRITICAL' : i.status === statusFilter)
      return matchesSearch && matchesStatus
    })
  }, [issues, searchTerm, statusFilter])

  // Summary Metrics
  const totalIssues = issues.length
  const criticalCount = issues.filter((i) => i.severity === 'CRITICAL').length
  const investigatingCount = issues.filter((i) => i.status === 'INVESTIGATING').length
  const resolvedCount = issues.filter((i) => i.status === 'RESOLVED').length

  const columns = [
    {
      key: 'id',
      header: 'Incident ID',
      render: (val) => (
        <span className="font-mono text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
          #{val}
        </span>
      ),
    },
    {
      key: 'routeName',
      header: 'Corridor',
      render: (val) => <span className="font-bold text-slate-900 text-xs">{val}</span>,
    },
    {
      key: 'issueType',
      header: 'Category',
      render: (val) => (
        <span className="text-xs font-semibold text-slate-700">
          {val ? val.replace('_', ' ') : '--'}
        </span>
      ),
    },
    {
      key: 'severity',
      header: 'Severity',
      render: (val) => (
        <Badge variant={val === 'CRITICAL' ? 'danger' : val === 'HIGH' ? 'warning' : 'info'}>
          {val}
        </Badge>
      ),
    },
    {
      key: 'stopLocation',
      header: 'Location / Landmark',
      render: (val) => (
        <span className="inline-flex items-center gap-1 text-xs text-slate-600">
          <MapPin className="h-3 w-3 text-slate-400" />
          {val || 'In transit'}
        </span>
      ),
    },
    { key: 'reporterName', header: 'Reporter' },
    {
      key: 'status',
      header: 'Status',
      render: (val) => (
        <Badge
          variant={
            val === 'RESOLVED' ? 'success' : val === 'INVESTIGATING' ? 'warning' : 'danger'
          }
        >
          {val}
        </Badge>
      ),
    },
    { key: 'createdAt', header: 'Timestamp' },
    {
      key: 'actions',
      header: 'Dispatch Action',
      render: (_, r) => (
        <Button
          variant="secondary"
          onClick={() => openUpdateModal(r)}
          className="text-xs py-1 px-2.5 flex items-center gap-1"
        >
          <Edit3 className="h-3 w-3" />
          Dispatch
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
            <AlertTriangle className="h-6 w-6 text-rose-600" />
            Route Incidents & Emergency Operational Dispatch
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time feed of reported breakdowns, congestion delays, and commuter safety alerts
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Button
            variant="ghost"
            onClick={() => refetch()}
            className="text-xs flex items-center gap-1 text-slate-600"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Sync
          </Button>
          <Button variant="secondary" onClick={downloadCsv} className="text-xs flex items-center gap-1.5">
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Total Reports</span>
            <AlertTriangle className="h-4 w-4 text-slate-500" />
          </div>
          <p className="text-2xl font-black text-slate-900">{totalIssues}</p>
          <span className="text-[11px] text-slate-500">All registered incidents</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Critical Alerts</span>
            <ShieldAlert className="h-4 w-4 text-rose-600" />
          </div>
          <p className="text-2xl font-black text-rose-600">{criticalCount}</p>
          <span className="text-[11px] text-rose-700 font-semibold">Immediate action needed</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Investigating</span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <p className="text-2xl font-black text-amber-600">{investigatingCount}</p>
          <span className="text-[11px] text-amber-700 font-semibold">Field crew deployed</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Resolved</span>
            <CheckCircle className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-emerald-600">{resolvedCount}</p>
          <span className="text-[11px] text-emerald-700 font-semibold">Traffic restored</span>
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
              placeholder="Filter by corridor, category, landmark, or reporter..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-blue-500 focus:bg-white transition"
            />
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
            {['ALL', 'CRITICAL', 'INVESTIGATING', 'OPEN', 'RESOLVED'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                  statusFilter === st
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
          data={filteredIssues}
          loading={isLoading}
          emptyMessage="No incidents match the active search or filter criteria."
        />
      </Card>

      {/* Update & Dispatch Modal */}
      {selectedIssue && (
        <Modal
          isOpen={true}
          onClose={() => setSelectedIssue(null)}
          title={`Dispatch Response — Incident #${selectedIssue.id}`}
        >
          <form onSubmit={handleUpdate} className="space-y-4">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <p className="font-bold text-slate-900">
                Corridor: <span className="font-semibold text-blue-700">{selectedIssue.routeName}</span>
              </p>
              <p className="text-slate-600">
                Category: <span className="font-medium text-slate-800">{selectedIssue.issueType}</span> (Severity: {selectedIssue.severity})
              </p>
              <p className="text-slate-600">
                Details: <span className="italic text-slate-700">{selectedIssue.description || 'No description provided.'}</span>
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Operational Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-blue-500 focus:bg-white"
              >
                <option value="INVESTIGATING">INVESTIGATING — Field Crew Assigned</option>
                <option value="OPEN">OPEN — Queued for Dispatch</option>
                <option value="RESOLVED">RESOLVED — Clearance Verified</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Dispatch Resolution Notes & Action Taken
              </label>
              <textarea
                rows={3}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="e.g. Relief bus KA-01-FA-1092 dispatched to stop. Tow truck en route."
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-blue-500 focus:bg-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setSelectedIssue(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Save & Dispatch Update
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

import React, { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '../../api/client'
import Card from '../../components/ui/Card'
import Table from '../../components/ui/Table'
import Badge from '../../components/ui/Badge'
import {
  ShieldCheck,
  Search,
  Lock,
  KeyRound,
  Ticket,
  AlertTriangle,
  UserCheck,
  Download,
} from 'lucide-react'

export default function AuditLogPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [actionFilter, setActionFilter] = useState('ALL')

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ['auditLog'],
    queryFn: async () => {
      const res = await api.get('/audit-log')
      return res.data?.data || []
    },
  })

  // Filtered
  const filteredLogs = useMemo(() => {
    return logs.filter((l) => {
      const matchesSearch =
        (l.userName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (l.action || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (l.details || '').toLowerCase().includes(searchTerm.toLowerCase())
      const matchesAction =
        actionFilter === 'ALL' || (l.action || '').toUpperCase().includes(actionFilter)
      return matchesSearch && matchesAction
    })
  }, [logs, searchTerm, actionFilter])

  // Summary Metrics
  const totalLogs = logs.length
  const loginEvents = logs.filter((l) => l.action?.includes('LOGIN')).length
  const passEvents = logs.filter((l) => l.action?.includes('PASS')).length
  const issueEvents = logs.filter((l) => l.action?.includes('ISSUE')).length

  const columns = [
    {
      key: 'id',
      header: 'Audit ID',
      render: (val) => (
        <span className="font-mono text-xs font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
          #{val}
        </span>
      ),
    },
    {
      key: 'userName',
      header: 'Actor / User',
      render: (val) => <span className="font-bold text-slate-900 text-xs">{val}</span>,
    },
    {
      key: 'action',
      header: 'Security Action',
      render: (val) => {
        const variant =
          val === 'LOGIN'
            ? 'info'
            : val === 'REGISTER'
            ? 'success'
            : val?.includes('PASS')
            ? 'purple'
            : val?.includes('ISSUE')
            ? 'warning'
            : 'neutral'
        return <Badge variant={variant}>{val}</Badge>
      },
    },
    {
      key: 'details',
      header: 'Action Details & Payload',
      render: (val) => <p className="text-xs font-mono text-slate-700">{val}</p>,
    },
    { key: 'timestamp', header: 'Event Timestamp' },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
          <ShieldCheck className="h-6 w-6 text-emerald-600" />
          Enterprise Security Audit Log & Compliance Ledger
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Immutable audit trail capturing all commuter logins, pass issues, fare modifications, and route dispatches
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Total Audit Events</span>
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-slate-900">{totalLogs}</p>
          <span className="text-[11px] text-slate-500">Immutable ledger entries</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Auth & Logins</span>
            <UserCheck className="h-4 w-4 text-blue-600" />
          </div>
          <p className="text-2xl font-black text-blue-600">{loginEvents}</p>
          <span className="text-[11px] text-slate-500">Authenticated sessions</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Pass Actions</span>
            <Ticket className="h-4 w-4 text-purple-600" />
          </div>
          <p className="text-2xl font-black text-purple-600">{passEvents}</p>
          <span className="text-[11px] text-slate-500">Issued & verified passes</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Incident Reports</span>
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </div>
          <p className="text-2xl font-black text-amber-600">{issueEvents}</p>
          <span className="text-[11px] text-slate-500">Route delay dispatches</span>
        </div>
      </div>

      {/* Toolbar & Table */}
      <Card>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter audit trail by user, action, or details..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-blue-500 focus:bg-white transition"
            />
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
            {['ALL', 'LOGIN', 'PASS', 'ISSUE'].map((st) => (
              <button
                key={st}
                onClick={() => setActionFilter(st)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                  actionFilter === st
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st === 'ALL' ? 'All Events' : st}
              </button>
            ))}
          </div>
        </div>

        <Table
          columns={columns}
          data={filteredLogs}
          loading={isLoading}
          emptyMessage="No security audit events recorded matching criteria."
        />
      </Card>
    </div>
  )
}

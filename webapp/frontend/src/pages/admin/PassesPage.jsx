import React, { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '../../api/client'
import Card from '../../components/ui/Card'
import Table from '../../components/ui/Table'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import {
  Ticket,
  Download,
  Search,
  CheckCircle2,
  Clock,
  IndianRupee,
  ShieldCheck,
  Eye,
  QrCode,
  Bus,
} from 'lucide-react'

export default function PassesPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [selectedPass, setSelectedPass] = useState(null)

  const { data: passes = [], isLoading } = useQuery({
    queryKey: ['adminPasses'],
    queryFn: async () => {
      const res = await api.get('/passes')
      return res.data?.data || []
    },
  })

  const downloadCsv = () => {
    window.open('/api/export/passes.csv', '_blank')
  }

  // Filtered passes
  const filteredPasses = useMemo(() => {
    return passes.filter((p) => {
      const matchesSearch =
        (p.studentName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.passCode || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.routeName || '').toLowerCase().includes(searchTerm.toLowerCase())
      const matchesStatus =
        statusFilter === 'ALL' || (p.status || '').toUpperCase() === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [passes, searchTerm, statusFilter])

  // Summary Metrics
  const totalPasses = passes.length
  const activePasses = passes.filter((p) => p.status === 'ACTIVE').length
  const totalRevenue = passes.reduce((acc, p) => acc + (p.amount || 0), 0)
  const expiredPasses = passes.filter((p) => p.status === 'EXPIRED').length

  const columns = [
    {
      key: 'passCode',
      header: 'Pass Code',
      render: (val) => (
        <span className="font-mono text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
          {val}
        </span>
      ),
    },
    {
      key: 'studentName',
      header: 'Passenger / Student',
      render: (val) => <span className="font-semibold text-slate-900">{val}</span>,
    },
    {
      key: 'routeName',
      header: 'Assigned Corridor',
      render: (val) => (
        <span className="inline-flex items-center gap-1.5 text-xs text-slate-700">
          <Bus className="h-3.5 w-3.5 text-blue-500" />
          {val}
        </span>
      ),
    },
    {
      key: 'passType',
      header: 'Tier',
      render: (val) => (
        <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
          {val}
        </span>
      ),
    },
    {
      key: 'amount',
      header: 'Fare Paid',
      render: (val) => (
        <span className="font-bold text-slate-900">Rs. {val?.toFixed(2) || '0.00'}</span>
      ),
    },
    { key: 'paymentMethod', header: 'Payment' },
    { key: 'validUntil', header: 'Valid Until' },
    {
      key: 'status',
      header: 'Status',
      render: (val) => (
        <Badge variant={val === 'ACTIVE' ? 'success' : val === 'REPLACED' ? 'warning' : 'danger'}>
          {val}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Action',
      render: (_, p) => (
        <Button
          variant="secondary"
          onClick={() => setSelectedPass(p)}
          className="text-xs py-1 px-2.5 flex items-center gap-1"
        >
          <Eye className="h-3 w-3" />
          Inspect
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
            <Ticket className="h-6 w-6 text-blue-600" />
            Issued Digital Passes Ledger & Concessions
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Official Bangalore Metropolitan Transport Corporation commuter smart pass directory
          </p>
        </div>

        <Button variant="secondary" onClick={downloadCsv} className="text-xs flex items-center gap-1.5 self-start sm:self-auto">
          <Download className="h-3.5 w-3.5" />
          Export CSV Ledger
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Total Passes</span>
            <Ticket className="h-4 w-4 text-blue-600" />
          </div>
          <p className="text-2xl font-black text-slate-900">{totalPasses}</p>
          <span className="text-[11px] text-slate-500">Cumulative issued</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Active Passes</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-emerald-600">{activePasses}</p>
          <span className="text-[11px] text-emerald-700 font-semibold">Valid on corridors</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Net Fare Revenue</span>
            <IndianRupee className="h-4 w-4 text-amber-600" />
          </div>
          <p className="text-2xl font-black text-slate-900">Rs. {Math.round(totalRevenue)}</p>
          <span className="text-[11px] text-slate-500">Total collections</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Expired / Revoked</span>
            <Clock className="h-4 w-4 text-rose-600" />
          </div>
          <p className="text-2xl font-black text-rose-600">{expiredPasses}</p>
          <span className="text-[11px] text-slate-500">Inactive passes</span>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <Card>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by student name, pass code, or corridor..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-blue-500 focus:bg-white transition"
            />
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
            {['ALL', 'ACTIVE', 'EXPIRED', 'REPLACED'].map((st) => (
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
          data={filteredPasses}
          loading={isLoading}
          emptyMessage="No commuter passes match the search criteria."
        />
      </Card>

      {/* Inspect Pass Modal */}
      {selectedPass && (
        <Modal
          isOpen={true}
          onClose={() => setSelectedPass(null)}
          title={`Digital Pass Details — ${selectedPass.passCode}`}
        >
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-900 via-indigo-900 to-slate-950 text-white shadow-lg relative overflow-hidden">
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <div className="h-7 w-7 rounded-lg bg-blue-500/30 border border-blue-400/40 flex items-center justify-center">
                    <Bus className="h-4 w-4 text-blue-300" />
                  </div>
                  <div>
                    <p className="text-xs font-bold tracking-wider">BMTC DIGITAL SMART PASS</p>
                    <p className="text-[10px] text-blue-300">Bangalore Transit Authority</p>
                  </div>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  {selectedPass.status}
                </span>
              </div>

              <div className="my-4 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-[10px] text-slate-400">STUDENT NAME</span>
                  <p className="font-bold text-white text-sm">{selectedPass.studentName}</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400">PASS CODE</span>
                  <p className="font-mono font-bold text-blue-300">{selectedPass.passCode}</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400">TRANSIT CORRIDOR</span>
                  <p className="font-semibold text-slate-200">{selectedPass.routeName}</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400">VALIDITY PERIOD</span>
                  <p className="font-semibold text-slate-200">
                    {selectedPass.createdAt} → {selectedPass.validUntil}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                <span className="text-slate-400">Fare: Rs. {selectedPass.amount?.toFixed(2)} ({selectedPass.paymentMethod})</span>
                <span className="text-blue-300 font-bold">{selectedPass.passType} Pass</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setSelectedPass(null)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

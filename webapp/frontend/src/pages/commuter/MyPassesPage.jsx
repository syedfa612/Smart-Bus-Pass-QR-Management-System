import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import api from '../../api/client'
import Card from '../../components/ui/Card'
import Table from '../../components/ui/Table'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import {
  Ticket,
  PlusCircle,
  LayoutGrid,
  List,
  QrCode,
  Calendar,
  CheckCircle2,
  Clock,
  IndianRupee,
  Bus,
  Sparkles,
  Download,
} from 'lucide-react'

export default function MyPassesPage() {
  const [viewMode, setViewMode] = useState('cards') // 'cards' | 'table'
  const [selectedPass, setSelectedPass] = useState(null)

  const { data: passes = [], isLoading } = useQuery({
    queryKey: ['myPasses'],
    queryFn: async () => {
      const res = await api.get('/passes/my')
      return res.data?.data || []
    },
  })

  // Summary Metrics
  const totalPasses = passes.length
  const activePass = passes.find((p) => p.status === 'ACTIVE')
  const totalSpent = passes.reduce((acc, p) => acc + (p.amount || 0), 0)
  const estimatedSavings = Math.round(totalSpent * 0.9) // 50% student concession subsidy savings

  const columns = [
    {
      key: 'passCode',
      header: 'Pass Code',
      render: (val) => (
        <span className="font-mono font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
          {val}
        </span>
      ),
    },
    {
      key: 'routeName',
      header: 'Corridor Route',
      render: (val) => (
        <span className="inline-flex items-center gap-1.5 font-bold text-slate-800 text-xs">
          <Bus className="h-3.5 w-3.5 text-blue-500" />
          {val}
        </span>
      ),
    },
    {
      key: 'passType',
      header: 'Pass Tier',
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
        <span className="font-bold text-slate-900">Rs. {val?.toFixed(2)}</span>
      ),
    },
    { key: 'validUntil', header: 'Expiry Date' },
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
          <QrCode className="h-3 w-3" />
          Show QR
        </Button>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <Ticket className="h-6 w-6 text-blue-600" />
            My Digital Transit Passes Wallet
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Student concession smart passes with contactless barcode verification on BMTC buses
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          {/* View mode toggle */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              onClick={() => setViewMode('cards')}
              className={`p-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                viewMode === 'cards'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Cards Wallet View"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Cards
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                viewMode === 'table'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Ledger Table View"
            >
              <List className="h-3.5 w-3.5" />
              Ledger
            </button>
          </div>

          <Link to="/commuter/get-pass">
            <Button variant="primary" className="text-xs font-bold flex items-center gap-1.5 shadow-sm">
              <PlusCircle className="h-4 w-4" />
              Apply For Pass
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Active Pass</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-emerald-600">
            {activePass ? 'VALID' : 'NONE'}
          </p>
          <span className="text-[11px] text-slate-500">
            {activePass ? `Exp: ${activePass.validUntil}` : 'No active pass'}
          </span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Total Passes</span>
            <Ticket className="h-4 w-4 text-blue-600" />
          </div>
          <p className="text-2xl font-black text-slate-900">{totalPasses}</p>
          <span className="text-[11px] text-slate-500">Purchased historically</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Student Subsidy</span>
            <Sparkles className="h-4 w-4 text-amber-500" />
          </div>
          <p className="text-2xl font-black text-amber-600">50% OFF</p>
          <span className="text-[11px] text-amber-700 font-semibold">Govt Concession Applied</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Estimated Savings</span>
            <IndianRupee className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-slate-900">Rs. {estimatedSavings}</p>
          <span className="text-[11px] text-slate-500">Saved vs daily tickets</span>
        </div>
      </div>

      {/* Main Content Area */}
      {viewMode === 'cards' ? (
        <div>
          {passes.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {passes.map((pass) => (
                <div
                  key={pass.id}
                  className="rounded-3xl p-5 bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 text-white shadow-xl border border-slate-800 relative overflow-hidden flex flex-col justify-between group hover:scale-[1.02] transition-all duration-200"
                >
                  {/* Subtle transit watermark */}
                  <div className="absolute -right-6 -bottom-6 opacity-10 pointer-events-none">
                    <Bus className="h-36 w-36 text-white" />
                  </div>

                  <div>
                    {/* Top Row */}
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center">
                          <Bus className="h-4 w-4 text-blue-300" />
                        </div>
                        <div>
                          <p className="text-xs font-black tracking-wider text-white">BMTC PASS</p>
                          <p className="text-[10px] text-blue-300 uppercase">Student Smart Card</p>
                        </div>
                      </div>

                      <Badge variant={pass.status === 'ACTIVE' ? 'success' : 'neutral'}>
                        {pass.status}
                      </Badge>
                    </div>

                    {/* Metallic Smart-Chip graphic */}
                    <div className="w-10 h-7 rounded-md bg-gradient-to-br from-amber-200 via-amber-400 to-amber-600 border border-amber-300/60 shadow-sm flex items-center justify-center mb-4">
                      <div className="w-6 h-4 border border-amber-700/50 rounded-sm" />
                    </div>

                    {/* Passenger & Corridor */}
                    <div className="space-y-1 mb-4">
                      <p className="text-sm font-bold text-white">{pass.studentName || 'Commuter'}</p>
                      <p className="text-xs text-blue-200 font-medium flex items-center gap-1">
                        <Bus className="h-3 w-3 text-blue-400" />
                        {pass.routeName}
                      </p>
                    </div>

                    {/* Pass code & dates */}
                    <div className="grid grid-cols-2 gap-2 text-[11px] pt-3 border-t border-white/10">
                      <div>
                        <span className="text-slate-400 text-[10px] uppercase">PASS CODE</span>
                        <p className="font-mono font-bold text-blue-300">{pass.passCode}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-slate-400 text-[10px] uppercase">VALID UNTIL</span>
                        <p className="font-semibold text-slate-200">{pass.validUntil}</p>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-400">Rs. {pass.amount?.toFixed(0)}</span>
                    <Button
                      variant="primary"
                      onClick={() => setSelectedPass(pass)}
                      className="text-xs py-1 px-3 bg-blue-500 hover:bg-blue-400 text-white flex items-center gap-1.5"
                    >
                      <QrCode className="h-3.5 w-3.5" />
                      Show QR Pass
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <Card className="text-center py-12">
              <Ticket className="h-12 w-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-800">No Digital Passes Yet</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Apply for a student commuter pass to get 50% discount and instant digital QR boarding on all Bangalore buses.
              </p>
              <Link to="/commuter/get-pass" className="inline-block mt-4">
                <Button variant="primary">Get Student Pass Now</Button>
              </Link>
            </Card>
          )}
        </div>
      ) : (
        <Card>
          <Table
            columns={columns}
            data={passes}
            loading={isLoading}
            emptyMessage="You have not been issued any digital bus passes yet."
          />
        </Card>
      )}

      {/* QR Pass Inspection Modal */}
      {selectedPass && (
        <Modal
          isOpen={true}
          onClose={() => setSelectedPass(null)}
          title={`Digital Boarding Pass — ${selectedPass.passCode}`}
        >
          <div className="space-y-4 text-center">
            <div className="p-6 rounded-3xl bg-white border-2 border-slate-200 shadow-xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="h-7 w-7 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-xs">
                    <Bus className="h-4 w-4" />
                  </div>
                  <div className="text-left">
                    <p className="text-xs font-black text-slate-900 tracking-wider">BMTC DIGITAL PASS</p>
                    <p className="text-[10px] text-slate-500 font-semibold">Government of Karnataka</p>
                  </div>
                </div>
                <Badge variant={selectedPass.status === 'ACTIVE' ? 'success' : 'neutral'}>
                  {selectedPass.status}
                </Badge>
              </div>

              {/* High-Contrast QR Code Placeholder Graphic */}
              <div className="p-4 rounded-2xl bg-slate-900 text-white inline-block shadow-md">
                <div className="w-40 h-40 bg-white rounded-xl p-2 flex flex-col items-center justify-center">
                  <QrCode className="w-32 h-32 text-slate-900" />
                  <span className="text-[10px] font-mono text-slate-800 font-bold">{selectedPass.passCode}</span>
                </div>
              </div>

              <div className="space-y-1 text-left text-xs bg-slate-50 p-3 rounded-xl border border-slate-200">
                <p className="text-slate-500 text-[10px] uppercase font-bold">PASSENGER NAME</p>
                <p className="font-bold text-slate-900 text-sm">{selectedPass.studentName}</p>
                <p className="text-slate-500 text-[10px] uppercase font-bold mt-2">ASSIGNED CORRIDOR</p>
                <p className="font-semibold text-blue-700">{selectedPass.routeName}</p>
                <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-slate-200 text-[11px]">
                  <div>
                    <span className="text-slate-400 text-[10px]">ISSUED</span>
                    <p className="font-medium text-slate-700">{selectedPass.createdAt}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px]">VALID UNTIL</span>
                    <p className="font-bold text-emerald-700">{selectedPass.validUntil}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setSelectedPass(null)}>
                Close
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  window.print()
                }}
                className="flex items-center gap-1.5"
              >
                <Download className="h-4 w-4" />
                Print / Save Pass
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

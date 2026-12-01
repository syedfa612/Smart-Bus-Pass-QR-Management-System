import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import api from '../../api/client'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import {
  Ticket,
  CreditCard,
  Check,
  ArrowRight,
  Bus,
  Sparkles,
  QrCode,
  ShieldCheck,
  Zap,
} from 'lucide-react'
import confetti from 'canvas-confetti'
import toast from 'react-hot-toast'

export default function GetPassPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [routeId, setRouteId] = useState('')
  const [passType, setPassType] = useState('Monthly')
  const [paymentMethod, setPaymentMethod] = useState('UPI')

  const { data: routes = [] } = useQuery({
    queryKey: ['routes'],
    queryFn: async () => {
      const res = await api.get('/routes')
      return res.data?.data || []
    },
  })

  const selectedRoute = routes.find((r) => String(r.id) === String(routeId)) || routes[0]

  // Pricing calculation
  const factor = passType === 'Daily' ? 0.2 : passType === 'Quarterly' ? 2.5 : 1.0
  const baseFare = selectedRoute ? selectedRoute.fare : 500
  const rawAmount = Math.round(baseFare * factor)
  // 50% student concession discount
  const studentDiscount = Math.round(rawAmount * 0.5)
  const totalAmount = rawAmount - studentDiscount

  // Compute expiry date preview
  const getExpiryDatePreview = () => {
    const d = new Date()
    if (passType === 'Daily') d.setDate(d.getDate() + 1)
    else if (passType === 'Monthly') d.setMonth(d.getMonth() + 1)
    else if (passType === 'Quarterly') d.setMonth(d.getMonth() + 3)
    return d.toISOString().split('T')[0]
  }

  const passMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.post('/passes', payload)
      return res.data
    },
    onSuccess: () => {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#3b82f6', '#10b981', '#fbbf24', '#8b5cf6'],
      })
      toast.success('Digital student bus pass issued successfully!')
      queryClient.invalidateQueries({ queryKey: ['activePass'] })
      queryClient.invalidateQueries({ queryKey: ['myPasses'] })
      navigate('/commuter')
    },
    onError: (err) => toast.error(err.message),
  })

  const handleApply = (e) => {
    e.preventDefault()
    passMutation.mutate({
      routeId: selectedRoute?.id || 1,
      passType,
      paymentMethod,
    })
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Page Header */}
      <div>
        <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <Ticket className="h-6 w-6 text-blue-600" />
          Apply For Student Transit Pass
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Instant digital verification · Valid on all BMTC Bangalore metro corridors
        </p>
      </div>

      {/* Subsidy Banner */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-blue-500/10 border border-emerald-500/30 flex items-center gap-3 text-emerald-900">
        <div className="h-9 w-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center flex-shrink-0 shadow-sm">
          <Sparkles className="h-5 w-5" />
        </div>
        <div className="flex-1">
          <p className="text-xs font-bold text-emerald-900">
            Karnataka State Student Transit Concession (50% Subsidy)
          </p>
          <p className="text-[11px] text-emerald-700">
            All registered college and school commuters receive 50% concession on standard commuter tariffs.
          </p>
        </div>
        <span className="text-xs font-black px-2.5 py-1 rounded-full bg-emerald-600 text-white shadow-sm">
          50% OFF
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Pass Configuration Form (7 cols) */}
        <div className="lg:col-span-7">
          <Card>
            <form onSubmit={handleApply} className="space-y-5">
              {/* Corridor selection */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                  <Bus className="h-4 w-4 text-blue-600" />
                  Select Bus Corridor
                </label>
                <select
                  value={routeId}
                  onChange={(e) => setRouteId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 font-medium outline-none focus:border-blue-500 focus:bg-white transition"
                >
                  {routes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} — Rs. {r.fare.toFixed(0)} standard
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-400 mt-1">
                  Valid on all ordinary, Suvarna, and feeder buses operating along this line.
                </p>
              </div>

              {/* Pass duration options */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Pass Validity Tier
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {[
                    { id: 'Daily', label: 'Daily Pass', duration: '24 Hours' },
                    { id: 'Monthly', label: 'Monthly Pass', duration: '30 Days' },
                    { id: 'Quarterly', label: 'Quarterly Pass', duration: '90 Days' },
                  ].map((tier) => (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setPassType(tier.id)}
                      className={`p-3 rounded-2xl border text-left transition-all ${
                        passType === tier.id
                          ? 'border-blue-600 bg-blue-50/80 ring-2 ring-blue-500/20'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold text-slate-900">{tier.label}</span>
                        {passType === tier.id && (
                          <div className="h-4 w-4 rounded-full bg-blue-600 text-white flex items-center justify-center">
                            <Check className="h-2.5 w-2.5" />
                          </div>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-500 font-semibold">{tier.duration}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Payment Methods */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Payment Method
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {[
                    { id: 'UPI', label: 'UPI / GPay / PhonePe' },
                    { id: 'CARD', label: 'Debit / Credit Card' },
                    { id: 'COUNTER', label: 'Depot Counter Cash' },
                  ].map((pm) => (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => setPaymentMethod(pm.id)}
                      className={`p-2.5 rounded-xl border text-center text-xs font-bold transition ${
                        paymentMethod === pm.id
                          ? 'border-blue-600 bg-blue-600 text-white shadow-sm'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {pm.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price Breakdown */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                <div className="flex justify-between text-slate-500">
                  <span>Standard Tariff:</span>
                  <span className="line-through">Rs. {rawAmount}</span>
                </div>
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Student Concession (50%):</span>
                  <span>- Rs. {studentDiscount}</span>
                </div>
                <div className="pt-2 border-t border-slate-200 flex justify-between font-black text-slate-900 text-sm">
                  <span>Total Payable:</span>
                  <span className="text-blue-600 text-base">Rs. {totalAmount}</span>
                </div>
              </div>

              <Button
                type="submit"
                variant="primary"
                disabled={passMutation.isPending}
                className="w-full py-3 text-sm font-bold shadow-md flex items-center justify-center gap-2"
              >
                <Zap className="h-4 w-4" />
                {passMutation.isPending ? 'Issuing Pass...' : `Pay Rs. ${totalAmount} & Activate Pass`}
              </Button>
            </form>
          </Card>
        </div>

        {/* Live Pass Preview (5 cols) */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Live Digital Pass Preview
            </span>
            <span className="text-[10px] text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              Interactive
            </span>
          </div>

          <div className="rounded-3xl p-6 bg-gradient-to-br from-blue-900 via-indigo-950 to-slate-950 text-white shadow-2xl border border-blue-800/50 relative overflow-hidden space-y-5">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center">
                  <Bus className="h-4 w-4 text-blue-300" />
                </div>
                <div>
                  <p className="text-xs font-black tracking-wider text-white">BMTC STUDENT PASS</p>
                  <p className="text-[10px] text-blue-300">Bengaluru Metropolitan Transport</p>
                </div>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                ACTIVE
              </span>
            </div>

            {/* Smart Chip graphic */}
            <div className="w-11 h-8 rounded-md bg-gradient-to-br from-amber-200 via-amber-400 to-amber-600 border border-amber-300/60 shadow-sm flex items-center justify-center">
              <div className="w-7 h-5 border border-amber-700/50 rounded-sm" />
            </div>

            {/* Passenger & Corridor info */}
            <div className="space-y-1">
              <p className="text-base font-bold text-white">{user?.name || 'Student Commuter'}</p>
              <p className="text-xs text-blue-200 font-medium flex items-center gap-1.5">
                <Bus className="h-3.5 w-3.5 text-blue-400" />
                {selectedRoute ? selectedRoute.name : 'All Corridors'}
              </p>
            </div>

            {/* Simulated QR Code & Validity */}
            <div className="p-3 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-3">
              <div className="h-16 w-16 bg-white rounded-xl p-1 flex items-center justify-center flex-shrink-0">
                <QrCode className="h-14 w-14 text-slate-900" />
              </div>
              <div className="text-[11px] space-y-0.5">
                <p className="text-slate-400 text-[10px] uppercase font-bold">PASS TIER</p>
                <p className="font-bold text-amber-400">{passType} Pass</p>
                <p className="text-slate-400 text-[10px] uppercase font-bold pt-1">EXPIRY DATE</p>
                <p className="font-semibold text-slate-200">{getExpiryDatePreview()}</p>
              </div>
            </div>

            <div className="pt-2 text-[10px] text-slate-400 flex items-center justify-between">
              <span>Security Hash: SHA-256</span>
              <span className="text-blue-300">Contactless NFC / Barcode</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

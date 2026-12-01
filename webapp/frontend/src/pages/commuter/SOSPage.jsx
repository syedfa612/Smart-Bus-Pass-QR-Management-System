import React, { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import api from '../../api/client'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import { ShieldAlert, AlertOctagon, PhoneCall } from 'lucide-react'
import SOSRadar3D from '../../components/3d/SOSRadar3D'
import toast from 'react-hot-toast'

export default function SOSPage() {
  const navigate = useNavigate()
  const [routeId, setRouteId] = useState('')
  const [reason, setReason] = useState('Medical Emergency Onboard')
  const [location, setLocation] = useState('')
  const [sosDispatched, setSosDispatched] = useState(false)

  const { data: routes = [] } = useQuery({
    queryKey: ['routes'],
    queryFn: async () => {
      const res = await api.get('/routes')
      return res.data?.data || []
    },
  })

  const sosMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.post('/issues', payload)
      return res.data
    },
    onSuccess: () => {
      setSosDispatched(true)
      toast.error('EMERGENCY SOS BROADCASTED TO CENTRAL TRANSIT CONTROL & LOCAL AUTHORITIES!')
    },
    onError: (err) => toast.error(err.message),
  })

  const handleSos = (e) => {
    e.preventDefault()
    sosMutation.mutate({
      routeId: routeId || (routes[0]?.id ?? 1),
      issueType: 'EMERGENCY_SOS',
      severity: 'CRITICAL',
      stopLocation: location,
      description: `CRITICAL COMMUTER SOS: ${reason}. Location: ${location || 'Onboard Corridor'}`,
    })
  }

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div>
        <h2 className="text-xl font-black text-rose-600 flex items-center gap-2">
          <ShieldAlert className="h-6 w-6" />
          Critical Emergency SOS Center
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Instant high-priority dispatch to Central Transit Dispatch Room, Police, and Emergency Medical Services
        </p>
      </div>

      {/* 3D Satellite Dispatch Sphere */}
      <SOSRadar3D active={sosDispatched} location={location} />

      {sosDispatched ? (
        <Card className="bg-rose-50 border-rose-300 text-center p-8 space-y-4 animate-scale-up">
          <div className="h-20 w-20 rounded-full bg-rose-600 text-white flex items-center justify-center mx-auto shadow-lg animate-pulse">
            <AlertOctagon className="h-10 w-10" />
          </div>
          <div>
            <h3 className="text-xl font-black text-rose-900 tracking-tight">
              EMERGENCY SOS BROADCAST ACTIVE
            </h3>
            <p className="text-xs text-rose-800 font-semibold mt-1">
              Alert ID dispatched to nearest Transit Patrol & Depot Control Room.
            </p>
            <p className="text-xs text-slate-600 mt-3 max-w-sm mx-auto">
              Stay in your seat if safe. Central dispatch is coordinating response with the vehicle conductor.
            </p>
          </div>

          <div className="pt-4 border-t border-rose-200">
            <p className="text-[11px] font-bold text-slate-700">Immediate Emergency Helplines:</p>
            <div className="flex justify-center gap-4 mt-2 text-xs font-bold text-rose-700">
              <span>Transit Emergency: 1800-425-1663</span>
              <span>Police / SOS: 112</span>
            </div>
          </div>
        </Card>
      ) : (
        <Card className="border-rose-200 shadow-md">
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-semibold mb-5 flex items-start gap-2.5">
            <AlertOctagon className="h-5 w-5 text-rose-600 flex-shrink-0" />
            <div>
              <p className="font-bold">WARNING: High-Priority Emergency Broadcast</p>
              <p className="text-rose-700 font-normal mt-0.5">
                Triggering SOS immediately notifies emergency dispatchers and nearby crew units with high auditory alerts.
              </p>
            </div>
          </div>

          <form onSubmit={handleSos} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Current Bus Route</label>
              <select
                value={routeId}
                onChange={(e) => setRouteId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-rose-500 focus:bg-white"
              >
                {routes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nature of Emergency</label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-rose-500 focus:bg-white"
              >
                <option value="Medical Emergency Onboard">Medical Emergency Onboard</option>
                <option value="Harassment / Commuter Safety Threat">Harassment / Commuter Safety Threat</option>
                <option value="Reckless / Dangerous Driving">Reckless / Dangerous Driving</option>
                <option value="Vehicle Smoke / Fire / Accident">Vehicle Smoke / Fire / Accident</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Current Location / Nearest Stop</label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Near Mekhri Circle Underpass / Electronic City Toll"
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-rose-500 focus:bg-white"
              />
            </div>

            <Button
              type="submit"
              variant="danger"
              loading={sosMutation.isPending}
              className="w-full py-3.5 text-sm font-black justify-center shadow-lg shadow-rose-500/30 uppercase tracking-wider"
            >
              <ShieldAlert className="h-5 w-5 mr-2" />
              Dispatch Immediate Emergency SOS
            </Button>
          </form>
        </Card>
      )}
    </div>
  )
}

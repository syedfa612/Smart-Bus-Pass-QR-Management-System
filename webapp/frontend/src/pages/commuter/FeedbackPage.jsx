import React, { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import api from '../../api/client'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import {
  Star,
  Send,
  Bus,
  Sparkles,
  ThumbsUp,
  Heart,
  Smile,
  CheckCircle2,
} from 'lucide-react'
import confetti from 'canvas-confetti'
import toast from 'react-hot-toast'

export default function FeedbackPage() {
  const navigate = useNavigate()
  const [routeId, setRouteId] = useState('')
  const [category, setCategory] = useState('Punctuality & Timeliness')
  const [rating, setRating] = useState(5)
  const [hoverRating, setHoverRating] = useState(0)
  const [comments, setComments] = useState('')

  const { data: routes = [] } = useQuery({
    queryKey: ['routes'],
    queryFn: async () => {
      const res = await api.get('/routes')
      return res.data?.data || []
    },
  })

  const feedbackMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.post('/feedback', payload)
      return res.data
    },
    onSuccess: () => {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#fbbf24', '#f59e0b', '#10b981'],
      })
      toast.success('Thank you for rating your commute experience!')
      navigate('/commuter')
    },
    onError: (err) => toast.error(err.message),
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    feedbackMutation.mutate({
      routeId: routeId || (routes[0]?.id ?? 1),
      category,
      rating,
      comments,
    })
  }

  const quickTags = [
    'Driver was courteous & calm',
    'Bus arrived right on schedule',
    'Seats were clean & sanitized',
    'Smooth gear shifts & gentle braking',
    'AC temperature was optimal',
    'Conductor guided new commuters',
  ]

  const ratingLabels = {
    1: 'Poor · Needs Urgent Attention',
    2: 'Below Average · Delay/Discomfort',
    3: 'Average · Decent Transit Ride',
    4: 'Good · Reliable Commute',
    5: 'Excellent · Exemplary Service',
  }

  return (
    <div className="max-w-xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <Star className="h-6 w-6 text-amber-500 fill-amber-500" />
          Rate Your Bus Ride & Experience
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Share your daily commute feedback to reward top BMTC drivers and improve corridor punctuality
        </p>
      </div>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Corridor selector */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
              <Bus className="h-4 w-4 text-blue-600" />
              Bus Corridor Taken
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

          {/* Star Rating Widget */}
          <div className="text-center py-4 bg-gradient-to-b from-amber-50/50 to-transparent rounded-2xl border border-amber-100">
            <label className="block text-xs font-bold uppercase tracking-wider text-amber-800 mb-2">
              Overall Commute Rating
            </label>
            <div className="flex items-center justify-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  onClick={() => setRating(star)}
                  className="p-1 transition-transform hover:scale-125 focus:outline-none"
                >
                  <Star
                    className={`h-9 w-9 transition-colors ${
                      star <= (hoverRating || rating)
                        ? 'fill-amber-400 text-amber-400 drop-shadow-sm'
                        : 'text-slate-200'
                    }`}
                  />
                </button>
              ))}
            </div>
            <p className="text-xs font-bold text-amber-900 mt-2">
              {ratingLabels[hoverRating || rating]}
            </p>
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Service Aspect
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                'Punctuality & Timeliness',
                'Bus Cleanliness & Hygiene',
                'Staff / Driver Politeness',
                'Driving Safety',
                'General Ride Comfort',
                'AC / Ventilation',
              ].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`p-2 rounded-xl border text-center text-[11px] font-bold transition ${
                    category === cat
                      ? 'border-blue-600 bg-blue-50 text-blue-800 ring-2 ring-blue-500/20'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Compliment Chips */}
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
              Quick Compliments (Click to append):
            </span>
            <div className="flex flex-wrap gap-1.5">
              {quickTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() =>
                    setComments((prev) => (prev ? `${prev}. ${tag}` : tag))
                  }
                  className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-semibold transition"
                >
                  + {tag}
                </button>
              ))}
            </div>
          </div>

          {/* Comments */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Passenger Remarks & Suggestions
            </label>
            <textarea
              rows={3}
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              placeholder="Tell us what made this trip good or what can be improved..."
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-blue-500 focus:bg-white transition"
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            disabled={feedbackMutation.isPending}
            className="w-full py-3 text-xs font-bold shadow-md flex items-center justify-center gap-2"
          >
            <Send className="h-4 w-4" />
            {feedbackMutation.isPending ? 'Submitting...' : 'Submit Rating & Feedback'}
          </Button>
        </form>
      </Card>
    </div>
  )
}

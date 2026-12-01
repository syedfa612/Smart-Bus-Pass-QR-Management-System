import React, { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '../../api/client'
import Card from '../../components/ui/Card'
import Table from '../../components/ui/Table'
import Button from '../../components/ui/Button'
import {
  MessageSquare,
  Star,
  Download,
  Search,
  ThumbsUp,
  Smile,
  AlertCircle,
  Bus,
} from 'lucide-react'

export default function FeedbackPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [ratingFilter, setRatingFilter] = useState('ALL')

  const { data: feedback = [], isLoading } = useQuery({
    queryKey: ['adminFeedback'],
    queryFn: async () => {
      const res = await api.get('/feedback')
      return res.data?.data || []
    },
  })

  const downloadCsv = () => {
    window.open('/api/export/feedback.csv', '_blank')
  }

  // Filtered
  const filteredFeedback = useMemo(() => {
    return feedback.filter((f) => {
      const matchesSearch =
        (f.routeName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (f.userName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (f.comments || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (f.category || '').toLowerCase().includes(searchTerm.toLowerCase())
      const matchesRating =
        ratingFilter === 'ALL' ||
        (ratingFilter === 'POSITIVE' ? f.rating >= 4 : ratingFilter === 'CRITICAL' ? f.rating <= 2 : true)
      return matchesSearch && matchesRating
    })
  }, [feedback, searchTerm, ratingFilter])

  // Summary Metrics
  const totalReviews = feedback.length
  const avgRating =
    totalReviews > 0
      ? (feedback.reduce((acc, f) => acc + (f.rating || 0), 0) / totalReviews).toFixed(1)
      : '0.0'
  const fiveStarReviews = feedback.filter((f) => f.rating === 5).length
  const lowRatingReviews = feedback.filter((f) => f.rating <= 2).length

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
      key: 'routeName',
      header: 'Corridor',
      render: (val) => (
        <span className="inline-flex items-center gap-1 font-semibold text-slate-800 text-xs">
          <Bus className="h-3 w-3 text-blue-500" />
          {val}
        </span>
      ),
    },
    { key: 'userName', header: 'Passenger' },
    {
      key: 'category',
      header: 'Aspect',
      render: (val) => (
        <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
          {val || 'General'}
        </span>
      ),
    },
    {
      key: 'rating',
      header: 'Commuter Rating',
      render: (val) => (
        <div className="flex items-center gap-1 font-black text-amber-500 text-xs">
          {val}
          <div className="flex">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star
                key={s}
                className={`h-3 w-3 ${
                  s <= val ? 'fill-amber-400 text-amber-400' : 'text-slate-200'
                }`}
              />
            ))}
          </div>
        </div>
      ),
    },
    {
      key: 'comments',
      header: 'Passenger Comments',
      render: (val) => (
        <p className="text-xs text-slate-700 italic max-w-md truncate">{val || 'No comment text provided.'}</p>
      ),
    },
    { key: 'createdAt', header: 'Submitted At' },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <MessageSquare className="h-6 w-6 text-blue-600" />
            Commuter Ratings & Ride Satisfaction Feedback
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Analyze cleanliness, staff conduct, AC temperature, and punctuality across Bangalore corridors
          </p>
        </div>

        <Button variant="secondary" onClick={downloadCsv} className="text-xs flex items-center gap-1.5 self-start sm:self-auto">
          <Download className="h-3.5 w-3.5" />
          Export CSV Feedback
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Average Rating</span>
            <Star className="h-4 w-4 text-amber-500 fill-amber-400" />
          </div>
          <div className="flex items-baseline gap-1">
            <p className="text-2xl font-black text-slate-900">{avgRating}</p>
            <span className="text-xs font-bold text-slate-400">/ 5.0</span>
          </div>
          <span className="text-[11px] text-emerald-600 font-semibold">Commuter satisfaction</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Total Feedback</span>
            <MessageSquare className="h-4 w-4 text-blue-600" />
          </div>
          <p className="text-2xl font-black text-slate-900">{totalReviews}</p>
          <span className="text-[11px] text-slate-500">Verified passenger ratings</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">5-Star Rides</span>
            <ThumbsUp className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-emerald-600">{fiveStarReviews}</p>
          <span className="text-[11px] text-slate-500">Exemplary service</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Complaints (≤2★)</span>
            <AlertCircle className="h-4 w-4 text-rose-600" />
          </div>
          <p className="text-2xl font-black text-rose-600">{lowRatingReviews}</p>
          <span className="text-[11px] text-slate-500">Actionable service issues</span>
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
              placeholder="Filter by corridor, category, passenger name, or comments..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-blue-500 focus:bg-white transition"
            />
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
            {[
              { id: 'ALL', label: 'All Reviews' },
              { id: 'POSITIVE', label: 'Positive (≥4★)' },
              { id: 'CRITICAL', label: 'Attention (≤2★)' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setRatingFilter(tab.id)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                  ratingFilter === tab.id
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <Table
          columns={columns}
          data={filteredFeedback}
          loading={isLoading}
          emptyMessage="No commuter feedback matches your criteria."
        />
      </Card>
    </div>
  )
}

import { useEffect, useState } from 'react'
import {
  TrendingUp,
  Activity,
  Zap,
  Clock,
  BarChart3,
  PieChart,
  Target,
  History,
} from 'lucide-react'
import { api } from '../utils/api'

type TimeRange = 'week' | 'month' | 'year'

type StatsResponse = {
  ideas: {
    total: number
    by_source: Record<string, number>
    high_urgency: number
  }
  classification: {
    total_ideas?: number
    category_counts: Record<string, number>
    urgency_distribution: Record<string, number>
    avg_urgency: number
  }
  agents: {
    total_agents: number
    active_agents: number
    agent_performance: Array<{
      agent_id: string
      total_processed: number
      success_rate: number
    }>
  }
}

type AgentLog = {
  id: string
  agent_id: string
  action: string
  status: string
  started_at?: string | null
  completed_at?: string | null
  processing_time?: number | null
  error_message?: string | null
}

const EMPTY_STATS: StatsResponse = {
  ideas: {
    total: 0,
    by_source: {},
    high_urgency: 0,
  },
  classification: {
    category_counts: {},
    urgency_distribution: {},
    avg_urgency: 0,
  },
  agents: {
    total_agents: 0,
    active_agents: 0,
    agent_performance: [],
  },
}

const StatsPage = () => {
  const [timeRange, setTimeRange] = useState<TimeRange>('week')
  const [stats, setStats] = useState<StatsResponse>(EMPTY_STATS)
  const [taskHistory, setTaskHistory] = useState<AgentLog[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const getHoursFromRange = (range: TimeRange) => {
    if (range === 'week') return 24 * 7
    if (range === 'month') return 24 * 30
    return 24 * 365
  }

  useEffect(() => {
    const loadStats = async () => {
      setIsLoading(true)
      setError(null)

      try {
        const hours = getHoursFromRange(timeRange)
        const [statsResponse, logsResponse] = await Promise.all([
          api.stats(),
          api.logs.list({ hours, limit: 25 }),
        ])

        setStats(statsResponse.data ?? EMPTY_STATS)
        setTaskHistory(logsResponse.data?.logs ?? [])
      } catch (err: any) {
        setError(err?.response?.data?.detail || 'Failed to load statistics')
      } finally {
        setIsLoading(false)
      }
    }

    loadStats()
  }, [timeRange])

  const getPercentage = (value: number, total: number) => {
    if (!total) return 0
    return Math.round((value / total) * 100)
  }

  const getAgentColor = (agentId: string) => {
    const colors = {
      listener: 'bg-blue-500',
      classifier: 'bg-green-500',
      expander: 'bg-purple-500',
      visualizer: 'bg-pink-500',
      proposer: 'bg-orange-500',
      semantic: 'bg-cyan-500',
      reviewer: 'bg-yellow-500',
      meta: 'bg-red-500',
    }
    return colors[agentId as keyof typeof colors] || 'bg-gray-500'
  }

  const formatDateTime = (value?: string | null) => {
    if (!value) return '—'
    const parsed = new Date(value)
    if (Number.isNaN(parsed.getTime())) return '—'
    return parsed.toLocaleString()
  }

  return (
    <div className="min-h-screen bg-dark-900 mobile-padding">
      <div className="max-w-6xl mx-auto pt-8 pb-24">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Statistics</h1>
            <p className="text-dark-300">System performance and idea analytics</p>
          </div>

          <div className="flex space-x-2">
            <button
              onClick={() => setTimeRange('week')}
              className={`btn ${timeRange === 'week' ? 'btn-primary' : 'btn-secondary'}`}
            >
              Week
            </button>
            <button
              onClick={() => setTimeRange('month')}
              className={`btn ${timeRange === 'month' ? 'btn-primary' : 'btn-secondary'}`}
            >
              Month
            </button>
            <button
              onClick={() => setTimeRange('year')}
              className={`btn ${timeRange === 'year' ? 'btn-primary' : 'btn-secondary'}`}
            >
              Year
            </button>
          </div>
        </div>

        {error && (
          <div className="card p-4 mb-6 border border-red-500/40 bg-red-900/20 text-red-200">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-primary-600 rounded-full flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
            </div>
            <h3 className="text-2xl font-bold text-white mb-1">{stats.ideas.total}</h3>
            <p className="text-dark-400">Total Ideas</p>
          </div>

          <div className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-green-600 rounded-full flex items-center justify-center">
                <Activity className="w-6 h-6 text-white" />
              </div>
            </div>
            <h3 className="text-2xl font-bold text-white mb-1">{stats.agents.active_agents}</h3>
            <p className="text-dark-400">Active Agents</p>
          </div>

          <div className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-yellow-600 rounded-full flex items-center justify-center">
                <Zap className="w-6 h-6 text-white" />
              </div>
            </div>
            <h3 className="text-2xl font-bold text-white mb-1">{stats.ideas.high_urgency}</h3>
            <p className="text-dark-400">High Priority</p>
          </div>

          <div className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-purple-600 rounded-full flex items-center justify-center">
                <Target className="w-6 h-6 text-white" />
              </div>
            </div>
            <h3 className="text-2xl font-bold text-white mb-1">{Math.round(stats.classification.avg_urgency)}%</h3>
            <p className="text-dark-400">Avg Urgency</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          <div className="card p-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-white flex items-center">
                <PieChart className="w-5 h-5 mr-2" />
                Ideas by Source
              </h2>
            </div>

            <div className="space-y-4">
              {Object.entries(stats.ideas.by_source).length === 0 && (
                <p className="text-dark-400">No source data yet.</p>
              )}
              {Object.entries(stats.ideas.by_source).map(([source, count]) => (
                <div key={source} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div
                      className={`w-4 h-4 rounded-full ${
                        source === 'voice' ? 'bg-blue-500' : source === 'text' ? 'bg-green-500' : 'bg-purple-500'
                      }`}
                    />
                    <span className="text-dark-300 capitalize">{source}</span>
                  </div>

                  <div className="flex items-center space-x-3">
                    <div className="w-24 h-2 bg-dark-600 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${
                          source === 'voice' ? 'bg-blue-500' : source === 'text' ? 'bg-green-500' : 'bg-purple-500'
                        }`}
                        style={{ width: `${getPercentage(count, stats.ideas.total)}%` }}
                      />
                    </div>
                    <span className="text-white font-medium w-8 text-right">{count}</span>
                    <span className="text-dark-400 text-sm w-8 text-right">{getPercentage(count, stats.ideas.total)}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-white flex items-center">
                <BarChart3 className="w-5 h-5 mr-2" />
                Categories
              </h2>
            </div>

            <div className="space-y-4">
              {Object.entries(stats.classification.category_counts).length === 0 && (
                <p className="text-dark-400">No category data yet.</p>
              )}
              {Object.entries(stats.classification.category_counts)
                .sort(([, a], [, b]) => b - a)
                .map(([category, count]) => (
                  <div key={category} className="flex items-center justify-between">
                    <span className="text-dark-300 capitalize">{category}</span>
                    <div className="flex items-center space-x-3">
                      <div className="w-24 h-2 bg-dark-600 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary-500"
                          style={{ width: `${getPercentage(count, stats.ideas.total)}%` }}
                        />
                      </div>
                      <span className="text-white font-medium w-8 text-right">{count}</span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>

        <div className="card p-8 mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-white flex items-center">
              <Activity className="w-5 h-5 mr-2" />
              Agent Performance
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {stats.agents.agent_performance.length === 0 && <p className="text-dark-400">No agent performance data yet.</p>}
            {stats.agents.agent_performance.map((agent) => (
              <div key={agent.agent_id} className="bg-dark-700 rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div className={`w-3 h-3 rounded-full ${getAgentColor(agent.agent_id)}`} />
                    <h3 className="font-semibold text-white capitalize">{agent.agent_id}</h3>
                  </div>
                  <span className="text-dark-400 text-sm">{agent.total_processed} tasks</span>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-dark-300 text-sm">Success Rate</span>
                    <span className="text-white font-medium">{Math.round(agent.success_rate * 100)}%</span>
                  </div>
                  <div className="w-full h-2 bg-dark-600 rounded-full overflow-hidden">
                    <div className="h-full bg-green-500" style={{ width: `${agent.success_rate * 100}%` }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-8 mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-white flex items-center">
              <History className="w-5 h-5 mr-2" />
              Agent Task History
            </h2>
            <span className="text-dark-400 text-sm">{taskHistory.length} recent tasks</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left border-b border-dark-600">
                  <th className="py-3 pr-4 text-dark-300 font-medium">Agent</th>
                  <th className="py-3 pr-4 text-dark-300 font-medium">Action</th>
                  <th className="py-3 pr-4 text-dark-300 font-medium">Status</th>
                  <th className="py-3 pr-4 text-dark-300 font-medium">Started</th>
                  <th className="py-3 pr-4 text-dark-300 font-medium">Duration</th>
                </tr>
              </thead>
              <tbody>
                {taskHistory.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-6 text-dark-400">No task history available.</td>
                  </tr>
                )}
                {taskHistory.map((log) => (
                  <tr key={log.id} className="border-b border-dark-700/60">
                    <td className="py-3 pr-4 text-white capitalize">{log.agent_id}</td>
                    <td className="py-3 pr-4 text-dark-200">{log.action}</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`px-2 py-1 rounded text-xs font-medium ${
                          log.status === 'completed'
                            ? 'bg-green-900/40 text-green-300'
                            : log.status === 'failed'
                              ? 'bg-red-900/40 text-red-300'
                              : 'bg-yellow-900/40 text-yellow-300'
                        }`}
                      >
                        {log.status}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-dark-300">{formatDateTime(log.started_at)}</td>
                    <td className="py-3 pr-4 text-dark-300">
                      {typeof log.processing_time === 'number' ? `${log.processing_time.toFixed(2)}s` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card p-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-white flex items-center">
              <Clock className="w-5 h-5 mr-2" />
              Urgency Distribution
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {Object.entries(stats.classification.urgency_distribution).length === 0 && (
              <p className="text-dark-400">No urgency distribution data yet.</p>
            )}
            {Object.entries(stats.classification.urgency_distribution).map(([level, count]) => (
              <div key={level} className="text-center">
                <div
                  className={`w-20 h-20 rounded-full mx-auto mb-4 flex items-center justify-center ${
                    level === 'high' ? 'bg-red-600' : level === 'medium' ? 'bg-yellow-600' : 'bg-green-600'
                  }`}
                >
                  <span className="text-white font-bold text-lg">{count}</span>
                </div>
                <h3 className="font-semibold text-white capitalize mb-2">{level}</h3>
                <p className="text-dark-400 text-sm">{getPercentage(count, stats.ideas.total)}% of ideas</p>
              </div>
            ))}
          </div>
        </div>

        {isLoading && <p className="text-dark-400 mt-4">Loading statistics…</p>}
      </div>
    </div>
  )
}

export default StatsPage

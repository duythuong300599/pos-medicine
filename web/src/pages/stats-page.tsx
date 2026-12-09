import { useState, useEffect, useCallback } from 'react'
import { toast } from 'sonner'
import { Skeleton } from '@/components/ui/skeleton'
import { getDashboardData } from '@/lib/supabase-operations'
import {
  aggregateDashboard,
  getStatsDateRange,
  getPreviousPeriod,
  type StatsDateFilter,
  type DashboardAggregated,
  type DashboardStats,
} from '@/lib/dashboard-utils'
import { todayCustomRange, type CustomDateRange } from '@/lib/custom-date-range'
import { StatsFilterBar } from './stats/stats-filter-bar'
import { KpiCards } from './stats/kpi-cards'
import { RevenueChart } from './stats/revenue-chart'
import { PeriodComparison } from './stats/period-comparison'

function StatsSkeletons() {
  return (
    <div className="space-y-6 p-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-64 rounded-xl" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-48 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
      </div>
    </div>
  )
}

function EmptyState({ message = 'Chưa có dữ liệu trong khoảng thời gian này' }: { message?: string }) {
  return (
    <div className="flex h-64 flex-col items-center justify-center text-muted-foreground">
      <p className="text-sm">{message}</p>
    </div>
  )
}

export function StatsPage() {
  const [allTimeStats, setAllTimeStats] = useState<DashboardStats | null>(null)
  const [allTimeLoading, setAllTimeLoading] = useState(true)

  const [filter, setFilter] = useState<StatsDateFilter>('7days')
  const [customRange, setCustomRange] = useState<CustomDateRange>(todayCustomRange)
  const [data, setData] = useState<DashboardAggregated | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadAllTime = async () => {
      try {
        const { from, to } = getStatsDateRange('all')
        const current = await getDashboardData(from, to)
        const aggregated = aggregateDashboard(
          current,
          { transactions: [], transactionItems: [], products: [] },
          from,
          to,
        )
        setAllTimeStats(aggregated.stats)
      } catch {
        toast.error('Không thể tải dữ liệu tổng quan')
      } finally {
        setAllTimeLoading(false)
      }
    }
    loadAllTime()
  }, [])

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const { from, to } = getStatsDateRange(filter, customRange)
      const prev = getPreviousPeriod(from, to)

      const [current, previous] = await Promise.all([
        getDashboardData(from, to),
        getDashboardData(prev.from, prev.to),
      ])

      const aggregated = aggregateDashboard(current, previous, from, to)
      setData(aggregated)
    } catch {
      toast.error('Không thể tải dữ liệu thống kê')
    } finally {
      setLoading(false)
    }
  }, [filter, customRange])

  useEffect(() => {
    loadData()
  }, [loadData])

  return (
    <div className="flex h-full flex-col">
      <div className="border-b px-6 py-4">
        <h1 className="text-xl font-semibold">Thống kê</h1>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* All-time summary — always visible on top */}
        {!allTimeLoading && allTimeStats && allTimeStats.orderCount > 0 && (
          <div className="border-b px-6 py-4">
            <p className="mb-3 text-sm font-semibold text-muted-foreground">Tổng quan</p>
            <KpiCards stats={allTimeStats} />
          </div>
        )}

        {/* Time filter tabs */}
        <StatsFilterBar
          value={filter}
          onChange={setFilter}
          customRange={customRange}
          onCustomRangeChange={setCustomRange}
        />

        {/* Filtered section */}
        {loading ? (
          <StatsSkeletons />
        ) : !data || data.stats.orderCount === 0 ? (
          <EmptyState />
        ) : (
          <div className="space-y-6 p-6">
            <KpiCards stats={data.stats} />
            <RevenueChart data={data.dailyRevenue} />
            <PeriodComparison data={data.comparison} />
          </div>
        )}
      </div>
    </div>
  )
}

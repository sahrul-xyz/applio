import { useEffect, useState } from 'react'
import { Stack } from '@phosphor-icons/react'
import { dashboardService } from '../../services/dashboard.service.js'
import PageHeader from '../../components/ui/PageHeader.jsx'
import Card from '../../components/ui/Card.jsx'
import Alert from '../../components/ui/Alert.jsx'
import Spinner from '../../components/ui/Spinner.jsx'
import StatCard from '../../components/dashboard/StatCard.jsx'
import { STATUS_CARDS } from '../../components/dashboard/statusCards.js'
import StatusChart from '../../components/dashboard/StatusChart.jsx'
import { StaggerGroup, StaggerItem } from '../../components/motion/MotionPrimitives.jsx'

export default function Analytics() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const [summary, distribution] = await Promise.all([
          dashboardService.summary(),
          dashboardService.statusDistribution(),
        ])
        if (!active) return
        setData({ summary: summary.data, distribution: distribution.data })
      } catch (err) {
        if (active) setError(err.message || 'Gagal memuat analytics')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [])

  return (
    <div>
      <PageHeader
        title="Analytics"
        description="Ringkasan performa dan distribusi status lamaran kamu."
      />

      {loading && <Spinner label="Memuat analytics…" />}
      {error && <Alert variant="error">{error}</Alert>}

      {data && (
        <StaggerGroup className="space-y-5">
          <StaggerItem>
            <StaggerGroup delay={0.04} className="grid grid-cols-2 gap-4 xl:grid-cols-3">
              <StaggerItem>
                <StatCard
                  label="Total Lamaran"
                  value={data.distribution.total}
                  icon={Stack}
                  tone="blue"
                />
              </StaggerItem>
              {STATUS_CARDS.map(({ status, icon, tone }) => {
                const item = data.distribution.distribution.find(
                  (entry) => entry.status === status,
                )

                return (
                  <StaggerItem key={status}>
                    <StatCard
                      label={status}
                      value={item?.count ?? 0}
                      icon={icon}
                      tone={tone}
                    />
                  </StaggerItem>
                )
              })}
            </StaggerGroup>
          </StaggerItem>

          <StaggerItem>
            <Card>
              <h2 className="mb-4 text-xl font-extrabold text-ink sm:mb-5 sm:text-2xl">
                Distribusi Status Lamaran
              </h2>
              <StatusChart
                total={data.distribution.total}
                distribution={data.distribution.distribution}
              />
            </Card>
          </StaggerItem>
        </StaggerGroup>
      )}
    </div>
  )
}

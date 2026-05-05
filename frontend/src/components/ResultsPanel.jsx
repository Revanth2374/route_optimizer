import { X, Trophy, Clock, Route, Zap, TrendingDown } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, RadarChart, Radar, PolarGrid, PolarAngleAxis } from 'recharts'

const ALGO_COLORS = {
  'Dijkstra': '#3b82f6',
  'A*': '#10b981',
  'ML-Enhanced': '#f59e0b',
  'Quantum-QAOA': '#8b5cf6',
}

export default function ResultsPanel({ results, onClose }) {
  if (!results) return null
  const { results: algos, best_algorithm, computation_time_ms, weather_conditions } = results

  const chartData = algos.map(r => ({
    name: r.algorithm.replace('-Enhanced', '').replace('-QAOA', ''),
    'Distance (km)': +(r.total_distance_m / 1000).toFixed(2),
    'Time (min)': +(r.total_time_s / 60).toFixed(1),
    'Cost Score': +r.cost_score.toFixed(1),
  }))

  return (
    <aside style={{
      width: '320px',
      minWidth: '320px',
      height: '100%',
      background: 'var(--bg-deep)',
      borderLeft: '1px solid var(--border-subtle)',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      animation: 'slide-in-up 0.3s ease',
    }}>
      {/* Header */}
      <div style={{
        padding: '14px 16px',
        borderBottom: '1px solid var(--border-subtle)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexShrink: 0,
      }}>
        <div>
          <h3 style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
            ROUTE RESULTS
          </h3>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
            Computed in {computation_time_ms}ms
          </div>
        </div>
        <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', padding: '4px' }}>
          <X size={16} />
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '14px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {/* Best algorithm badge */}
        <div style={{
          padding: '12px',
          background: 'rgba(0,255,136,0.06)',
          border: '1px solid rgba(0,255,136,0.2)',
          borderRadius: 'var(--radius-sm)',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
        }}>
          <Trophy size={18} color="var(--accent-green)" />
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>BEST ALGORITHM</div>
            <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--accent-green)' }}>{best_algorithm}</div>
          </div>
        </div>

        {/* Per-algorithm cards */}
        {algos.map((r, i) => (
          <AlgoCard key={r.algorithm} result={r} isBest={r.algorithm === best_algorithm} rank={i + 1} />
        ))}

        {/* Bar chart comparison */}
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', padding: '12px' }}>
          <div style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '10px', letterSpacing: '0.08em' }}>
            TRAVEL TIME COMPARISON (min)
          </div>
          <ResponsiveContainer width="100%" height={120}>
            <BarChart data={chartData} barSize={24}>
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#7da5c4' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#7da5c4' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-active)', borderRadius: '6px', fontSize: '12px' }}
                labelStyle={{ color: 'var(--accent-cyan)' }}
              />
              <Bar dataKey="Time (min)" fill="var(--accent-cyan)" radius={[2, 2, 0, 0]}
                label={{ position: 'top', fontSize: 10, fill: '#7da5c4' }} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Distance comparison */}
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', padding: '12px' }}>
          <div style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '10px', letterSpacing: '0.08em' }}>
            DISTANCE COMPARISON (km)
          </div>
          <ResponsiveContainer width="100%" height={120}>
            <BarChart data={chartData} barSize={24}>
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#7da5c4' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#7da5c4' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-active)', borderRadius: '6px', fontSize: '12px' }}
              />
              <Bar dataKey="Distance (km)" fill="var(--accent-purple)" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Weather impact */}
        {weather_conditions && (
          <WeatherImpactCard weather={weather_conditions} />
        )}
      </div>
    </aside>
  )
}

function AlgoCard({ result, isBest, rank }) {
  const color = ALGO_COLORS[result.algorithm] || '#ffffff'
  const km = (result.total_distance_m / 1000).toFixed(2)
  const mins = Math.round(result.total_time_s / 60)
  const secs = Math.round(result.total_time_s % 60)

  return (
    <div style={{
      padding: '12px',
      background: isBest ? `${color}0a` : 'var(--bg-card)',
      border: `1px solid ${isBest ? color + '40' : 'var(--border-subtle)'}`,
      borderRadius: 'var(--radius-sm)',
      position: 'relative',
    }}>
      {isBest && (
        <div style={{
          position: 'absolute', top: '-1px', right: '10px',
          background: color, color: '#000',
          fontSize: '9px', fontWeight: 700,
          padding: '2px 6px', borderRadius: '0 0 4px 4px',
          fontFamily: 'var(--font-mono)',
        }}>
          BEST
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
        <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: color, boxShadow: `0 0 8px ${color}` }} />
        <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>{result.algorithm}</span>
        <span style={{ marginLeft: 'auto', fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>#{rank}</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
        <Metric icon={<Route size={11} />} label="Distance" value={`${km} km`} color={color} />
        <Metric icon={<Clock size={11} />} label="Time" value={`${mins}m ${secs}s`} color={color} />
        <Metric icon={<Zap size={11} />} label="Traffic" value={`×${result.traffic_factor?.toFixed(2) || '1.00'}`} color={color} />
        <Metric icon={<TrendingDown size={11} />} label="Cost Score" value={result.cost_score?.toFixed(1) || '—'} color={color} />
      </div>

      {result.algorithm === 'Quantum-QAOA' && result.metadata?.paths_evaluated && (
        <div style={{ marginTop: '8px', fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--accent-quantum)', opacity: 0.7 }}>
          ⚛ {result.metadata.paths_evaluated} quantum paths evaluated
        </div>
      )}
    </div>
  )
}

function Metric({ icon, label, value, color }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-muted)' }}>
        {icon}
        <span style={{ fontSize: '10px', fontFamily: 'var(--font-mono)' }}>{label}</span>
      </div>
      <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{value}</span>
    </div>
  )
}

function WeatherImpactCard({ weather }) {
  const impact = weather.rain_1h > 5 ? 'HIGH' : weather.rain_1h > 0 ? 'MEDIUM' : 'LOW'
  const impactColor = impact === 'HIGH' ? 'var(--accent-red)' : impact === 'MEDIUM' ? 'var(--accent-amber)' : 'var(--accent-green)'

  return (
    <div style={{
      padding: '12px',
      background: 'var(--bg-card)',
      border: '1px solid var(--border-subtle)',
      borderRadius: 'var(--radius-sm)',
    }}>
      <div style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '8px', letterSpacing: '0.08em' }}>
        WEATHER IMPACT
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontSize: '13px', color: 'var(--text-primary)' }}>{weather.weather_desc || weather.weather_main}</div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
            {Math.round(weather.temp)}°C • Wind {(weather.wind_speed * 3.6).toFixed(0)} km/h
          </div>
          {weather.rain_1h > 0 && (
            <div style={{ fontSize: '11px', color: 'var(--accent-cyan)', marginTop: '2px' }}>
              Rain: {weather.rain_1h} mm/h
            </div>
          )}
        </div>
        <div style={{
          padding: '4px 10px',
          background: `${impactColor}15`,
          border: `1px solid ${impactColor}40`,
          borderRadius: '4px',
          fontSize: '11px',
          fontFamily: 'var(--font-mono)',
          fontWeight: 700,
          color: impactColor,
        }}>
          {impact}
        </div>
      </div>
      {weather.source === 'simulated' && (
        <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '6px', fontFamily: 'var(--font-mono)' }}>
          * Simulated weather data (add API key for live data)
        </div>
      )}
    </div>
  )
}
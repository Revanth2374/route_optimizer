import { Route, Truck, Network, Cpu, Zap } from 'lucide-react'

const TABS = [
  { id: 'route', label: 'Route Planner', icon: Route },
  { id: 'vrp', label: 'Pickup & Delivery', icon: Truck },
  { id: 'tsp', label: 'TSP Optimizer', icon: Network },
]

export default function TopBar({ activeTab, onTabChange, isLoading, weather }) {
  return (
    <header style={{
      display: 'flex',
      alignItems: 'center',
      height: '52px',
      padding: '0 16px',
      background: 'var(--bg-deep)',
      borderBottom: '1px solid var(--border-subtle)',
      gap: '24px',
      flexShrink: 0,
      zIndex: 100,
    }}>
      {/* Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginRight: '8px' }}>
        <div style={{
          width: '28px', height: '28px',
          background: 'linear-gradient(135deg, var(--accent-cyan), var(--accent-quantum))',
          borderRadius: '6px',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Zap size={16} color="#000" strokeWidth={2.5} />
        </div>
        <span style={{
          fontFamily: 'var(--font-mono)',
          fontSize: '14px',
          fontWeight: 700,
          color: 'var(--accent-cyan)',
          letterSpacing: '0.05em',
        }}>
          RouteIQ
        </span>
      </div>

      {/* Tab navigation */}
      <nav style={{ display: 'flex', gap: '4px', flex: 1 }}>
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => onTabChange(id)}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              padding: '5px 12px',
              borderRadius: 'var(--radius-sm)',
              border: 'none',
              background: activeTab === id ? 'var(--bg-elevated)' : 'transparent',
              color: activeTab === id ? 'var(--accent-cyan)' : 'var(--text-secondary)',
              fontSize: '13px',
              fontWeight: activeTab === id ? 600 : 400,
              borderBottom: activeTab === id ? '2px solid var(--accent-cyan)' : '2px solid transparent',
              transition: 'all 0.15s ease',
            }}
          >
            <Icon size={14} />
            {label}
          </button>
        ))}
      </nav>

      {/* Status indicators */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        {isLoading && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <div className="animate-spin" style={{
              width: '12px', height: '12px',
              border: '2px solid var(--border-active)',
              borderTopColor: 'var(--accent-cyan)',
              borderRadius: '50%',
            }} />
            <span style={{ fontSize: '11px', color: 'var(--accent-cyan)', fontFamily: 'var(--font-mono)' }}>
              COMPUTING...
            </span>
          </div>
        )}

        {/* Algorithm badges */}
        <div style={{ display: 'flex', gap: '4px' }}>
          {[
            { label: 'DJK', color: 'var(--algo-dijkstra)' },
            { label: 'A*', color: 'var(--algo-astar)' },
            { label: 'ML', color: 'var(--algo-ml)' },
            { label: 'QT', color: 'var(--algo-quantum)' },
          ].map(({ label, color }) => (
            <div key={label} style={{
              padding: '2px 6px',
              background: `${color}18`,
              border: `1px solid ${color}40`,
              borderRadius: '3px',
              fontSize: '10px',
              fontFamily: 'var(--font-mono)',
              color,
              fontWeight: 700,
            }}>
              {label}
            </div>
          ))}
        </div>

        {/* Weather status */}
        {weather && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: '4px',
            padding: '3px 8px',
            background: 'var(--bg-card)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-sm)',
            fontSize: '12px',
            color: 'var(--text-secondary)',
          }}>
            <span>{weather.weather_main === 'Clear' ? '☀️' : weather.weather_main === 'Rain' ? '🌧️' : '☁️'}</span>
            <span style={{ fontFamily: 'var(--font-mono)' }}>{Math.round(weather.temp || 25)}°C</span>
          </div>
        )}

        <div style={{
          display: 'flex', alignItems: 'center', gap: '5px',
          fontSize: '11px', color: 'var(--text-muted)',
          fontFamily: 'var(--font-mono)',
        }}>
          <div style={{
            width: '6px', height: '6px',
            borderRadius: '50%',
            background: 'var(--accent-green)',
            boxShadow: '0 0 6px var(--accent-green)',
          }} />
          LIVE
        </div>
      </div>
    </header>
  )
}
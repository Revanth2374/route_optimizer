import { MapPin, Navigation, ChevronDown, Play, RotateCcw, Crosshair } from 'lucide-react'

const ALGORITHMS = [
  { id: 'all', label: 'All Algorithms', desc: 'Compare all methods', color: 'var(--text-secondary)' },
  { id: 'dijkstra', label: 'Dijkstra', desc: 'Classic shortest path', color: 'var(--algo-dijkstra)' },
  { id: 'astar', label: 'A* Search', desc: 'Heuristic guided', color: 'var(--algo-astar)' },
  { id: 'ml', label: 'ML Enhanced', desc: 'Traffic & weather aware', color: 'var(--algo-ml)' },
  { id: 'quantum', label: 'Quantum QAOA', desc: 'Quantum optimization', color: 'var(--algo-quantum)' },
]

export default function AlgorithmPanel({
  origin, destination,
  onOriginChange, onDestinationChange,
  selectedAlgorithm, onAlgorithmChange,
  mapClickMode, onSetMapClickMode,
  onCompute, onClear,
  isLoading, error
}) {
  const formatCoord = (coord) => coord ? `${coord.lat.toFixed(4)}, ${coord.lng.toFixed(4)}` : null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* Header */}
      <div>
        <h2 style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-secondary)', letterSpacing: '0.1em', textTransform: 'uppercase', fontFamily: 'var(--font-mono)' }}>
          Route Configuration
        </h2>
        <div style={{ height: '1px', background: 'var(--border-subtle)', marginTop: '8px' }} />
      </div>

      {/* Location inputs */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <LocationInput
          icon={<MapPin size={14} color="var(--accent-green)" />}
          label="ORIGIN"
          value={formatCoord(origin)}
          placeholder="Click map or enter coordinates"
          isActive={mapClickMode === 'origin'}
          onPickFromMap={() => onSetMapClickMode(mapClickMode === 'origin' ? null : 'origin')}
          accentColor="var(--accent-green)"
          onChange={(lat, lng) => onOriginChange({ lat, lng })}
        />
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <div style={{ width: '1px', height: '12px', background: 'var(--border-subtle)' }} />
        </div>
        <LocationInput
          icon={<Navigation size={14} color="var(--accent-red)" />}
          label="DESTINATION"
          value={formatCoord(destination)}
          placeholder="Click map or enter coordinates"
          isActive={mapClickMode === 'destination'}
          onPickFromMap={() => onSetMapClickMode(mapClickMode === 'destination' ? null : 'destination')}
          accentColor="var(--accent-red)"
          onChange={(lat, lng) => onDestinationChange({ lat, lng })}
        />
      </div>

      {/* Map click hint */}
      {mapClickMode && (
        <div style={{
          padding: '8px 12px',
          background: 'rgba(0, 212, 255, 0.08)',
          border: '1px solid var(--border-active)',
          borderRadius: 'var(--radius-sm)',
          fontSize: '12px',
          color: 'var(--accent-cyan)',
          fontFamily: 'var(--font-mono)',
          display: 'flex', alignItems: 'center', gap: '8px',
        }}>
          <div className="animate-pulse" style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--accent-cyan)' }} />
          Click map to set {mapClickMode}
        </div>
      )}

      {/* Algorithm selection */}
      <div>
        <label style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', letterSpacing: '0.08em', display: 'block', marginBottom: '8px' }}>
          ALGORITHM
        </label>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {ALGORITHMS.map(algo => (
            <AlgoOption
              key={algo.id}
              {...algo}
              selected={selectedAlgorithm === algo.id}
              onSelect={() => onAlgorithmChange(algo.id)}
            />
          ))}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div style={{
          padding: '10px 12px',
          background: 'rgba(255, 64, 96, 0.1)',
          border: '1px solid rgba(255, 64, 96, 0.3)',
          borderRadius: 'var(--radius-sm)',
          fontSize: '12px',
          color: 'var(--accent-red)',
        }}>
          ⚠ {error}
        </div>
      )}

      {/* Action buttons */}
      <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
        <button
          onClick={onCompute}
          disabled={isLoading || !origin || !destination}
          style={{
            flex: 1,
            padding: '10px 16px',
            background: isLoading
              ? 'var(--bg-card)'
              : 'linear-gradient(135deg, var(--accent-cyan), #0099cc)',
            border: 'none',
            borderRadius: 'var(--radius-sm)',
            color: isLoading ? 'var(--text-secondary)' : '#000',
            fontSize: '13px',
            fontWeight: 700,
            fontFamily: 'var(--font-mono)',
            letterSpacing: '0.06em',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            boxShadow: (!isLoading && origin && destination) ? '0 0 16px rgba(0,212,255,0.3)' : 'none',
          }}
        >
          {isLoading ? (
            <>
              <div className="animate-spin" style={{ width: '12px', height: '12px', border: '2px solid var(--text-muted)', borderTopColor: 'var(--accent-cyan)', borderRadius: '50%' }} />
              COMPUTING
            </>
          ) : (
            <>
              <Play size={12} />
              COMPUTE ROUTE
            </>
          )}
        </button>

        <button
          onClick={onClear}
          style={{
            padding: '10px 12px',
            background: 'var(--bg-card)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-sm)',
            color: 'var(--text-secondary)',
          }}
        >
          <RotateCcw size={14} />
        </button>
      </div>

      {/* Quick test locations */}
      <QuickLocations onOriginChange={onOriginChange} onDestinationChange={onDestinationChange} />
    </div>
  )
}

function LocationInput({ icon, label, value, placeholder, isActive, onPickFromMap, accentColor, onChange }) {
  return (
    <div style={{
      background: 'var(--bg-card)',
      border: `1px solid ${isActive ? accentColor : 'var(--border-subtle)'}`,
      borderRadius: 'var(--radius-sm)',
      padding: '10px 12px',
      transition: 'border-color 0.15s ease',
      boxShadow: isActive ? `0 0 12px ${accentColor}20` : 'none',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {icon}
          <span style={{ fontSize: '10px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', letterSpacing: '0.1em' }}>{label}</span>
        </div>
        <button
          onClick={onPickFromMap}
          style={{
            background: isActive ? `${accentColor}20` : 'transparent',
            border: `1px solid ${isActive ? accentColor : 'var(--border-subtle)'}`,
            borderRadius: '3px',
            padding: '2px 6px',
            color: isActive ? accentColor : 'var(--text-muted)',
            fontSize: '10px',
            display: 'flex', alignItems: 'center', gap: '3px',
          }}
        >
          <Crosshair size={10} />
          MAP
        </button>
      </div>
      <div style={{ fontSize: '12px', fontFamily: 'var(--font-mono)', color: value ? 'var(--text-primary)' : 'var(--text-muted)' }}>
        {value || placeholder}
      </div>
    </div>
  )
}

function AlgoOption({ id, label, desc, color, selected, onSelect }) {
  return (
    <button
      onClick={onSelect}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        padding: '8px 10px',
        background: selected ? `${color}12` : 'transparent',
        border: `1px solid ${selected ? color + '40' : 'var(--border-subtle)'}`,
        borderRadius: 'var(--radius-sm)',
        textAlign: 'left',
        transition: 'all 0.15s ease',
      }}
    >
      <div style={{
        width: '8px', height: '8px',
        borderRadius: '50%',
        background: selected ? color : 'var(--text-muted)',
        boxShadow: selected ? `0 0 6px ${color}` : 'none',
        flexShrink: 0,
      }} />
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: '13px', color: selected ? color : 'var(--text-primary)', fontWeight: selected ? 600 : 400 }}>
          {label}
        </div>
        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{desc}</div>
      </div>
      {selected && (
        <div style={{ width: '4px', height: '4px', borderRadius: '50%', background: color, boxShadow: `0 0 6px ${color}` }} />
      )}
    </button>
  )
}

function QuickLocations({ onOriginChange, onDestinationChange }) {
  const presets = [
    {
      label: 'City Center → Airport',
      origin: { lat: 17.3850, lng: 78.4867 },
      dest: { lat: 17.2403, lng: 78.4294 }
    },
    {
      label: 'HITEC City → Old City',
      origin: { lat: 17.4455, lng: 78.3772 },
      dest: { lat: 17.3607, lng: 78.4742 }
    },
    {
      label: 'Jubilee Hills → Secunderabad',
      origin: { lat: 17.4257, lng: 78.4065 },
      dest: { lat: 17.4382, lng: 78.4990 }
    },
  ]

  return (
    <div>
      <label style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', letterSpacing: '0.08em', display: 'block', marginBottom: '6px' }}>
        QUICK PRESETS
      </label>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        {presets.map((p, i) => (
          <button
            key={i}
            onClick={() => { onOriginChange(p.origin); onDestinationChange(p.dest) }}
            style={{
              padding: '6px 10px',
              background: 'var(--bg-card)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-sm)',
              color: 'var(--text-secondary)',
              fontSize: '12px',
              textAlign: 'left',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={e => e.target.style.borderColor = 'var(--border-active)'}
            onMouseLeave={e => e.target.style.borderColor = 'var(--border-subtle)'}
          >
            {p.label}
          </button>
        ))}
      </div>
    </div>
  )
}
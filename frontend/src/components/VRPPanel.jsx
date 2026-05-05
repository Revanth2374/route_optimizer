import { useState } from 'react'
import { Plus, Trash2, Truck, Package, Play, ChevronDown, ChevronUp } from 'lucide-react'
import { vrpAPI } from '../utils/api'

const DEFAULT_VEHICLE = {
  vehicle_id: 'v_001',
  current_location: { lat: 17.3850, lng: 78.4867 },
  capacity: 4, speed_kmh: 40, fuel_cost_per_km: 5.0, available: true
}
const DEFAULT_REQUEST = {
  request_id: 'req_001',
  pickup: { lat: 17.4000, lng: 78.4600 },
  dropoff: { lat: 17.4300, lng: 78.5000 },
  priority: 'medium', num_passengers: 1
}

// ── onVRPResult(vrpResponse) is a NEW prop — parent (App.jsx) passes it so
// VRP coordinates can be forwarded to MapView.
export default function VRPPanel({ onVRPResult }) {
  const [requests, setRequests] = useState([{ ...DEFAULT_REQUEST }])
  const [vehicles, setVehicles] = useState([{ ...DEFAULT_VEHICLE }])
  const [optimizeFor, setOptimizeFor] = useState('balanced')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [expandedSection, setExpandedSection] = useState('requests')

  const addRequest = () => {
    const id = `req_${String(requests.length + 1).padStart(3, '0')}`
    setRequests(rs => [...rs, {
      request_id: id,
      pickup: { lat: 17.38 + Math.random() * 0.1, lng: 78.45 + Math.random() * 0.1 },
      dropoff: { lat: 17.40 + Math.random() * 0.1, lng: 78.47 + Math.random() * 0.1 },
      priority: ['low', 'medium', 'high'][Math.floor(Math.random() * 3)],
      num_passengers: Math.ceil(Math.random() * 3)
    }])
  }

  const addVehicle = () => {
    const id = `v_${String(vehicles.length + 1).padStart(3, '0')}`
    setVehicles(vs => [...vs, {
      ...DEFAULT_VEHICLE,
      vehicle_id: id,
      current_location: {
        lat: 17.36 + Math.random() * 0.05,
        lng: 78.46 + Math.random() * 0.05
      }
    }])
  }

  const handleOptimize = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await vrpAPI.optimize({
        requests, vehicles,
        optimize_for: optimizeFor,
        max_wait_minutes: 30
      })
      setResult(res)
      // ── FIX 2: forward VRP result to parent so MapView can render routes ──
      onVRPResult?.(res)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const priorityColor = {
    low: '#7da5c4', medium: '#f59e0b',
    high: '#ff4060', critical: '#ff0040'
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <div>
        <h2 style={{
          fontSize: '13px', fontWeight: 700,
          color: 'var(--text-secondary)', letterSpacing: '0.1em',
          textTransform: 'uppercase', fontFamily: 'var(--font-mono)'
        }}>
          Pickup &amp; Delivery
        </h2>
        <div style={{ height: '1px', background: 'var(--border-subtle)', marginTop: '8px' }} />
      </div>

      {/* Requests section */}
      <Section
        title={`REQUESTS (${requests.length})`}
        expanded={expandedSection === 'requests'}
        onToggle={() => setExpandedSection(s => s === 'requests' ? null : 'requests')}
        // ── FIX 1: pass handler separately so Section stops propagation ──
        onAdd={addRequest}
      >
        {requests.map((req, i) => (
          <div key={req.request_id} style={{
            background: 'var(--bg-card)', border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-sm)', padding: '10px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Package size={12} color="var(--accent-cyan)" />
                <span style={{ fontSize: '12px', fontFamily: 'var(--font-mono)', color: 'var(--accent-cyan)' }}>
                  {req.request_id}
                </span>
              </div>
              <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                <span style={{
                  fontSize: '10px', padding: '2px 6px', borderRadius: '3px',
                  background: `${priorityColor[req.priority]}20`,
                  color: priorityColor[req.priority],
                  fontFamily: 'var(--font-mono)', fontWeight: 700,
                }}>{req.priority.toUpperCase()}</span>
                <button
                  onClick={() => setRequests(rs => rs.filter((_, j) => j !== i))}
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                >
                  <Trash2 size={11} />
                </button>
              </div>
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <div>📍 Pickup: {req.pickup.lat.toFixed(4)}, {req.pickup.lng.toFixed(4)}</div>
              <div>🏁 Drop: {req.dropoff.lat.toFixed(4)}, {req.dropoff.lng.toFixed(4)}</div>
              <div>👥 Passengers: {req.num_passengers}</div>
            </div>
          </div>
        ))}
      </Section>

      {/* Vehicles section */}
      <Section
        title={`VEHICLES (${vehicles.length})`}
        expanded={expandedSection === 'vehicles'}
        onToggle={() => setExpandedSection(s => s === 'vehicles' ? null : 'vehicles')}
        onAdd={addVehicle}
      >
        {vehicles.map((v, i) => (
          <div key={v.vehicle_id} style={{
            background: 'var(--bg-card)', border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-sm)', padding: '10px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Truck size={12} color="var(--accent-green)" />
                <span style={{ fontSize: '12px', fontFamily: 'var(--font-mono)', color: 'var(--accent-green)' }}>
                  {v.vehicle_id}
                </span>
              </div>
              <button
                onClick={() => setVehicles(vs => vs.filter((_, j) => j !== i))}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <Trash2 size={11} />
              </button>
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <div>📍 {v.current_location.lat.toFixed(4)}, {v.current_location.lng.toFixed(4)}</div>
              <div>👥 Capacity: {v.capacity} | ⚡ {v.speed_kmh} km/h</div>
              <div>💰 ₹{v.fuel_cost_per_km}/km</div>
            </div>
          </div>
        ))}
      </Section>

      {/* Optimize for */}
      <div>
        <label style={{
          fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)',
          letterSpacing: '0.08em', display: 'block', marginBottom: '6px'
        }}>
          OPTIMIZE FOR
        </label>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
          {['time', 'distance', 'cost', 'balanced'].map(opt => (
            <button
              key={opt}
              onClick={() => setOptimizeFor(opt)}
              style={{
                padding: '7px',
                background: optimizeFor === opt ? 'rgba(0,212,255,0.1)' : 'var(--bg-card)',
                border: `1px solid ${optimizeFor === opt ? 'var(--accent-cyan)' : 'var(--border-subtle)'}`,
                borderRadius: 'var(--radius-sm)',
                color: optimizeFor === opt ? 'var(--accent-cyan)' : 'var(--text-secondary)',
                fontSize: '12px', fontWeight: optimizeFor === opt ? 600 : 400,
                textTransform: 'capitalize', cursor: 'pointer',
              }}
            >{opt}</button>
          ))}
        </div>
      </div>

      {error && (
        <div style={{
          padding: '8px 12px',
          background: 'rgba(255,64,96,0.1)', border: '1px solid rgba(255,64,96,0.3)',
          borderRadius: 'var(--radius-sm)', fontSize: '12px', color: 'var(--accent-red)'
        }}>
          ⚠ {error}
        </div>
      )}

      <button
        onClick={handleOptimize}
        disabled={loading || !requests.length || !vehicles.length}
        style={{
          padding: '10px',
          background: loading ? 'var(--bg-card)' : 'linear-gradient(135deg, var(--accent-green), #00cc66)',
          border: 'none', borderRadius: 'var(--radius-sm)',
          color: loading ? 'var(--text-muted)' : '#000',
          fontSize: '13px', fontWeight: 700, fontFamily: 'var(--font-mono)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
          boxShadow: !loading ? '0 0 16px rgba(0,255,136,0.25)' : 'none',
          cursor: loading ? 'not-allowed' : 'pointer',
        }}
      >
        {loading ? (
          <>
            <div className="animate-spin" style={{
              width: '12px', height: '12px',
              border: '2px solid #666', borderTopColor: 'var(--accent-green)', borderRadius: '50%'
            }} />
            OPTIMIZING...
          </>
        ) : (
          <><Play size={12} /> OPTIMIZE ROUTES</>
        )}
      </button>

      {result && <VRPResults result={result} />}
    </div>
  )
}

// ── Section: FIX 1 — onAdd fires only on + button; onToggle fires only on header ──
function Section({ title, expanded, onToggle, onAdd, children }) {
  return (
    <div>
      <div
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          marginBottom: '6px', cursor: 'pointer'
        }}
        onClick={onToggle}
      >
        <span style={{
          fontSize: '11px', color: 'var(--text-muted)',
          fontFamily: 'var(--font-mono)', letterSpacing: '0.08em'
        }}>{title}</span>

        <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
          {/* stopPropagation prevents the header onClick (onToggle) from firing */}
          <button
            onClick={e => { e.stopPropagation(); onAdd(); }}
            style={iconBtnStyle}
          >
            <Plus size={12} />
          </button>
          {expanded
            ? <ChevronUp size={12} color="var(--text-muted)" />
            : <ChevronDown size={12} color="var(--text-muted)" />
          }
        </div>
      </div>

      {expanded && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {children}
        </div>
      )}
    </div>
  )
}

function VRPResults({ result }) {
  // efficiency_score comes back as 0–1 from backend, display as %
  const efficiencyPct = result.efficiency_score <= 1
    ? (result.efficiency_score * 100).toFixed(1)
    : result.efficiency_score.toFixed(1)

  return (
    <div style={{
      background: 'var(--bg-card)', border: '1px solid var(--border-subtle)',
      borderRadius: 'var(--radius-sm)', padding: '12px'
    }}>
      <div style={{
        fontSize: '11px', fontFamily: 'var(--font-mono)',
        color: 'var(--text-muted)', marginBottom: '8px'
      }}>
        OPTIMIZATION RESULTS
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '8px' }}>
        {[
          { label: 'Total Distance', value: `${(result.total_distance_m / 1000).toFixed(2)} km` },
          { label: 'Total Time',     value: `${Math.round(result.total_time_s / 60)} min` },
          { label: 'Total Cost',     value: `₹${result.total_cost?.toFixed(0) ?? 0}` },
          { label: 'Efficiency',     value: `${efficiencyPct}%` },
        ].map(({ label, value }) => (
          <div key={label}>
            <div style={{ fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{label}</div>
            <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--accent-cyan)', fontFamily: 'var(--font-mono)' }}>{value}</div>
          </div>
        ))}
      </div>

      {result.vehicle_routes?.map(vr => (
        <div key={vr.vehicle_id} style={{
          marginTop: '8px', padding: '8px',
          background: 'var(--bg-deep)', borderRadius: 'var(--radius-sm)',
          border: '1px solid var(--border-subtle)'
        }}>
          <div style={{
            fontSize: '12px', color: 'var(--accent-green)',
            fontFamily: 'var(--font-mono)', marginBottom: '4px'
          }}>
            🚗 {vr.vehicle_id} — {vr.stops.length} stops
            <span style={{ color: 'var(--text-muted)', fontWeight: 400, marginLeft: '8px' }}>
              {(vr.total_distance_m / 1000).toFixed(1)} km · {Math.round(vr.total_time_s / 60)} min · ₹{vr.total_cost?.toFixed(0)}
            </span>
          </div>
          {vr.stops.map((stop, i) => (
            <div key={i} style={{
              fontSize: '11px', color: 'var(--text-muted)',
              display: 'flex', gap: '6px', marginBottom: '2px'
            }}>
              <span>{stop.stop_type === 'pickup' ? '📍' : '🏁'}</span>
              <span style={{ color: stop.stop_type === 'pickup' ? 'var(--accent-cyan)' : 'var(--accent-amber)' }}>
                {stop.stop_type.toUpperCase()}
              </span>
              <span>{stop.request_id}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

const iconBtnStyle = {
  width: '20px', height: '20px',
  background: 'var(--bg-card)',
  border: '1px solid var(--border-subtle)',
  borderRadius: '4px',
  color: 'var(--accent-cyan)',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  cursor: 'pointer',
}
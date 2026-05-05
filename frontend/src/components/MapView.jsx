import { useEffect, useRef } from 'react'

const ALGO_COLORS = {
  'Dijkstra':     '#3b82f6',
  'A*':           '#10b981',
  'ML-Enhanced':  '#f59e0b',
  'Quantum-QAOA': '#8b5cf6',
}

// Distinct colors per vehicle so routes don't overlap visually
const VEHICLE_COLORS = [
  '#00ff88', '#00d4ff', '#ff6b35', '#ff4fa3',
  '#a78bfa', '#fbbf24', '#34d399', '#f87171',
]

const TILE_URL  = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
const TILE_ATTR = '© OpenStreetMap © CARTO'

export default function MapView({
  origin, destination, routeResults, vrpResult, trafficData, onMapClick, mapClickMode
}) {
  const mapRef         = useRef(null)
  const mapInstanceRef = useRef(null)
  const layersRef      = useRef([])   // route polylines + traffic
  const markersRef     = useRef([])   // A/B pins
  const vrpLayersRef   = useRef([])   // VRP polylines + stop markers

  // ── Init map once ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (mapInstanceRef.current) return

    import('leaflet').then(L => {
      const map = L.default.map(mapRef.current, {
        center: [17.3850, 78.4867],
        zoom: 13,
        zoomControl: false,
      })

      L.default.control.zoom({ position: 'bottomright' }).addTo(map)
      L.default.tileLayer(TILE_URL, {
        attribution: TILE_ATTR, subdomains: 'abcd', maxZoom: 19,
      }).addTo(map)

      map.on('click', e => { if (mapClickMode) onMapClick(e.latlng) })
      mapInstanceRef.current = { map, L: L.default }
    })

    return () => {
      if (mapInstanceRef.current?.map) {
        mapInstanceRef.current.map.remove()
        mapInstanceRef.current = null
      }
    }
  }, [])

  // Update click handler when mode changes
  useEffect(() => {
    const inst = mapInstanceRef.current
    if (!inst) return
    inst.map.off('click')
    inst.map.on('click', e => { if (mapClickMode) onMapClick(e.latlng) })
  }, [mapClickMode, onMapClick])

  // ── Render route planner polylines ─────────────────────────────────────────
  useEffect(() => {
    const inst = mapInstanceRef.current
    if (!inst) return
    const { map, L } = inst

    layersRef.current.forEach(l => map.removeLayer(l))
    layersRef.current = []

    if (!routeResults?.results?.length) return

    const bounds = []
    routeResults.results.forEach((result, idx) => {
      if (!result.coordinates?.length) return

      const color  = ALGO_COLORS[result.algorithm] || '#ffffff'
      const offset = idx * 0.00004
      const coords = result.coordinates.map(([lat, lng]) => [lat + offset, lng + offset])

      const poly = L.polyline(coords, {
        color,
        weight:    idx === 0 ? 5 : 3,
        opacity:   idx === 0 ? 0.9 : 0.6,
        dashArray: result.algorithm === 'Quantum-QAOA' ? '8,4' : null,
      })

      poly.bindTooltip(`
        <div style="font-family:monospace;font-size:12px;color:${color};font-weight:bold">${result.algorithm}</div>
        <div style="font-size:11px;color:#aaa">${(result.total_distance_m/1000).toFixed(2)} km · ${Math.round(result.total_time_s/60)} min</div>
      `, { sticky: true })

      poly.addTo(map)
      layersRef.current.push(poly)
      bounds.push(...coords)
    })

    if (bounds.length) map.fitBounds(bounds, { padding: [40, 40] })
  }, [routeResults])

  // ── Render A / B markers ───────────────────────────────────────────────────
  useEffect(() => {
    const inst = mapInstanceRef.current
    if (!inst) return
    const { map, L } = inst

    markersRef.current.forEach(m => map.removeLayer(m))
    markersRef.current = []

    const pin = (color, label) => L.divIcon({
      className: '',
      html: `<div style="
        width:32px;height:32px;background:${color};
        border:3px solid rgba(0,0,0,0.5);border-radius:50% 50% 50% 0;
        transform:rotate(-45deg);box-shadow:0 0 12px ${color}80;
        display:flex;align-items:center;justify-content:center;">
        <div style="transform:rotate(45deg);font-size:11px;font-weight:bold;color:#fff">${label}</div>
      </div>`,
      iconSize: [32, 32], iconAnchor: [16, 32],
    })

    if (origin) {
      const m = L.marker([origin.lat, origin.lng], { icon: pin('#00ff88', 'A') })
        .bindPopup('<b>Origin</b>').addTo(map)
      markersRef.current.push(m)
    }
    if (destination) {
      const m = L.marker([destination.lat, destination.lng], { icon: pin('#ff4060', 'B') })
        .bindPopup('<b>Destination</b>').addTo(map)
      markersRef.current.push(m)
    }
  }, [origin, destination])

  // ── FIX 2: Render VRP vehicle routes on map ────────────────────────────────
  useEffect(() => {
    const inst = mapInstanceRef.current
    if (!inst) return
    const { map, L } = inst

    // Clear previous VRP layers
    vrpLayersRef.current.forEach(l => map.removeLayer(l))
    vrpLayersRef.current = []

    if (!vrpResult?.vehicle_routes?.length) return

    const allBounds = []

    vrpResult.vehicle_routes.forEach((vr, vIdx) => {
      const color = VEHICLE_COLORS[vIdx % VEHICLE_COLORS.length]

      // Draw route polyline
      if (vr.coordinates?.length > 1) {
        const poly = L.polyline(vr.coordinates, {
          color,
          weight: 4,
          opacity: 0.85,
          dashArray: '6,3',
        })
        poly.bindTooltip(`
          <div style="font-family:monospace;font-size:12px;color:${color};font-weight:bold">🚗 ${vr.vehicle_id}</div>
          <div style="font-size:11px;color:#aaa">${(vr.total_distance_m/1000).toFixed(2)} km · ${Math.round(vr.total_time_s/60)} min · ₹${vr.total_cost?.toFixed(0)}</div>
        `, { sticky: true })
        poly.addTo(map)
        vrpLayersRef.current.push(poly)
        allBounds.push(...vr.coordinates)
      }

      // Draw stop markers
      vr.stops?.forEach((stop, sIdx) => {
        const isPickup = stop.stop_type === 'pickup'
        const loc = stop.location
        if (!loc?.lat || !loc?.lng) return

        const stopIcon = L.divIcon({
          className: '',
          html: `<div style="
            width:22px;height:22px;
            background:${isPickup ? color : '#1a1a2e'};
            border:2px solid ${color};
            border-radius:50%;
            display:flex;align-items:center;justify-content:center;
            font-size:10px;font-weight:bold;color:${isPickup ? '#000' : color};
            box-shadow:0 0 8px ${color}60;
          ">${sIdx + 1}</div>`,
          iconSize: [22, 22], iconAnchor: [11, 11],
        })

        const marker = L.marker([loc.lat, loc.lng], { icon: stopIcon })
          .bindPopup(`
            <b style="color:${color}">${vr.vehicle_id}</b><br/>
            ${isPickup ? '📍 Pickup' : '🏁 Dropoff'}: ${stop.request_id}<br/>
            Stop #${sIdx + 1}
          `)
        marker.addTo(map)
        vrpLayersRef.current.push(marker)
        allBounds.push([loc.lat, loc.lng])
      })
    })

    if (allBounds.length) map.fitBounds(allBounds, { padding: [40, 40] })
  }, [vrpResult])

  // ── Traffic overlay ────────────────────────────────────────────────────────
  useEffect(() => {
    const inst = mapInstanceRef.current
    if (!inst || !trafficData?.edges?.length) return
    const { map, L } = inst

    trafficData.edges.slice(0, 30).forEach(edge => {
      const color = edge.severity === 'high' ? '#ff4060'
                  : edge.severity === 'medium' ? '#ffb300' : '#00ff88'
      const line = L.polyline([edge.from, edge.to], { color, weight: 4, opacity: 0.5 }).addTo(map)
      layersRef.current.push(line)
    })
  }, [trafficData])

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <div ref={mapRef} style={{ width: '100%', height: '100%' }} />

      {mapClickMode && (
        <div style={{
          position: 'absolute', top: '12px', left: '50%',
          transform: 'translateX(-50%)',
          background: 'rgba(0,212,255,0.15)', backdropFilter: 'blur(8px)',
          border: '1px solid var(--border-active)', borderRadius: '20px',
          padding: '6px 16px', fontSize: '12px',
          color: 'var(--accent-cyan)', fontFamily: 'var(--font-mono)',
          zIndex: 1000, pointerEvents: 'none',
        }}>
          📍 Click to set {mapClickMode.toUpperCase()}
        </div>
      )}

      {/* Route planner legend */}
      {routeResults?.results?.length > 0 && (
        <div style={{
          position: 'absolute', bottom: '40px', left: '12px',
          background: 'rgba(8,13,26,0.9)', backdropFilter: 'blur(8px)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-sm)', padding: '10px 12px', zIndex: 1000,
        }}>
          <div style={{ fontSize: '10px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '6px', letterSpacing: '0.1em' }}>
            ALGORITHMS
          </div>
          {routeResults.results.map(r => (
            <div key={r.algorithm} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <div style={{ width: '20px', height: '3px', background: ALGO_COLORS[r.algorithm], borderRadius: '2px' }} />
              <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{r.algorithm}</span>
              <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginLeft: 'auto', paddingLeft: '12px' }}>
                {Math.round(r.total_time_s / 60)}m
              </span>
            </div>
          ))}
        </div>
      )}

      {/* VRP legend */}
      {vrpResult?.vehicle_routes?.length > 0 && (
        <div style={{
          position: 'absolute', bottom: '40px', right: '12px',
          background: 'rgba(8,13,26,0.9)', backdropFilter: 'blur(8px)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-sm)', padding: '10px 12px', zIndex: 1000,
        }}>
          <div style={{ fontSize: '10px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '6px', letterSpacing: '0.1em' }}>
            VEHICLES
          </div>
          {vrpResult.vehicle_routes.map((vr, i) => (
            <div key={vr.vehicle_id} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <div style={{ width: '20px', height: '3px', background: VEHICLE_COLORS[i % VEHICLE_COLORS.length], borderRadius: '2px', borderTop: '1px dashed rgba(255,255,255,0.3)' }} />
              <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{vr.vehicle_id}</span>
              <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginLeft: 'auto', paddingLeft: '12px' }}>
                {vr.stops.length} stops
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
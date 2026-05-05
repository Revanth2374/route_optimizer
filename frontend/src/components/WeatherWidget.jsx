export default function WeatherWidget({ weather }) {
  if (!weather) return null

  const icon = {
    Clear: '☀️', Clouds: '☁️', Rain: '🌧️',
    Thunderstorm: '⛈️', Snow: '❄️', Mist: '🌫️',
    Drizzle: '🌦️',
  }[weather.weather_main] || '🌤️'

  const impactFactor = 1.0 + (weather.rain_1h || 0) * 0.03 + (weather.wind_speed || 0) * 0.005
  const impactPct = ((impactFactor - 1) * 100).toFixed(0)

  return (
    <div style={{
      position: 'absolute',
      top: '12px',
      right: '12px',
      background: 'rgba(8,13,26,0.88)',
      backdropFilter: 'blur(10px)',
      border: '1px solid var(--border-subtle)',
      borderRadius: 'var(--radius-md)',
      padding: '10px 14px',
      zIndex: 1000,
      minWidth: '160px',
    }}>
      <div style={{ fontSize: '10px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '6px', letterSpacing: '0.1em' }}>
        WEATHER CONDITIONS
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <span style={{ fontSize: '24px' }}>{icon}</span>
        <div>
          <div style={{ fontSize: '18px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
            {Math.round(weather.temp)}°C
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'capitalize' }}>
            {weather.weather_desc || weather.weather_main}
          </div>
        </div>
      </div>

      <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
        <WeatherStat label="Wind" value={`${(weather.wind_speed * 3.6).toFixed(0)} km/h`} />
        <WeatherStat label="Visibility" value={`${(weather.visibility / 1000).toFixed(1)} km`} />
        {weather.rain_1h > 0 && <WeatherStat label="Rain" value={`${weather.rain_1h} mm/h`} color="var(--accent-cyan)" />}
      </div>

      {impactPct > 0 && (
        <div style={{
          marginTop: '8px',
          padding: '4px 8px',
          background: 'rgba(255,179,0,0.1)',
          border: '1px solid rgba(255,179,0,0.25)',
          borderRadius: '4px',
          fontSize: '11px',
          fontFamily: 'var(--font-mono)',
          color: 'var(--accent-amber)',
        }}>
          +{impactPct}% travel time
        </div>
      )}

      {weather.source === 'simulated' && (
        <div style={{ fontSize: '9px', color: 'var(--text-muted)', marginTop: '4px', fontFamily: 'var(--font-mono)' }}>
          ∗ simulated
        </div>
      )}
    </div>
  )
}

function WeatherStat({ label, value, color = 'var(--text-secondary)' }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px' }}>
      <span style={{ color: 'var(--text-muted)' }}>{label}</span>
      <span style={{ color, fontFamily: 'var(--font-mono)' }}>{value}</span>
    </div>
  )
}
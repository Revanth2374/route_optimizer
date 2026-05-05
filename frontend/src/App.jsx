import { useState, useCallback } from 'react'
import MapView from './components/MapView'
import Sidebar from './components/Sidebar'
import TopBar from './components/TopBar'
import AlgorithmPanel from './components/AlgorithmPanel'
import VRPPanel from './components/VRPPanel'
import ResultsPanel from './components/ResultsPanel'
import WeatherWidget from './components/WeatherWidget'
import { useRouting } from './hooks/useRouting'

export default function App() {
  const [activeTab, setActiveTab] = useState('route')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [resultsOpen, setResultsOpen] = useState(false)
  const [selectedAlgorithm, setSelectedAlgorithm] = useState('all')
  const [mapClickMode, setMapClickMode] = useState(null)
  const [vrpResult, setVrpResult] = useState(null)   // ← NEW

  const {
    origin, setOrigin,
    destination, setDestination,
    routeResults, isLoading, error,
    computeRoute, clearResults,
    weather, trafficData
  } = useRouting()

  const handleMapClick = useCallback((latlng) => {
    if (mapClickMode === 'origin') {
      setOrigin({ lat: latlng.lat, lng: latlng.lng })
      setMapClickMode('destination')
    } else if (mapClickMode === 'destination') {
      setDestination({ lat: latlng.lat, lng: latlng.lng })
      setMapClickMode(null)
    }
  }, [mapClickMode, setOrigin, setDestination])

  const handleCompute = async () => {
    if (!origin || !destination) return
    const result = await computeRoute({ origin, destination, algorithm: selectedAlgorithm })
    if (result) setResultsOpen(true)
  }

  return (
    <div style={{
      display: 'flex', flexDirection: 'column',
      height: '100vh', background: 'var(--bg-void)', overflow: 'hidden'
    }}>
      <TopBar
        activeTab={activeTab}
        onTabChange={tab => { setActiveTab(tab); if (tab !== 'vrp') setVrpResult(null) }}
        isLoading={isLoading}
        weather={weather}
      />

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden', position: 'relative' }}>
        <Sidebar open={sidebarOpen} onToggle={() => setSidebarOpen(o => !o)} activeTab={activeTab}>
          {activeTab === 'route' && (
            <AlgorithmPanel
              origin={origin}
              destination={destination}
              onOriginChange={setOrigin}
              onDestinationChange={setDestination}
              selectedAlgorithm={selectedAlgorithm}
              onAlgorithmChange={setSelectedAlgorithm}
              mapClickMode={mapClickMode}
              onSetMapClickMode={setMapClickMode}
              onCompute={handleCompute}
              onClear={() => { clearResults(); setResultsOpen(false) }}
              isLoading={isLoading}
              error={error}
            />
          )}
          {activeTab === 'vrp' && (
            <VRPPanel
              weather={weather}
              onVRPResult={setVrpResult}   // ← FIX: wire result up to App state
            />
          )}
        </Sidebar>

        <div style={{ flex: 1, position: 'relative' }}>
          <MapView
            origin={origin}
            destination={destination}
            routeResults={routeResults}
            vrpResult={vrpResult}          // ← FIX: pass VRP data down to map
            trafficData={trafficData}
            onMapClick={handleMapClick}
            mapClickMode={mapClickMode}
          />
          {weather && <WeatherWidget weather={weather} />}
        </div>

        {resultsOpen && routeResults && (
          <ResultsPanel results={routeResults} onClose={() => setResultsOpen(false)} />
        )}
      </div>
    </div>
  )
}
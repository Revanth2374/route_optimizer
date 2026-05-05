import { useState, useEffect, useCallback } from 'react'
import { routeAPI, conditionsAPI } from '../utils/api'

export function useRouting() {
  const [origin, setOrigin] = useState(null)
  const [destination, setDestination] = useState(null)
  const [routeResults, setRouteResults] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)
  const [weather, setWeather] = useState(null)
  const [trafficData, setTrafficData] = useState(null)

  // Default center (Hyderabad)
  const DEFAULT_LAT = 17.3850
  const DEFAULT_LNG = 78.4867

  // Fetch weather on load
  useEffect(() => {
    const lat = origin?.lat || DEFAULT_LAT
    const lng = origin?.lng || DEFAULT_LNG
    conditionsAPI.getWeather(lat, lng)
      .then(setWeather)
      .catch(console.warn)
  }, [origin])

  // Fetch traffic periodically
  useEffect(() => {
    const fetchTraffic = () => {
      conditionsAPI.getTraffic()
        .then(setTrafficData)
        .catch(console.warn)
    }
    fetchTraffic()
    const interval = setInterval(fetchTraffic, 30000) // every 30s
    return () => clearInterval(interval)
  }, [])

  const computeRoute = useCallback(async (params) => {
    if (!params.origin || !params.destination) {
      setError('Please set both origin and destination')
      return null
    }

    setIsLoading(true)
    setError(null)

    try {
      const result = await routeAPI.computeRoute({
        origin: params.origin,
        destination: params.destination,
        algorithm: params.algorithm || 'all',
        weight: 'travel_time',
      })
      setRouteResults(result)
      return result
    } catch (err) {
      setError(err.message)
      return null
    } finally {
      setIsLoading(false)
    }
  }, [])

  const clearResults = useCallback(() => {
    setRouteResults(null)
    setError(null)
    setOrigin(null)
    setDestination(null)
  }, [])

  return {
    origin, setOrigin,
    destination, setDestination,
    routeResults, isLoading, error,
    computeRoute, clearResults,
    weather, trafficData
  }
}
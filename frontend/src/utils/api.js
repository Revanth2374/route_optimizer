import axios from 'axios'

const BASE_URL = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) || 'http://localhost:8000/api/v1'

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 60000,
  headers: { 'Content-Type': 'application/json' }
})

api.interceptors.request.use(config => {
  console.debug(`[API] ${config.method?.toUpperCase()} ${config.url}`)
  return config
})

api.interceptors.response.use(
  res => res.data,
  err => {
    const msg = err.response?.data?.detail || err.message || 'Request failed'
    console.error('[API Error]', msg)
    return Promise.reject(new Error(msg))
  }
)

export const routeAPI = {
  computeRoute: (payload) => api.post('/route/compute', payload),
  solveTSP:     (payload) => api.post('/route/tsp', payload),
  getGraphInfo: ()        => api.get('/graph/info'),
  nearestNode:  (lat, lng) => api.post('/graph/nearest-node', { lat, lng }),
  getNodes:     (limit = 200) => api.get(`/graph/nodes?limit=${limit}`),
}

export const vrpAPI = {
  optimize:        (payload) => api.post('/vrp/optimize', payload),
  simulateTraffic: (updates) => api.post('/vrp/simulate-traffic', updates),
}

export const conditionsAPI = {
  getWeather: (lat, lng) => api.get(`/conditions/weather?lat=${lat}&lng=${lng}`),
  getTraffic: ()          => api.get('/conditions/traffic'),
}

export const mlAPI = {
  getModelInfo:      ()        => api.get('/ml/model-info'),
  predictTravelTime: (payload) => api.post('/ml/predict-travel-time', payload),
}

export const systemAPI = {
  health: () => axios.get('http://localhost:8000/health').then(r => r.data),
}

export default api
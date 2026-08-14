import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
})

// Request interceptor — attach access token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor — handle 401 and refresh token
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true
      try {
        const refresh = localStorage.getItem('refresh_token')
        const { data } = await axios.post(`${API_BASE_URL}/auth/token/refresh/`, { refresh })
        localStorage.setItem('access_token', data.access)
        originalRequest.headers.Authorization = `Bearer ${data.access}`
        return api(originalRequest)
      } catch {
        localStorage.removeItem('access_token')
        localStorage.removeItem('refresh_token')
        localStorage.removeItem('user')
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

// Auth
export const authAPI = {
  login: (data) => api.post('/auth/login/', data),
  register: (data) => api.post('/auth/register/', data),
  logout: (refresh) => api.post('/auth/logout/', { refresh }),
  me: () => api.get('/auth/me/'),
  updateMe: (data) => api.patch('/auth/me/', data),
  changePassword: (data) => api.post('/auth/change-password/', data),
}

// Users (admin)
export const usersAPI = {
  list: (params) => api.get('/auth/users/', { params }),
  get: (id) => api.get(`/auth/users/${id}/`),
  create: (data) => api.post('/auth/users/', data),
  update: (id, data) => api.patch(`/auth/users/${id}/`, data),
  delete: (id) => api.delete(`/auth/users/${id}/`),
  toggleActive: (id) => api.patch(`/auth/users/${id}/toggle_active/`),
  changeRole: (id, role) => api.patch(`/auth/users/${id}/change_role/`, { role }),
  activityLogs: (params) => api.get('/auth/activity-logs/', { params }),
}

// Audio
export const audioAPI = {
  list: (params) => api.get('/audio/', { params }),
  get: (id) => api.get(`/audio/${id}/`),
  upload: (formData, onProgress) => api.post('/audio/', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (e) => onProgress && onProgress(Math.round((e.loaded * 100) / e.total)),
  }),
  delete: (id) => api.delete(`/audio/${id}/`),
  myUploads: () => api.get('/audio/my_uploads/'),
}

// Annotations
export const annotationsAPI = {
  list: (params) => api.get('/annotations/', { params }),
  get: (id) => api.get(`/annotations/${id}/`),
  create: (data) => api.post('/annotations/', data),
  update: (id, data) => api.patch(`/annotations/${id}/`, data),
  delete: (id) => api.delete(`/annotations/${id}/`),
  submit: (id) => api.post(`/annotations/${id}/submit/`),
  startReview: (id) => api.post(`/annotations/${id}/start_review/`),
  history: (id) => api.get(`/annotations/${id}/history/`),
  myAnnotations: (params) => api.get('/annotations/my_annotations/', { params }),
  pendingReview: (params) => api.get('/annotations/pending_review/', { params }),
  suggestQuestions: (data) =>
    api.post('/annotations/suggest_questions/', data),
}


// Reviews
export const reviewsAPI = {
  list: (params) => api.get('/reviews/', { params }),
  get: (id) => api.get(`/reviews/${id}/`),
  create: (data) => api.post('/reviews/', data),
  update: (id, data) => api.patch(`/reviews/${id}/`, data),
  myReviews: (params) => api.get('/reviews/my_reviews/', { params }),
}

// Dashboard
export const dashboardAPI = {
  stats: () => api.get('/dashboard/stats/'),
  adminStats: () => api.get('/dashboard/admin-stats/'),
}

// Questionnaires
export const questionnaireAPI = {
  getAudios: (params) => api.get('/questionnaires/audios/', { params }),
  getAudioQuestionnaire: (audioId) => api.get(`/questionnaires/audio/${audioId}/`),
  submitResponse: (audioId, data) => api.post(`/questionnaires/audio/${audioId}/submit/`, data),
  getResponses: () => api.get('/questionnaires/responses/'),
}

export default api


import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/common/ProtectedRoute'
import AppLayout from './layouts/AppLayout'

// Pages
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import DashboardPage from './pages/DashboardPage'
import AudioUploadPage from './pages/AudioUploadPage'
import AudioListPage from './pages/AudioListPage'
import AnnotationCreatePage from './pages/AnnotationCreatePage'
import AnnotationListPage from './pages/AnnotationListPage'
import AnnotationDetailPage from './pages/AnnotationDetailPage'
import ReviewListPage from './pages/ReviewListPage'
import ReviewPage from './pages/ReviewPage'
import AdminPage from './pages/AdminPage'
import UserManagementPage from './pages/UserManagementPage'
import ProfilePage from './pages/ProfilePage'
import AudioQuestionnairePage from './pages/AudioQuestionnairePage'


export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#21252f',
              color: '#f1f5f9',
              border: '1px solid #353c4e',
              borderRadius: '10px',
            },
          }}
        />
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<DashboardPage />} />
               <Route path="/audio" element={<AudioListPage />} />
              <Route path="/audio/upload" element={<AudioUploadPage />} />
              <Route path="/audio-questionnaire" element={<AudioQuestionnairePage />} />
              <Route path="/annotations" element={<AnnotationListPage />} />
              <Route path="/annotations/new" element={<AnnotationCreatePage />} />
              <Route path="/annotations/:id" element={<AnnotationDetailPage />} />
              <Route path="/reviews" element={<ReviewListPage />} />
              <Route path="/reviews/:id" element={<ReviewPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <UserManagementPage />
                  </ProtectedRoute>
                }
              />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

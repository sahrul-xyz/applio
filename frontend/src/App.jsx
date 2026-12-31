import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { MotionConfig } from 'motion/react'
import { AuthProvider } from './contexts/AuthContext.jsx'
import ProtectedRoute from './routes/ProtectedRoute.jsx'
import AppLayout from './components/layout/AppLayout.jsx'
import Login from './pages/auth/Login.jsx'
import Register from './pages/auth/Register.jsx'
import Dashboard from './pages/dashboard/Dashboard.jsx'
import Applications from './pages/applications/Applications.jsx'
import ApplicationDetail from './pages/applications/ApplicationDetail.jsx'
import ApplicationForm from './pages/applications/ApplicationForm.jsx'
import Interviews from './pages/interviews/Interviews.jsx'
import InterviewDetail from './pages/interviews/InterviewDetail.jsx'
import Notes from './pages/notes/Notes.jsx'
import Analytics from './pages/analytics/Analytics.jsx'
import Profile from './pages/profile/Profile.jsx'
import AccountSettings from './pages/profile/AccountSettings.jsx'
import CalendarSettings from './pages/settings/CalendarSettings.jsx'
import { PrivacyPage, TermsPage, WelcomePage } from './pages/legal/InfoPages.jsx'

export default function App() {
  return (
    <MotionConfig reducedMotion="user" transition={{ type: 'spring', duration: 0.3, bounce: 0 }}>
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/welcome" element={<WelcomePage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route index element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/applications" element={<Applications />} />
                <Route path="/applications/new" element={<ApplicationForm />} />
                <Route path="/applications/:id" element={<ApplicationDetail />} />
                <Route path="/applications/:id/edit" element={<ApplicationForm />} />
                <Route path="/interviews" element={<Interviews />} />
                <Route path="/interviews/:id" element={<InterviewDetail />} />
                <Route path="/notes" element={<Notes />} />
                <Route path="/analytics" element={<Analytics />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/settings/account" element={<AccountSettings />} />
                <Route path="/settings/calendar" element={<CalendarSettings />} />
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </MotionConfig>
  )
}

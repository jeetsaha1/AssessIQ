import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { AppStateProvider } from './context/AppStateContext';
import { ThemeProvider } from './context/ThemeContext';
import { IS_ADMIN_PORTAL } from './config/portal';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/auth/LoginPage';
import { AdminLoginPage } from './pages/auth/AdminLoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';
import { DashboardPage } from './pages/studio/DashboardPage';
import { ExaminationsPage } from './pages/studio/ExaminationsPage';
import { CreateExaminationPage } from './pages/studio/CreateExaminationPage';
import { AnswerScriptsPage } from './pages/studio/AnswerScriptsPage';
import { EvaluationCentrePage } from './pages/studio/EvaluationCentrePage';
import { VisualEvaluationPage } from './pages/studio/VisualEvaluationPage';
import { ReviewPendingPage } from './pages/studio/ReviewPendingPage';
import { ResultsPage } from './pages/studio/ResultsPage';
import { StudentResultPage } from './pages/studio/StudentResultPage';
import { AnalyticsPage } from './pages/studio/AnalyticsPage';
import { HistoryPage } from './pages/studio/HistoryPage';
import { SecurityPage } from './pages/studio/SecurityPage';
import { AdminConsolePage } from './pages/studio/AdminConsolePage';
import { RequireAdmin } from './components/RequireAdmin';
import { RequireAuth } from './components/RequireAuth';
import { SettingsPage } from './pages/studio/SettingsPage';
import { SupportPage } from './pages/studio/SupportPage';
import { NotificationsPage } from './pages/NotificationsPage';

const ScrollToTop: React.FC = () => {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    document.title = IS_ADMIN_PORTAL
      ? 'AssessIQ • Administrator Portal'
      : 'AssessIQ • Teacher Evaluation Studio';
  }, []);
  useEffect(() => {
    if (hash) {
      const el = document.querySelector(hash);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
};

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AppStateProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            {/* Public Landing & Auth */}
            <Route
              path="/"
              element={IS_ADMIN_PORTAL ? <Navigate to="/admin" replace /> : <LandingPage />}
            />
            <Route
              path="/login"
              element={IS_ADMIN_PORTAL ? <Navigate to="/admin/login" replace /> : <LoginPage />}
            />
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

            {/* Protected Teacher & Admin Workspace */}
            <Route path="/dashboard" element={<RequireAuth><DashboardPage /></RequireAuth>} />
            <Route path="/examinations" element={<RequireAuth><ExaminationsPage /></RequireAuth>} />
            <Route path="/examinations/create" element={<RequireAuth><CreateExaminationPage /></RequireAuth>} />
            <Route path="/answer-scripts" element={<RequireAuth><AnswerScriptsPage /></RequireAuth>} />
            <Route path="/evaluation-centre" element={<RequireAuth><EvaluationCentrePage /></RequireAuth>} />
            <Route path="/evaluation/:examId/:studentId" element={<RequireAuth><VisualEvaluationPage /></RequireAuth>} />
            <Route
              path="/review"
              element={
                <RequireAuth>
                  <Navigate to="/evaluation/exam-cs-2026/stu-arjun" replace />
                </RequireAuth>
              }
            />
            <Route path="/review-pending" element={<RequireAuth><ReviewPendingPage /></RequireAuth>} />
            <Route path="/results" element={<RequireAuth><ResultsPage /></RequireAuth>} />
            <Route path="/results/:studentId" element={<RequireAuth><StudentResultPage /></RequireAuth>} />
            <Route path="/analytics" element={<RequireAuth><AnalyticsPage /></RequireAuth>} />
            <Route path="/history" element={<RequireAuth><HistoryPage /></RequireAuth>} />
            <Route
              path="/admin"
              element={
                <RequireAuth>
                  <RequireAdmin>
                    <AdminConsolePage />
                  </RequireAdmin>
                </RequireAuth>
              }
            />
            <Route path="/security" element={<RequireAuth><SecurityPage /></RequireAuth>} />
            <Route path="/settings" element={<RequireAuth><SettingsPage /></RequireAuth>} />
            <Route path="/support" element={<RequireAuth><SupportPage /></RequireAuth>} />
            <Route path="/notifications" element={<RequireAuth><NotificationsPage /></RequireAuth>} />

            {/* Fallback */}
            <Route
              path="*"
              element={IS_ADMIN_PORTAL ? <Navigate to="/admin" replace /> : <LandingPage />}
            />
          </Routes>
        </BrowserRouter>
      </AppStateProvider>
    </ThemeProvider>
  );
};

export default App;

import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { AppStateProvider } from './context/AppStateContext';
import { ThemeProvider } from './context/ThemeContext';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/auth/LoginPage';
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
import { SettingsPage } from './pages/studio/SettingsPage';
import { SupportPage } from './pages/studio/SupportPage';
import { NotificationsPage } from './pages/NotificationsPage';

const ScrollToTop: React.FC = () => {
  const { pathname, hash } = useLocation();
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
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

            {/* Teacher Workspace */}
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/examinations" element={<ExaminationsPage />} />
            <Route path="/examinations/create" element={<CreateExaminationPage />} />
            <Route path="/answer-scripts" element={<AnswerScriptsPage />} />
            <Route path="/evaluation-centre" element={<EvaluationCentrePage />} />
            <Route path="/evaluation/:examId/:studentId" element={<VisualEvaluationPage />} />
            <Route path="/review" element={<Navigate to="/evaluation/exam-cs-2026/stu-arjun" replace />} />
            <Route path="/review-pending" element={<ReviewPendingPage />} />
            <Route path="/results" element={<ResultsPage />} />
            <Route path="/results/:studentId" element={<StudentResultPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route
              path="/admin"
              element={
                <RequireAdmin>
                  <AdminConsolePage />
                </RequireAdmin>
              }
            />
            <Route path="/security" element={<SecurityPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/support" element={<SupportPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />

            {/* Fallback */}
            <Route path="*" element={<LandingPage />} />
          </Routes>
        </BrowserRouter>
      </AppStateProvider>
    </ThemeProvider>
  );
};

export default App;

import { Route, Routes } from "react-router";
import { RequireAuth } from "./features/auth/RequireAuth.jsx";
import { AppShell } from "./layouts/AppShell.jsx";
import { CandidatePage } from "./pages/CandidatePage.jsx";
import { CandidatesPage } from "./pages/CandidatesPage.jsx";
import { DashboardPage } from "./pages/DashboardPage.jsx";
import { EvaluationPage } from "./pages/EvaluationPage.jsx";
import { GradingPage } from "./pages/GradingPage.jsx";
import { ImportPage } from "./pages/ImportPage.jsx";
import { LoginPage } from "./pages/LoginPage.jsx";
import { MatchesPage } from "./pages/MatchesPage.jsx";
import { MessagePage } from "./pages/MessagePage.jsx";
import { NotFoundPage } from "./pages/NotFoundPage.jsx";
import { OptOutPage } from "./pages/OptOutPage.jsx";
import { OutreachPage } from "./pages/OutreachPage.jsx";
import { ResumesPage } from "./pages/ResumesPage.jsx";
import { ReviewPage } from "./pages/ReviewPage.jsx";
import { NewRolePage, RolePage } from "./pages/RolePage.jsx";
import { RolesPage } from "./pages/RolesPage.jsx";

export function App() {
  return (
    <Routes>
      <Route path="login" element={<LoginPage />} />
      <Route path="opt-out/:token" element={<OptOutPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route index element={<DashboardPage />} />
          <Route path="candidates" element={<CandidatesPage />} />
          <Route path="candidates/import" element={<ImportPage />} />
          <Route path="candidates/import/resumes" element={<ResumesPage />} />
          <Route path="candidates/:id" element={<CandidatePage />} />
          <Route path="candidates/:id/review" element={<ReviewPage />} />
          <Route path="roles" element={<RolesPage />} />
          <Route path="roles/new" element={<NewRolePage />} />
          <Route path="roles/:id" element={<RolePage />} />
          <Route path="roles/:id/matches" element={<MatchesPage />} />
          <Route path="outreach" element={<OutreachPage />} />
          <Route path="outreach/:id" element={<MessagePage />} />
          <Route path="evaluation" element={<EvaluationPage />} />
          <Route path="evaluation/grade/:roleKey" element={<GradingPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}

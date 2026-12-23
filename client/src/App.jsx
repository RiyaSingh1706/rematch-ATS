import { Navigate, Route, Routes } from "react-router";
import { AppShell } from "./layouts/AppShell.jsx";
import { CandidatesPage } from "./pages/CandidatesPage.jsx";
import { NotFoundPage } from "./pages/NotFoundPage.jsx";

export function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Navigate to="/candidates" replace />} />
        <Route path="candidates" element={<CandidatesPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

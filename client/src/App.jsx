import { Navigate, Route, Routes } from "react-router";
import { AppShell } from "./layouts/AppShell.jsx";
import { CandidatePage } from "./pages/CandidatePage.jsx";
import { CandidatesPage } from "./pages/CandidatesPage.jsx";
import { ImportPage } from "./pages/ImportPage.jsx";
import { NotFoundPage } from "./pages/NotFoundPage.jsx";

export function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Navigate to="/candidates" replace />} />
        <Route path="candidates" element={<CandidatesPage />} />
        <Route path="candidates/import" element={<ImportPage />} />
        <Route path="candidates/:id" element={<CandidatePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

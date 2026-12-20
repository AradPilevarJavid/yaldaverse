import { Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { ActivityPage } from "./pages/ActivityPage";
import { HomePage } from "./pages/HomePage";
import { PartyPage } from "./pages/PartyPage";
import { PoetryPage } from "./pages/PoetryPage";

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="party" element={<PartyPage />} />
        <Route path="poetry" element={<PoetryPage />} />
        <Route path="persona" element={<ActivityPage page="persona" />} />
        <Route path="fal" element={<ActivityPage page="fal" />} />
        <Route path="about" element={<ActivityPage page="about" />} />
        <Route path="privacy" element={<ActivityPage page="privacy" />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

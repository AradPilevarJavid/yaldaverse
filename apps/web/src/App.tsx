import { Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { ActivityPage } from "./pages/ActivityPage";
import { HomePage } from "./pages/HomePage";

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="party" element={<ActivityPage page="party" />} />
        <Route path="poetry" element={<ActivityPage page="poetry" />} />
        <Route path="persona" element={<ActivityPage page="persona" />} />
        <Route path="fal" element={<ActivityPage page="fal" />} />
        <Route path="about" element={<ActivityPage page="about" />} />
        <Route path="privacy" element={<ActivityPage page="privacy" />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

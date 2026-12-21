import { Suspense, lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { HomePage } from "./pages/HomePage";
import { useLocale } from "./locale";

const PartyPage = lazy(() => import("./pages/PartyPage").then((module) => ({ default: module.PartyPage })));
const PoetryPage = lazy(() => import("./pages/PoetryPage").then((module) => ({ default: module.PoetryPage })));
const PersonaPage = lazy(() => import("./pages/PersonaPage").then((module) => ({ default: module.PersonaPage })));
const FalPage = lazy(() => import("./pages/FalPage").then((module) => ({ default: module.FalPage })));
const OnlinePage = lazy(() => import("./pages/OnlinePage").then((module) => ({ default: module.OnlinePage })));
const CulturePage = lazy(() => import("./pages/CulturePage").then((module) => ({ default: module.CulturePage })));
const AboutPage = lazy(() => import("./pages/AboutPage").then((module) => ({ default: module.AboutPage })));
const PrivacyPage = lazy(() => import("./pages/PrivacyPage").then((module) => ({ default: module.PrivacyPage })));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage").then((module) => ({ default: module.NotFoundPage })));
const ResearchPage = lazy(() => import("./pages/ResearchPage").then((module) => ({ default: module.ResearchPage })));

function Loading() {
  const { t } = useLocale();
  return (
    <div className="loading-state" role="status" aria-live="polite">
      <span className="loading-state__seed" aria-hidden="true" />
      <p>{t.common.loading}</p>
    </div>
  );
}

export function App() {
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="party" element={<PartyPage />} />
          <Route path="poetry" element={<PoetryPage />} />
          <Route path="persona" element={<PersonaPage />} />
          <Route path="fal" element={<FalPage />} />
          <Route path="online" element={<OnlinePage />} />
          <Route path="culture" element={<CulturePage />} />
          <Route path="about" element={<AboutPage />} />
          <Route path="privacy" element={<PrivacyPage />} />
          <Route path="research" element={<ResearchPage />} />
          <Route path="persona-result" element={<Navigate to="/persona" replace />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}

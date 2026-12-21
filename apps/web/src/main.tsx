import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, HashRouter } from "react-router-dom";
import "@fontsource/vazirmatn/400.css";
import "@fontsource/vazirmatn/500.css";
import "@fontsource/vazirmatn/700.css";
import { App } from "./App";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { LocaleProvider } from "./locale";
import "./styles/tokens.css";
import "./styles/app.css";
import "./styles/game.css";
import "./styles/pages.css";

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Root element was not found.");
}

const Router = import.meta.env.BASE_URL === "/" ? BrowserRouter : HashRouter;

createRoot(rootElement).render(
  <StrictMode>
    <ErrorBoundary>
      <LocaleProvider>
        <Router>
          <App />
        </Router>
      </LocaleProvider>
    </ErrorBoundary>
  </StrictMode>,
);

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL })
      .catch((error: unknown) => console.error("Yaldaverse service worker registration failed", error));
  });
}

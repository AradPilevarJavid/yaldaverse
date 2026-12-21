import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const configuredBase =
    env.VITE_BASE_PATH || (env.GITHUB_PAGES === "true" ? "/yaldaverse/" : "/");
  const base = configuredBase.endsWith("/") ? configuredBase : `${configuredBase}/`;
  const publicAppUrl = env.VITE_PUBLIC_APP_URL?.replace(/\/+$/, "");

  return {
    base,
    plugins: [
      react(),
      {
        name: "production-html-transform",
        transformIndexHtml(html) {
          if (mode !== "production") {
            html = html
              .replace(
                /\s*<!-- yaldaverse-analytics-start -->[\s\S]*?<!-- yaldaverse-analytics-end -->/,
                "",
              )
              .replace(
                /\s*<!-- yaldaverse-gtm-noscript-start -->[\s\S]*?<!-- yaldaverse-gtm-noscript-end -->/,
                "",
              );
          }
          if (!publicAppUrl) {
            return html
              .replace(/\s*<link rel="canonical"[^>]*\/>/, "")
              .replace(/\s*<meta property="og:url"[^>]*\/>/, "")
              .replace(/\s*<meta property="og:image"[^>]*\/>/, "")
              .replace(/\s*<meta name="twitter:image"[^>]*\/>/, "");
          }
          return html
            .replaceAll("__PUBLIC_APP_URL__", publicAppUrl)
            .replaceAll("__PUBLIC_OG_IMAGE__", `${publicAppUrl}/og-image.jpg`);
        },
      },
    ],
    build: {
      manifest: "manifest.json",
    },
    preview: {
      port: 4173,
      strictPort: true,
    },
  };
});

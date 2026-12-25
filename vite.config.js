import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

// https://vite.dev/config/
export default defineConfig(({ command }) => {
	const isDevServer = command === "serve";

	return {
		server: {
			// Vite does not run the functions in functions/api/. To use them in dev,
			// also run "npx wrangler pages dev public" (it listens on port 8788).
			proxy: { "/api/": "http://localhost:8788" },
		},
		plugins: [
			react(),
			tailwindcss(),
			VitePWA({
				registerType: "prompt",
				devOptions: {
					enabled: true, // Enable PWA in development mode also
				},
				includeAssets: [
					"/logo.svg",
					"/favicon.ico",
					"/favicon-16x16.png",
					"/favicon-32x32.png",
					"/apple-touch-icon.png",
					"/android-chrome-192x192.png",
					"/android-chrome-512x512.png",
				],
				manifest: false,
				workbox: {
					// Dev mode uses VitePWA's generated dev manifest. The lean
					// production glob list only applies to the real build output.
					...(isDevServer
						? {}
						: {
								// Every page's code is downloaded during install. An update
								// can activate just before an offline launch, so a chunk that
								// waits for its first use would leave that page broken.
								// Images are still cached the first time they are used.
								globPatterns: [
									"index.html",
									"manifest.json",
									"appName.js",
									"assets/*.js",
									"assets/*.css",
								],
								// The date picker is large (about 64 KB compressed), so it is
								// cached when the calendar is first opened.
								globIgnores: ["assets/CalendarModal-*.js"],
							}),
					navigateFallback: "index.html",
					navigateFallbackDenylist: [/^\/api\//],
					cleanupOutdatedCaches: true,
					runtimeCaching: [
						{
							// Only reached by chunks that are not precached (the calendar).
							// Hashed Vite chunks are immutable, so CacheFirst is safe.
							urlPattern: /\/assets\/.*\.(?:js|css)$/,
							handler: "CacheFirst",
							options: {
								cacheName: "route-assets",
								matchOptions: { ignoreVary: true },
								expiration: {
									maxEntries: 40,
									maxAgeSeconds: 60 * 60 * 24 * 30,
								},
							},
						},
						{
							urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp|ico)$/,
							handler: "CacheFirst",
							options: {
								cacheName: "images",
								matchOptions: { ignoreVary: true },
								expiration: {
									maxEntries: 30,
									maxAgeSeconds: 60 * 60 * 24 * 30,
								},
							},
						},
						{
							// Anchor to the real API path. A plain /\/api\// pattern also
							// matches source modules such as /src/.../api/menuApi.js in dev.
							urlPattern: /^https?:\/\/[^/]+\/api\//,
							handler: "NetworkOnly",
						},
					],
				},
			}),
		],
	};
});

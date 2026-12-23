import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // the course text (src/data/content) is one large data chunk by design; it is cached separately from the code
    chunkSizeWarningLimit: 900,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'content', test: /src[\\/]data[\\/]content[\\/]/, priority: 2 },
            // only the framework: motion keeps its own lazily loaded feature chunks
            { name: 'vendor', test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler|zustand)[\\/]/, priority: 1 },
            // accounts: the Convex client and Convex Auth, cached apart from the app code
            { name: 'convex', test: /node_modules[\\/](convex|@convex-dev|jose)[\\/]/, priority: 1 },
            // the 3D figure engine, loaded only when a figure is on screen
            { name: 'three', test: /node_modules[\\/]three[\\/]/, priority: 1 },
          ],
        },
      },
    },
  },
})

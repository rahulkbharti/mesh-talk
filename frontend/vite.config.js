import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: '/mesh-talk/', // Set the base path for GitHub Pages deployment
  build: {
    rollupOptions: {
      output: {
        // Long-lived vendor chunks: app updates don't force users to re-download React/MUI.
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom', 'react-redux', '@reduxjs/toolkit'],
          mui: ['@mui/material', '@emotion/react', '@emotion/styled'],
          socket: ['socket.io-client'],
        },
      },
    },
  },
})

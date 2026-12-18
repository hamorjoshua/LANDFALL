import { defineConfig } from 'vite'
import { frame } from './src/frame/plugin.ts'
export default defineConfig({
  base: './',
  plugins: [
    frame({
      name: 'Landfall',
      shortName: 'Landfall',
      cachePrefix: 'landfall',
      theme: '#103c43',
      background: '#f5edd6',
      bar: '#103c43',
    }),
  ],
})

import { defineConfig } from 'vite'
import { frame } from './src/frame/plugin.ts'
export default defineConfig({
  base: './',
  plugins: [
    frame({
      name: 'Landfall',
      shortName: 'Landfall',
      cachePrefix: 'landfall',
      theme: '#103d60',
      background: '#fff0cf',
      bar: '#103d60',
    }),
  ],
})

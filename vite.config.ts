import { defineConfig } from 'vite'
import { frame } from './src/frame/plugin.ts'
export default defineConfig({
  base: './',
  plugins: [
    frame({
      name: 'Landfall',
      shortName: 'Landfall',
      cachePrefix: 'landfall',
      theme: '#133e46',
      background: '#f3edd9',
      bar: '#133e46',
    }),
  ],
})

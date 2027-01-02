import { defineConfig } from 'astro/config';
import {loadEnv} from 'vite';
import {gameReleaseIntegration} from './build/game-release.mjs';
import {fileURLToPath} from 'node:url';
const env=loadEnv(process.env.NODE_ENV==='production'?'production':'development',fileURLToPath(new URL('.',import.meta.url)),'PUBLIC_');
export default defineConfig({
  integrations: [gameReleaseIntegration()],
  vite: {server: {proxy:{'/api/v1/games':{target:env.PUBLIC_BACKEND_URL||'http://127.0.0.1:4340',changeOrigin:false}},fs:{allow:[fileURLToPath(new URL('.',import.meta.url)),fileURLToPath(new URL('../shared/',import.meta.url))]}}},
  site: 'https://games.jacktools.net',
  output: 'static',
  devToolbar: { enabled: false },
  trailingSlash: 'always',
});

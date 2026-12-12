import {fileURLToPath} from 'node:url';
import { defineConfig } from 'astro/config';
export default defineConfig({
  vite:{server:{fs:{allow:[fileURLToPath(new URL('.',import.meta.url)),fileURLToPath(new URL('../shared/',import.meta.url))]}}},
  site: 'https://stopwatch.jacktools.net',
  output: 'static',
  devToolbar: { enabled: false },
  trailingSlash: 'always',
});

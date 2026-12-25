import {fileURLToPath} from 'node:url';
import { defineConfig } from 'astro/config';
export default defineConfig({
  vite:{server:{fs:{allow:[fileURLToPath(new URL('.',import.meta.url)),fileURLToPath(new URL('../shared/',import.meta.url)),fileURLToPath(new URL('../backend/src/',import.meta.url))]}}},
  site: 'https://barcode.jacktools.net',
  output: 'static',
  devToolbar: { enabled: false },
  trailingSlash: 'always',
});

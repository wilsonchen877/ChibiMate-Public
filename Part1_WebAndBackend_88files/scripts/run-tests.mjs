import { build } from '../node_modules/esbuild/lib/main.js';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const entryFile = path.join(projectRoot, 'tests', 'core.test.ts');
const tmpDir = path.join(projectRoot, 'node_modules', '.tmp');
const outFile = path.join(tmpDir, 'core.test.mjs');

fs.mkdirSync(tmpDir, { recursive: true });

await build({
  entryPoints: [entryFile],
  outfile: outFile,
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  sourcemap: 'inline',
  external: ['node:*'],
  define: {
    'import.meta.env': JSON.stringify({
      PROD: false,
      DEV: true,
      MODE: 'test',
      VITE_SUPABASE_URL: 'https://example.supabase.co',
      VITE_SUPABASE_ANON_KEY: 'test-anon-key',
      VITE_ADMIN_EMAIL: 'admin@example.com',
      VITE_GOOGLE_WEB_CLIENT_ID: 'test-google-client-id.apps.googleusercontent.com',
    }),
  },
});

const result = spawnSync(process.execPath, ['--test', outFile], {
  cwd: projectRoot,
  stdio: 'inherit',
});

process.exit(result.status ?? 1);

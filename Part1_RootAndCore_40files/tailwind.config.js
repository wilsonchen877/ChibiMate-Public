import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const fullOpacityScale = Object.fromEntries(
  Array.from({ length: 101 }, (_, i) => [String(i), `${(i / 100).toFixed(2).replace(/\.?0+$/, '') || '0'}`])
);

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    path.join(__dirname, 'index.html').replace(/\\/g, '/'),
    path.join(__dirname, 'src/**/*.{js,ts,jsx,tsx}').replace(/\\/g, '/'),
  ],
  theme: {
    extend: {
      spacing: {
        18: '4.5rem',
      },
      borderRadius: {
        xs: '0.125rem',
      },
      blur: {
        xs: '2px',
      },
      backdropBlur: {
        xs: '2px',
      },
      brightness: {
        115: '1.15',
      },
      opacity: fullOpacityScale,
    },
  },
  plugins: [],
};

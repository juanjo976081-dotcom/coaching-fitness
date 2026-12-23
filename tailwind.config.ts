import type { Config } from 'tailwindcss';

export default {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        marca: {
          DEFAULT: '#000000', // negro PRJCT180
          acento: '#0a0a0a', // casi negro (minimalista, monocromo)
        },
      },
    },
  },
  plugins: [],
} satisfies Config;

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
          DEFAULT: '#0f172a', // base oscura
          acento: '#2563eb', // azul
        },
      },
    },
  },
  plugins: [],
} satisfies Config;

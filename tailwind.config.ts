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
          acento: '#ffffff', // blanco (botón primario sobre fondo negro)
        },
      },
    },
  },
  plugins: [],
} satisfies Config;

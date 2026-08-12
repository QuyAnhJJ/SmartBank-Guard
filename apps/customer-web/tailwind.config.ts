import type { Config } from 'tailwindcss';

export default {
  content: ['./app/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#18212f',
        mint: '#0f766e',
        coral: '#d04f3a',
        gold: '#b7791f'
      }
    }
  },
  plugins: []
} satisfies Config;

import type { Config } from 'tailwindcss';

export default {
  content: ['./app/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: { extend: { colors: { ink: '#1f2933', mint: '#0f766e', coral: '#d04f3a', gold: '#b7791f' } } },
  plugins: []
} satisfies Config;

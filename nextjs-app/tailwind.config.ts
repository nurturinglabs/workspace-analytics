import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#1a1a17',
        'ink-soft': '#3a3a35',
        'ink-mute': '#6b6b62',
        bone: '#f5f1e8',
        'bone-dark': '#ebe6d8',
        paper: '#faf7ee',
        rule: '#d8d2c0',
        'rule-soft': '#e6e0cd',
        ochre: '#b8711a',
        'ochre-soft': '#d4a155',
        terra: '#a8442a',
        moss: '#5a6b3a',
        slate: '#4a5568',
      },
      fontFamily: {
        serif: ['Fraunces', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Menlo', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ksc: {
          navy: '#0B132B',
          slate: '#1C2541',
          emerald: '#10B981',
          gold: '#F59E0B',
          crimson: '#EF4444',
        },
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        livePulse: {
          '0%, 100%': { transform: 'scale(1)', opacity: '1' },
          '50%': { transform: 'scale(1.4)', opacity: '0.5' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.6s infinite linear',
        livePulse: 'livePulse 1.5s infinite ease-in-out',
      },
    },
  },
  plugins: [],
};

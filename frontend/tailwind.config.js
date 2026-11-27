/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: {
          50: '#fdfcf9',
          100: '#faf8f2',
          200: '#f4f0e6',
          300: '#ebe5d4',
        },
        sand: {
          100: '#efe9dc',
          200: '#e3dac6',
          300: '#d4c7a8',
          400: '#bfae8a',
        },
        taupe: {
          100: '#d8cdbe',
          200: '#bfae98',
          300: '#a08f79',
          400: '#8a7864',
          500: '#6f6052',
        },
        charcoal: {
          400: '#4a4a4a',
          500: '#33312f',
          600: '#272624',
          700: '#1c1b1a',
          800: '#141312',
        },
        sage: {
          100: '#e7ebe4',
          200: '#cdd6c6',
          300: '#a8b69e',
          400: '#859578',
          500: '#6b7a5f',
          600: '#556248',
        },
        accent: {
          50: '#fbf3ee',
          100: '#f5e2d6',
          200: '#ebc5af',
          300: '#dc9d7c',
          400: '#c97a55',
          500: '#b25e3a',
          600: '#944a2d',
          700: '#763a25',
        },
        success: {
          500: '#5e8c6a',
          600: '#4a7355',
        },
        warning: {
          500: '#c79a3f',
          600: '#a37e30',
        },
        error: {
          500: '#b3503f',
          600: '#933d30',
        },
      },
      fontFamily: {
        serif: ['Fraunces', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 1px 3px rgba(39,38,36,0.04), 0 8px 24px rgba(39,38,36,0.06)',
        card: '0 1px 2px rgba(39,38,36,0.04), 0 12px 32px rgba(39,38,36,0.08)',
        lift: '0 2px 4px rgba(39,38,36,0.06), 0 20px 48px rgba(39,38,36,0.12)',
      },
      borderRadius: {
        xl2: '1.25rem',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(24px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideInRight: {
          '0%': { opacity: '0', transform: 'translateX(24px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.96)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.5' },
        },
      },
      animation: {
        fadeIn: 'fadeIn 0.4s ease-out both',
        slideUp: 'slideUp 0.5s cubic-bezier(0.16,1,0.3,1) both',
        slideInRight: 'slideInRight 0.4s cubic-bezier(0.16,1,0.3,1) both',
        scaleIn: 'scaleIn 0.3s ease-out both',
        shimmer: 'shimmer 1.8s linear infinite',
        pulseSoft: 'pulseSoft 1.6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

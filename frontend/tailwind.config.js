/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // ── Brand Accent (derived from MediCare Plus logo) ────────────────────
        // Use as: text, border, icon, badge — NOT as background fill
        brand: {
          50:  '#EBF4FB',
          100: '#C8E2F5',
          200: '#95C7EB',
          300: '#5FACDF',
          400: '#3595D3',
          500: '#2A7FBE',   // Primary logo blue
          600: '#1F6BA3',
          700: '#165588',
          800: '#0E3F6C',
          900: '#072B4F',
          DEFAULT: '#2A7FBE',
        },
        teal: {
          50:  '#E0FAFA',
          100: '#B3F3F3',
          200: '#7AEAEA',
          300: '#3DDFDF',
          400: '#00D4D4',
          500: '#00C9C8',   // Secondary logo teal/cyan
          600: '#00ABAA',
          700: '#008C8B',
          800: '#006E6E',
          900: '#004F4F',
          DEFAULT: '#00C9C8',
        },
        // ── Neutral Surfaces (light mode) ─────────────────────────────────────
        surface: {
          DEFAULT:   '#FFFFFF',
          secondary: '#F8FAFC',
          tertiary:  '#F1F5F9',
          border:    '#E2E8F0',
        },
        // ── Dark mode surfaces (near-black with glass overlays) ───────────────
        dark: {
          bg:       '#0A0A0A',
          surface:  '#111111',
          surface2: '#1A1A1A',
          surface3: '#242424',
          border:   'rgba(255,255,255,0.08)',
        },
        // ── Semantic colors ───────────────────────────────────────────────────
        danger:  { DEFAULT: '#EF4444', 50: '#FEF2F2', 500: '#EF4444', 600: '#DC2626' },
        success: { DEFAULT: '#10B981', 50: '#ECFDF5', 500: '#10B981', 600: '#059669' },
        warning: { DEFAULT: '#F59E0B', 50: '#FFFBEB', 500: '#F59E0B', 600: '#D97706' },
        info:    { DEFAULT: '#3B82F6', 50: '#EFF6FF', 500: '#3B82F6', 600: '#2563EB' },
      },

      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },

      backdropBlur: {
        glass:    '20px',
        'glass-sm': '12px',
        'glass-lg': '40px',
      },

      boxShadow: {
        // Glass effects
        glass:        '0 8px 32px 0 rgba(0, 0, 0, 0.08), 0 1px 0 rgba(255,255,255,0.8) inset',
        'glass-dark': '0 8px 32px 0 rgba(0, 0, 0, 0.6), 0 1px 0 rgba(255,255,255,0.05) inset',
        'glass-hover': '0 16px 48px 0 rgba(42, 127, 190, 0.15)',
        // Brand glow (use sparingly)
        'glow-brand': '0 0 20px rgba(42, 127, 190, 0.35)',
        'glow-teal':  '0 0 20px rgba(0, 201, 200, 0.35)',
        'glow-sm':    '0 0 10px rgba(42, 127, 190, 0.2)',
        // Elevation
        soft:    '0 2px 12px rgba(0, 0, 0, 0.06)',
        medium:  '0 4px 24px rgba(0, 0, 0, 0.10)',
        large:   '0 8px 48px rgba(0, 0, 0, 0.14)',
        premium: '0 24px 60px rgba(0, 0, 0, 0.12), 0 8px 24px rgba(42, 127, 190, 0.08)',
      },

      borderRadius: {
        '2xl': '16px',
        '3xl': '24px',
        '4xl': '32px',
      },

      animation: {
        'fade-in':       'fadeIn 0.3s ease-in-out',
        'fade-in-up':    'fadeInUp 0.4s ease-out',
        'fade-in-down':  'fadeInDown 0.3s ease-out',
        'slide-up':      'slideUp 0.4s ease-out',
        'slide-in-right':'slideInRight 0.3s ease-out',
        'slide-in-left': 'slideInLeft 0.3s ease-out',
        'scale-in':      'scaleIn 0.2s ease-out',
        'pulse-glow':    'pulseGlow 2.5s ease-in-out infinite',
        'float':         'float 6s ease-in-out infinite',
        'shimmer':       'shimmer 2s linear infinite',
        'gradient-mesh': 'gradientMesh 12s ease infinite',
        'spin-slow':     'spin 3s linear infinite',
        'bounce-subtle': 'bounceSubtle 1.2s ease-in-out infinite',
      },

      keyframes: {
        fadeIn:      { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        fadeInUp:    { '0%': { opacity: '0', transform: 'translateY(16px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        fadeInDown:  { '0%': { opacity: '0', transform: 'translateY(-16px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        slideUp:     { '0%': { transform: 'translateY(100%)' }, '100%': { transform: 'translateY(0)' } },
        slideInRight:{ '0%': { transform: 'translateX(40px)', opacity: '0' }, '100%': { transform: 'translateX(0)', opacity: '1' } },
        slideInLeft: { '0%': { transform: 'translateX(-40px)', opacity: '0' }, '100%': { transform: 'translateX(0)', opacity: '1' } },
        scaleIn:     { '0%': { transform: 'scale(0.92)', opacity: '0' }, '100%': { transform: 'scale(1)', opacity: '1' } },
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 8px rgba(42, 127, 190, 0.25)' },
          '50%':       { boxShadow: '0 0 28px rgba(42, 127, 190, 0.7)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%':       { transform: 'translateY(-10px)' },
        },
        bounceSubtle: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%':       { transform: 'translateY(-4px)' },
        },
        shimmer: {
          '0%':   { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        gradientMesh: {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '25%':       { backgroundPosition: '100% 50%' },
          '50%':       { backgroundPosition: '100% 0%' },
          '75%':       { backgroundPosition: '0% 100%' },
        },
      },

      backgroundSize: {
        '200%': '200% 200%',
        '400%': '400% 400%',
      },
    },
  },
  plugins: [
    require('@tailwindcss/forms'),
  ],
};

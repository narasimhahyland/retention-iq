/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      colors: {
        surface: {
          DEFAULT: '#f7f9fb',
          low: '#f2f4f6',
          medium: '#eceef0',
          high: '#e6e8ea',
          highest: '#e0e3e5',
          lowest: '#ffffff',
          dim: '#d8dadc',
          bright: '#f7f9fb',
          tint: '#545f73',
        },
        primary: {
          DEFAULT: '#000000',
          container: '#111c2d',
          on: '#ffffff',
          fixed: '#d8e3fb',
          dim: '#bcc7de',
        },
        secondary: {
          DEFAULT: '#505f76',
          container: '#d0e1fb',
          fixed: '#d3e4fe',
          dim: '#b7c8e1',
        },
        tertiary: {
          DEFAULT: '#000000',
          container: '#271901',
          fixed: '#fcdeb5',
          dim: '#dec29a',
        },
        error: {
          DEFAULT: '#ba1a1a',
          container: '#ffdad6',
          on: '#ffffff',
        },
        outline: {
          DEFAULT: '#76777d',
          variant: '#c6c6cd',
        },
        onSurface: '#191c1e',
        onSurfaceVariant: '#45464d',
        inverseSurface: '#2d3133',
        inversePrimary: '#bcc7de',
      },
      fontFamily: {
        headline: ['Manrope', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
      },
      borderRadius: {
        'card': '12px',
        'btn': '4px',
        'input': '6px',
      },
      boxShadow: {
        'ambient': '0px 12px 32px rgba(25, 28, 30, 0.06)',
        'drawer': '0px 12px 32px rgba(25, 28, 30, 0.12)',
      },
    },
  },
  plugins: [],
};

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        base: 'var(--base)',
        mantle: 'var(--mantle)',
        crust: 'var(--crust)',
        surface0: 'var(--surface0)',
        surface1: 'var(--surface1)',
        text: 'var(--text)',
        subtext1: 'var(--subtext1)',
        mauve: 'var(--mauve)',
        lavender: 'var(--lavender)',
        green: 'var(--green)',
        yellow: 'var(--yellow)',
        red: 'var(--red)',
      },
      boxShadow: {
        panel: '0 12px 36px -18px color-mix(in srgb, var(--mauve) 20%, transparent)',
      },
    },
  },
  plugins: [],
}

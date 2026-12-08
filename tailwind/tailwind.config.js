/** Tailwind config for the precompiled site CSS.
 *  Rebuild with: npx tailwindcss@3.4.17 -c tailwind/tailwind.config.js -i tailwind/input.css -o static/css/site.css --minify
 */
module.exports = {
  darkMode: 'class',
  content: ['./layouts/**/*.html'],
  theme: {
    extend: {
      colors: {
        // Desaturated slate-blue accent (zed.dev-style), one shade per theme.
        accent: { light: '#3e6fa8', dark: '#8aa8d0' },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
    },
  },
};

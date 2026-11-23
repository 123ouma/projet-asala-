export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  safelist: [
    { pattern: /^button-(primary|secondary|danger|ghost)$/ },
    { pattern: /^badge-(confirmee|refusee|annulee|disponible|occupee|maintenance)$/ },
  ],
  theme: { extend: { colors: { navy: '#172337', gold: '#C6A15B', cream: '#F7F5F0' } } },
  plugins: [],
};

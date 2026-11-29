import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/modules/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          cream: 'var(--color-bg-primary)',
          ivory: 'var(--color-bg-elevated)',
          stone: 'var(--color-bg-muted)',
          espresso: 'var(--color-ink-primary)',
          umber: 'var(--color-ink-secondary)',
          roast: 'var(--color-accent-primary)',
          brass: 'var(--color-accent-secondary)',
          sage: 'var(--color-accent-sage)',
          line: 'var(--color-border-subtle)',
        },
      },
      fontFamily: {
        display: ['var(--font-display)', 'Georgia', 'serif'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;

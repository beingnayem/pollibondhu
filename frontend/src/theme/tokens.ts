export const TOKENS = {
  colors: {
    primary: 'var(--primary)',
    primaryHover: 'var(--primary-hover)',
    primaryLight: 'var(--primary-light)',
    secondary: 'var(--secondary)',
    success: 'var(--success)',
    warning: 'var(--warning)',
    danger: 'var(--danger)',
    info: 'var(--info)',
    background: 'var(--background)',
    surface: 'var(--surface)',
    textPrimary: 'var(--text-primary)',
    textSecondary: 'var(--text-secondary)',
    textTertiary: 'var(--text-tertiary)'
  },
  spacing: {
    xs: 'var(--spacing-1)',   // 4px
    sm: 'var(--spacing-2)',   // 8px
    md: 'var(--spacing-4)',   // 16px
    lg: 'var(--spacing-6)',   // 24px
    xl: 'var(--spacing-8)'    // 32px
  },
  radius: {
    sm: 'var(--radius-sm)',
    md: 'var(--radius-md)',
    lg: 'var(--radius-lg)',
    full: 'var(--radius-full)'
  },
  shadows: {
    sm: 'var(--shadow-sm)',
    md: 'var(--shadow-md)',
    lg: 'var(--shadow-lg)',
    glow: 'var(--shadow-glow)'
  }
} as const;

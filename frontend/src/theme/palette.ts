import type { PaletteOptions } from '@mui/material';

export const lightPalette: PaletteOptions = {
  mode: 'light',
  primary:   { main: '#0f172a', light: '#334155', dark: '#020617' },
  secondary: { main: '#0ea5e9' },
  success:   { main: '#16a34a' },
  warning:   { main: '#f59e0b' },
  error:     { main: '#dc2626' },
  info:      { main: '#0284c7' },
  background:{ default: '#f8fafc', paper: '#ffffff' },
  text:      { primary: '#0f172a', secondary: '#475569' },
  divider:   'rgba(15, 23, 42, 0.08)',
};

export const darkPalette: PaletteOptions = {
  mode: 'dark',
  primary:   { main: '#38bdf8', light: '#7dd3fc', dark: '#0284c7' },
  secondary: { main: '#a78bfa' },
  success:   { main: '#22c55e' },
  warning:   { main: '#fbbf24' },
  error:     { main: '#f87171' },
  info:      { main: '#38bdf8' },
  background:{ default: '#0b1220', paper: '#111827' },
  text:      { primary: '#f1f5f9', secondary: '#94a3b8' },
  divider:   'rgba(148, 163, 184, 0.12)',
};

// Sentiment / priority / status color tokens used in badges.
export const tokens = {
  sentiment: {
    POSITIVE: '#16a34a',
    NEUTRAL:  '#64748b',
    NEGATIVE: '#dc2626',
    UNKNOWN:  '#94a3b8',
  },
  priority: {
    CRITICAL: '#dc2626',
    HIGH:     '#f59e0b',
    MEDIUM:   '#0ea5e9',
    LOW:      '#64748b',
  },
  status: {
    NEW:               '#0ea5e9',
    ASSIGNED:          '#a78bfa',
    IN_PROGRESS:       '#f59e0b',
    WAITING_CUSTOMER:  '#64748b',
    RESOLVED:          '#16a34a',
    CLOSED:            '#475569',
  },
  platform: {
    instagram: '#E1306C',
    facebook:  '#1877F2',
    linkedin:  '#0A66C2',
    twitter:   '#0f172a',
    google:    '#4285F4',
  },
} as const;

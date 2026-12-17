import type { CSSProperties } from 'react';

export const palette = {
  canvas: 'var(--color-canvas)',
  panel: 'var(--color-panel)',
  panelAlt: 'var(--color-panel-alt)',
  panelStrong: 'var(--color-panel-strong)',
  ink: 'var(--color-ink)',
  text: 'var(--color-text)',
  muted: 'var(--color-text-muted)',
  soft: 'var(--color-text-soft)',
  line: 'var(--color-line)',
  lineStrong: 'var(--color-line-strong)',
  accent: 'var(--color-accent)',
  accentStrong: 'var(--color-accent-strong)',
  accentSoft: 'var(--color-accent-soft)',
  positive: 'var(--color-positive)',
  positiveSoft: 'var(--color-positive-soft)',
  warning: 'var(--color-warning)',
  warningSoft: 'var(--color-warning-soft)',
  danger: 'var(--color-danger)',
  dangerSoft: 'var(--color-danger-soft)',
  overlay: 'var(--color-overlay)',
  buttonPrimary: 'var(--color-button-primary-bg)',
  buttonPrimaryText: 'var(--color-button-primary-text)',
  buttonSecondary: 'var(--color-button-secondary-bg)',
  buttonSecondaryText: 'var(--color-button-secondary-text)',
  buttonDisabled: 'var(--color-button-disabled-bg)',
  buttonDisabledText: 'var(--color-button-disabled-text)',
  chartNeutral: 'var(--chart-neutral)',
  chartPositive: 'var(--chart-positive)',
  chartWarning: 'var(--chart-warning)',
  chartDanger: 'var(--chart-danger)',
  chartHold: 'var(--chart-hold)',
  shadowSoft: 'var(--shadow-soft)',
  shadowCard: 'var(--shadow-card)',
};

const transition =
  'background-color 160ms ease, border-color 160ms ease, color 160ms ease, box-shadow 160ms ease, translate 150ms ease, scale 90ms ease';

export const appBodyStyle: CSSProperties = {
  margin: 0,
  minHeight: '100vh',
  backgroundColor: palette.canvas,
  color: palette.text,
  fontFamily: 'var(--font-body)',
  transition,
};

export const pageShellStyle: CSSProperties = {
  padding: '1.5rem 0 4rem',
  width: 'min(80rem, 100% - 2 * var(--page-margin))',
  margin: '0 auto',
  position: 'relative',
};

export const heroCardStyle: CSSProperties = {
  padding: 'clamp(1.1rem, 2.5vw, 2rem)',
  borderRadius: '14px',
  background: palette.panel,
  border: `1px solid ${palette.line}`,
  boxShadow: palette.shadowSoft,
  transition,
};

export const heroTitleStyle: CSSProperties = {
  margin: '0.5rem 0 0',
  fontFamily: 'var(--font-display)',
  fontSize: 'clamp(2rem, 4vw, 2.75rem)',
  fontWeight: 600,
  letterSpacing: '-0.045em',
  lineHeight: 1.1,
  overflowWrap: 'anywhere',
  color: palette.ink,
};

export const eyebrowStyle: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-label)',
  fontSize: '0.74rem',
  letterSpacing: '0.07em',
  textTransform: 'uppercase',
  color: palette.accentStrong,
  fontWeight: 600,
};

export const heroCopyStyle: CSSProperties = {
  margin: '1rem 0 0',
  maxWidth: '44rem',
  color: palette.muted,
  lineHeight: 1.55,
  fontSize: '1rem',
};

export const statGridStyle: CSSProperties = {
  display: 'grid',
  gap: '0.75rem',
  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))',
  marginTop: '1.25rem',
};

export const statCardStyle: CSSProperties = {
  padding: '1rem 1.1rem 1.05rem',
  borderRadius: '9px',
  border: `1px solid ${palette.line}`,
  background: palette.panelAlt,
  transition,
};

export const statLabelStyle: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-label)',
  fontSize: '0.72rem',
  letterSpacing: '0.07em',
  textTransform: 'uppercase',
  color: palette.soft,
  fontWeight: 600,
};

export const statValueStyle: CSSProperties = {
  margin: '0.45rem 0 0',
  fontFamily: 'var(--font-display)',
  fontSize: '1.45rem',
  fontWeight: 600,
  color: palette.ink,
  letterSpacing: '-0.03em',
};

export const sectionStackStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr)',
  gap: '1.3rem',
  marginTop: '1.25rem',
};

export const sectionCardStyle: CSSProperties = {
  padding: 'clamp(1rem, 2.5vw, 1.75rem)',
  borderRadius: '14px',
  border: `1px solid ${palette.line}`,
  background: palette.panel,
  boxShadow: palette.shadowSoft,
  transition,
};

export const sectionHeaderRowStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  gap: '1rem',
  alignItems: 'flex-end',
  flexWrap: 'wrap',
  marginBottom: '1rem',
};

export const sectionTitleStyle: CSSProperties = {
  margin: 0,
  color: palette.ink,
  fontFamily: 'var(--font-display)',
  fontSize: '1.45rem',
  fontWeight: 600,
  letterSpacing: '-0.03em',
};

export const sectionCopyStyle: CSSProperties = {
  margin: '0.4rem 0 0',
  color: palette.muted,
  lineHeight: 1.55,
  fontSize: '0.95rem',
};

export const listStyle: CSSProperties = {
  listStyle: 'none',
  padding: 0,
  margin: 0,
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr)',
  gap: '0.85rem',
};

export const itemCardStyle: CSSProperties = {
  padding: '1rem 1.1rem',
  borderRadius: '10px',
  border: `1px solid ${palette.line}`,
  background: palette.panelAlt,
  transition,
};

export const insetPanelStyle: CSSProperties = {
  padding: '1rem',
  borderRadius: '9px',
  border: `1px solid ${palette.line}`,
  background: palette.panelAlt,
  transition,
};

export const fieldLabelStyle: CSSProperties = {
  display: 'block',
  marginBottom: '0.4rem',
  fontFamily: 'var(--font-label)',
  fontSize: '0.74rem',
  letterSpacing: '0.07em',
  textTransform: 'uppercase',
  color: palette.soft,
  fontWeight: 600,
};

export const helperTextStyle: CSSProperties = {
  margin: '0.35rem 0 0',
  color: palette.soft,
  fontSize: '0.82rem',
  lineHeight: 1.5,
};

export const inputStyle: CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  borderRadius: '8px',
  border: `1px solid ${palette.lineStrong}`,
  background: palette.panelStrong,
  color: palette.ink,
  padding: '0.85rem 0.95rem',
  fontSize: '0.95rem',
  transition,
};

export const selectStyle: CSSProperties = {
  ...inputStyle,
  paddingRight: '1.5rem',
};

export const textareaStyle: CSSProperties = {
  ...inputStyle,
  minHeight: '7rem',
  resize: 'vertical',
};

export const subtleRuleStyle: CSSProperties = {
  borderTop: `1px solid ${palette.line}`,
  paddingTop: '1rem',
};

export const codeStyle: CSSProperties = {
  display: 'inline-block',
  maxWidth: '100%',
  overflowWrap: 'anywhere',
  padding: '0.18rem 0.4rem',
  borderRadius: '5px',
  border: `1px solid ${palette.line}`,
  background: palette.panelAlt,
  color: palette.ink,
  fontFamily: 'var(--font-label)',
  fontSize: '0.76rem',
};

export const linkStyle: CSSProperties = {
  color: palette.accentStrong,
  textDecoration: 'none',
  fontWeight: 600,
};

export const selectionControlStyle: CSSProperties = {
  accentColor: palette.accentStrong,
};

export function buttonStyle(variant: 'primary' | 'secondary' = 'primary', disabled = false): CSSProperties {
  const isPrimary = variant === 'primary';
  return {
    borderRadius: '9999px',
    border: isPrimary ? '1px solid transparent' : `1px solid ${palette.lineStrong}`,
    background: disabled
      ? palette.buttonDisabled
      : isPrimary
        ? palette.buttonPrimary
        : palette.buttonSecondary,
    color: disabled
      ? palette.buttonDisabledText
      : isPrimary
        ? palette.buttonPrimaryText
        : palette.buttonSecondaryText,
    padding: '0.7rem 1.1rem',
    minHeight: '44px',
    fontFamily: 'var(--font-body)',
    fontSize: '0.94rem',
    lineHeight: 1.3,
    fontWeight: 550,
    cursor: disabled ? 'not-allowed' : 'pointer',
    boxShadow: isPrimary && !disabled ? palette.shadowSoft : 'none',
    transition,
  };
}

export function tonePillStyle(tone: 'neutral' | 'info' | 'positive' | 'warning' | 'danger'): CSSProperties {
  const tones = {
    neutral: { color: palette.muted, background: palette.panelAlt, border: palette.line },
    info: { color: palette.accentStrong, background: palette.accentSoft, border: 'transparent' },
    positive: { color: palette.positive, background: palette.positiveSoft, border: 'transparent' },
    warning: { color: palette.warning, background: palette.warningSoft, border: 'transparent' },
    danger: { color: palette.danger, background: palette.dangerSoft, border: 'transparent' },
  } as const;

  return {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.3rem 0.65rem',
    borderRadius: '9999px',
    border: `1px solid ${tones[tone].border}`,
    color: tones[tone].color,
    background: tones[tone].background,
    fontFamily: 'var(--font-label)',
    fontSize: '0.74rem',
    fontWeight: 600,
    letterSpacing: '0.01em',
    whiteSpace: 'nowrap',
  };
}

export function noticeStyle(tone: 'warning' | 'success' | 'danger' | 'info'): CSSProperties {
  const tones = {
    warning: { background: palette.warningSoft, border: palette.warning, color: palette.warning },
    success: { background: palette.positiveSoft, border: palette.positive, color: palette.positive },
    danger: { background: palette.dangerSoft, border: palette.danger, color: palette.danger },
    info: { background: palette.accentSoft, border: palette.accentStrong, color: palette.accentStrong },
  } as const;

  return {
    padding: '0.9rem 1rem',
    borderRadius: '9px',
    background: tones[tone].background,
    border: `1px solid ${tones[tone].border}`,
    color: tones[tone].color,
  };
}

export function checkboxChipStyle(active: boolean): CSSProperties {
  return {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.45rem',
    padding: '0.6rem 0.8rem',
    borderRadius: '9999px',
    border: `1px solid ${active ? palette.accentStrong : palette.lineStrong}`,
    background: active ? palette.accentSoft : palette.panelStrong,
    cursor: 'pointer',
    color: active ? palette.accentStrong : palette.text,
    fontSize: '0.88rem',
    fontWeight: active ? 700 : 500,
    transition,
  };
}

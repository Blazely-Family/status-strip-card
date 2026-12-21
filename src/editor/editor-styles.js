/*
 * editor-styles: the visual editor's CSS (collapsible pill and room panels).
 * Out: EDITOR_STYLE, a CSS string.
 */
export const EDITOR_STYLE = `
h3 { margin: 20px 0 4px; font-size: 16px; }
h4 { margin: 16px 0 6px; font-size: 14px; color: var(--secondary-text-color); }
.note { margin: 0 0 8px; font-size: 13px; color: var(--secondary-text-color); }
.pill { border: 1px solid var(--divider-color); border-radius: 10px; margin-bottom: 8px; overflow: hidden; }
.head { display: flex; align-items: center; gap: 8px; padding: 8px 10px; cursor: pointer; }
.head .title { flex: 1; }
.head button, .add {
  background: none; border: 1px solid var(--divider-color); border-radius: 6px; color: var(--primary-text-color);
  padding: 2px 8px; cursor: pointer; font: inherit;
}
.head button:disabled { opacity: 0.3; cursor: default; }
.add { margin-bottom: 8px; }
.pill ha-form { display: block; padding: 0 10px 10px; }
.head .sub { display: block; font-size: 12px; color: var(--secondary-text-color); }
.inner { padding: 0 10px 10px; }
.emoji { font-size: 16px; }
`;

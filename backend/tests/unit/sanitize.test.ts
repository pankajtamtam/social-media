import { sanitizeHtml, renderTemplate } from '../../src/utils/sanitize';

describe('sanitize', () => {
  it('strips <script> and event handlers', () => {
    const dirty = '<p onclick="alert(1)">Hi <b>there</b><script>alert(2)</script></p>';
    const clean = sanitizeHtml(dirty);
    expect(clean).not.toMatch(/script/i);
    expect(clean).not.toMatch(/onclick/i);
    expect(clean).toContain('Hi <b>there</b>');
  });

  it('keeps allowed tags + safe attributes on anchors', () => {
    const clean = sanitizeHtml('<a href="https://example.com" target="_blank" rel="noreferrer">link</a>');
    expect(clean).toContain('href="https://example.com"');
  });

  it('renderTemplate substitutes {{var}} tokens and leaves unknowns intact', () => {
    expect(renderTemplate('Hi {{customer_name}} — {{amount}}', { customer_name: 'Sam' }))
      .toBe('Hi Sam — {{amount}}');
  });
});

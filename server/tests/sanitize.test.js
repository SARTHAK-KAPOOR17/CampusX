const { sanitizePlainText } = require('../src/utils/sanitize');

describe('sanitizePlainText', () => {
  it('strips tags and inline event handlers', () => {
    expect(sanitizePlainText('<script>alert(1)</script>Hi <b>there</b>')).toBe('Hi there');
    expect(sanitizePlainText('x onclick=alert(1)')).toBe('x alert(1)');
  });

  it('keeps normal words that contain "on" followed by "="', () => {
    expect(sanitizePlainText('Condition=good, Edition = 3rd')).toBe('Condition=good, Edition = 3rd');
  });
});

import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { Price } from './Price';

describe('Price', () => {
  it('shows the amount the pages pass', () => {
    expect(renderToStaticMarkup(<Price amount={2500} />)).toContain('₹2,500');
  });

  it('still accepts value, and formats lakhs', () => {
    expect(renderToStaticMarkup(<Price value={125000} />)).toContain('₹1,25,000');
  });
});

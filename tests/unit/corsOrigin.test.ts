import { describe, expect, it } from 'vitest';
import { isOriginAllowed } from '../../apps/api/src/app.js';

describe('CORS wildcard origin matcher', () => {
  const allowed = [
    'https://*.onrender.com',
    'https://*.vercel.app',
    'http://localhost:5174',
    'http://localhost:5175',
  ];

  it('allows Render and Vercel frontend portal origins', () => {
    expect(isOriginAllowed('https://assessiq-admin.onrender.com', allowed)).toBe(true);
    expect(isOriginAllowed('https://assessiq-teacher.onrender.com', allowed)).toBe(true);
    expect(isOriginAllowed('https://assessiq-admin.vercel.app', allowed)).toBe(true);
    expect(isOriginAllowed('http://localhost:5174', allowed)).toBe(true);
    expect(isOriginAllowed('http://localhost:5175', allowed)).toBe(true);
  });

  it('rejects untrusted or mismatched origins', () => {
    expect(isOriginAllowed('https://evil.example.com', allowed)).toBe(false);
    expect(isOriginAllowed('https://onrender.com.evil.com', allowed)).toBe(false);
    expect(isOriginAllowed('http://localhost:3000', allowed)).toBe(false);
  });
});

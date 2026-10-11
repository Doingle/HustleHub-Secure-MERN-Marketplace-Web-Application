import { describe, expect, it } from 'vitest';
import { displayName, endSentence, formatDate, formatMoney, initials } from './format';
import { passwordStrength, safeRedirectPath, stripHtml, validateSafeText } from './validation';

const NBSP = ' ';

describe('format', () => {
  it('formats rands with a space every three digits', () => {
    expect(formatMoney(2400)).toBe(`R${NBSP}2${NBSP}400`);
    expect(formatMoney(100000)).toBe(`R${NBSP}100${NBSP}000`);
  });

  it('keeps cents when an amount is not whole rand (earnings after the platform cut)', () => {
    expect(formatMoney(527.25)).toBe(`R${NBSP}527.25`);
    expect(formatMoney(1234.5)).toBe(`R${NBSP}1${NBSP}234.50`);
    expect(formatMoney(0)).toBe(`R${NBSP}0`);
  });

  it('formats date-only strings without shifting the day', () => {
    expect(formatDate('2026-10-14')).toBe('14 Oct 2026');
  });

  it('shows names as first name + last initial', () => {
    expect(displayName('Lerato Mokoena')).toBe('Lerato M.');
    expect(initials('Lerato M.')).toBe('LM');
    expect(endSentence('Lerato M.')).toBe('Lerato M.');
  });
});

describe('validation', () => {
  it('rejects markup in gig titles', () => {
    expect(validateSafeText('<script>alert(1)</script> Logo', { label: 'title' })).toMatch(/Remove the < and >/);
  });

  it('strips HTML from plain-text fields', () => {
    expect(stripHtml('Hi <b>there</b><img src=x onerror=alert(1)>')).toBe('Hi there');
  });

  it('scores password strength', () => {
    expect(passwordStrength('Bluebird2026').score).toBe(3);
  });

  it('only redirects to same-site paths', () => {
    expect(safeRedirectPath('/bookings')).toBe('/bookings');
    expect(safeRedirectPath('//evil.example')).toBeNull();
    expect(safeRedirectPath('https://evil.example')).toBeNull();
  });
});
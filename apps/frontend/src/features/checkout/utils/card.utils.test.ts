import {
  detectCardBrand,
  formatCardNumber,
  formatExpiry,
  isValidEmail,
  isValidLuhn,
  isValidPhone,
  validateCardNumber,
  validateCvc,
  validateExpiry,
} from './card.utils';

describe('card.utils', () => {
  it('detects Visa and Mastercard brands (including 2221-2720 range)', () => {
    expect(detectCardBrand('4532 0151 1283 0366')).toBe('visa');
    expect(detectCardBrand('5425 2334 3010 9903')).toBe('mastercard');
    expect(detectCardBrand('2221 0000 0000 0009')).toBe('mastercard');
    expect(detectCardBrand('3782 8224 6310 005')).toBe('unknown');
    expect(detectCardBrand('')).toBe('unknown');
  });

  it('formats card numbers and expiry dates cleanly', () => {
    expect(formatCardNumber('4532015112830366999')).toBe(
      '4532 0151 1283 0366',
    );
    expect(formatExpiry('0829')).toBe('08/29');
    expect(formatExpiry('08')).toBe('08');
  });

  it('validates card numbers using Luhn and allowed brands', () => {
    expect(isValidLuhn('4532015112830366')).toBe(true);
    expect(isValidLuhn('4532015112830367')).toBe(false);

    expect(validateCardNumber('4532 0151 1283 0366')).toBeNull();
    expect(validateCardNumber('5425 2334 3010 9903')).toBeNull();
    expect(validateCardNumber('3782 8224 6310 0050')).toMatch(
      /Visa o Mastercard/i,
    );
    expect(validateCardNumber('4532 0151 1283 0367')).toMatch(/no es válido/i);
    expect(validateCardNumber('4532 0151')).toMatch(/16 dígitos/i);
  });

  it('validates expiry date format and rejects expired cards', () => {
    expect(validateExpiry('12/35')).toBeNull();
    expect(validateExpiry('01/20')).toMatch(/vencida/i);
    expect(validateExpiry('13/35')).toMatch(/MM\/AA/i);
  });

  it('validates CVC, email, and phone', () => {
    expect(validateCvc('123')).toBeNull();
    expect(validateCvc('12')).toMatch(/3 dígitos/i);

    expect(isValidEmail('maria@example.com')).toBe(true);
    expect(isValidEmail('not-an-email')).toBe(false);

    expect(isValidPhone('+57 300 123 4567')).toBe(true);
    expect(isValidPhone('123')).toBe(false);
  });
});

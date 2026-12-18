import type { CardBrand } from '../types/checkout.types';

export function stripNonDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export function detectCardBrand(rawCardNumber: string): CardBrand {
  const digits = stripNonDigits(rawCardNumber);
  if (!digits) {
    return 'unknown';
  }

  if (digits.startsWith('4')) {
    return 'visa';
  }

  if (/^5[1-5]/.test(digits)) {
    return 'mastercard';
  }

  if (digits.length >= 4) {
    const prefix4 = Number(digits.slice(0, 4));
    if (prefix4 >= 2221 && prefix4 <= 2720) {
      return 'mastercard';
    }
  } else if (/^2(2(2[1-9]?|[3-9])?|[3-6]|7([01]|20?)?)?$/.test(digits)) {
    if (digits.length >= 2) {
      const prefix2 = Number(digits.slice(0, 2));
      if (prefix2 >= 23 && prefix2 <= 26) {
        return 'mastercard';
      }
    }
  }

  return 'unknown';
}

export function formatCardNumber(rawValue: string): string {
  const digits = stripNonDigits(rawValue).slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

export function formatExpiry(rawValue: string): string {
  const digits = stripNonDigits(rawValue).slice(0, 4);
  if (digits.length <= 2) {
    return digits;
  }
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export function isValidLuhn(rawCardNumber: string): boolean {
  const digits = stripNonDigits(rawCardNumber);
  if (digits.length < 13 || digits.length > 19) {
    return false;
  }

  let sum = 0;
  let shouldDouble = false;

  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = Number(digits[i]);

    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }

    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
}

export function validateCardNumber(rawCardNumber: string): string | null {
  const digits = stripNonDigits(rawCardNumber);
  if (!digits) {
    return 'Ingresa el número de tu tarjeta.';
  }

  const brand = detectCardBrand(digits);
  if (brand === 'unknown') {
    return 'Solo se aceptan tarjetas Visa o Mastercard.';
  }

  if (digits.length !== 16) {
    return 'El número de tarjeta debe tener 16 dígitos.';
  }

  if (!isValidLuhn(digits)) {
    return 'El número de tarjeta no es válido.';
  }

  return null;
}

export function validateExpiry(expiry: string): string | null {
  const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(expiry.trim());
  if (!match) {
    return 'Usa el formato MM/AA.';
  }

  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  if (year < currentYear || (year === currentYear && month < currentMonth)) {
    return 'La tarjeta está vencida.';
  }

  return null;
}

export function validateCvc(cvc: string): string | null {
  const digits = stripNonDigits(cvc);
  if (digits.length !== 3) {
    return 'Ingresa un CVC de 3 dígitos.';
  }
  return null;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidPhone(phone: string): boolean {
  const digits = stripNonDigits(phone);
  return digits.length >= 7 && digits.length <= 15;
}

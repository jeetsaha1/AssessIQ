/**
 * Client-side security, input sanitization, password validation,
 * export formula-injection protection, and login rate-limiting helpers.
 */

/** Strip dangerous HTML/script patterns from user-supplied text before rendering or exporting. */
export function sanitizeTextInput(value: string): string {
  return value
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/[<>]/g, '')
    .trim();
}

/** Escape CSV cells starting with =, +, -, @, tab, or CR to prevent spreadsheet formula injection. */
export function escapeCsvCell(raw: string | number): string {
  const str = String(raw ?? '');
  const needsPrefix = /^[=+\-@\t\r]/.test(str);
  const safe = needsPrefix ? `'${str}` : str;
  const quoted = safe.replace(/"/g, '""');
  return `"${quoted}"`;
}

export interface PasswordStrengthResult {
  score: number; // 0..4
  label: 'Very Weak' | 'Weak' | 'Fair' | 'Strong' | 'Very Strong';
  checks: {
    length: boolean;
    upper: boolean;
    lower: boolean;
    number: boolean;
    special: boolean;
  };
}

export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const checks = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };

  const passed = Object.values(checks).filter(Boolean).length;
  const score = Math.min(4, Math.max(0, passed - 1));
  const labels: PasswordStrengthResult['label'][] = [
    'Very Weak',
    'Weak',
    'Fair',
    'Strong',
    'Very Strong',
  ];

  return { score, label: labels[score], checks };
}

export function generateSixDigitOtp(): string {
  const array = new Uint32Array(1);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(array);
    return String(100000 + (array[0] % 900000));
  }
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function validateUploadedFile(file: File): { valid: boolean; error?: string } {
  const allowedExtensions = ['.pdf', '.jpg', '.jpeg', '.png'];
  const lower = file.name.toLowerCase();
  const hasAllowedExt = allowedExtensions.some((ext) => lower.endsWith(ext));
  if (!hasAllowedExt) {
    return { valid: false, error: `Blocked file "${file.name}": only PDF, JPG, JPEG, and PNG are permitted.` };
  }
  const maxBytes = 25 * 1024 * 1024;
  if (file.size > maxBytes) {
    return { valid: false, error: `Blocked file "${file.name}": exceeds 25 MB upload limit.` };
  }
  return { valid: true };
}

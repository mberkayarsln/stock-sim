const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_PATTERN.test(email.trim());
}

export function passwordRules(password: string) {
  return {
    length: password.length >= 8,
    digit: /\d/.test(password),
    upper: /[A-ZÇĞİÖŞÜ]/.test(password),
  };
}

export function isStrongPassword(password: string): boolean {
  return Object.values(passwordRules(password)).every(Boolean);
}

const LETTERS = "A-Za-zÀ-ÖØ-öø-ɏ";
const NAME_PATTERN = new RegExp(`^[${LETTERS}]+(?:[ '’.-][${LETTERS}]+)*\\.?$`);
export const NAME_MAX_LENGTH = 50;

export function nameError(name: string): 'required' | 'invalid' | 'tooLong' | null {
  const value = name.trim().replace(/\s+/g, ' ');
  if (!value) return 'required';
  if (value.length > NAME_MAX_LENGTH) return 'tooLong';
  return NAME_PATTERN.test(value) ? null : 'invalid';
}

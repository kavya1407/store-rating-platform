const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UPPERCASE_REGEX = /[A-Z]/;
const SPECIAL_CHAR_REGEX = /[^A-Za-z0-9]/;

export function validateName(name: string): string | null {
  const trimmed = name.trim();
  if (trimmed.length < 20) {
    return 'Name must be at least 20 characters';
  }
  if (trimmed.length > 60) {
    return 'Name must not exceed 60 characters';
  }
  return null;
}

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) {
    return 'Email is required';
  }
  if (!EMAIL_REGEX.test(trimmed)) {
    return 'Please enter a valid email address';
  }
  return null;
}

export function validateAddress(address: string): string | null {
  const trimmed = address.trim();
  if (!trimmed) {
    return 'Address is required';
  }
  if (trimmed.length > 400) {
    return 'Address must not exceed 400 characters';
  }
  return null;
}

export function validatePassword(password: string): string | null {
  if (password.length < 8 || password.length > 16) {
    return 'Password must be between 8 and 16 characters';
  }
  if (!UPPERCASE_REGEX.test(password)) {
    return 'Password must include at least one uppercase letter';
  }
  if (!SPECIAL_CHAR_REGEX.test(password)) {
    return 'Password must include at least one special character';
  }
  return null;
}

export function getPasswordChecklist(password: string) {
  return {
    lengthValid: password.length >= 8 && password.length <= 16,
    hasUppercase: UPPERCASE_REGEX.test(password),
    hasSpecial: SPECIAL_CHAR_REGEX.test(password),
  };
}

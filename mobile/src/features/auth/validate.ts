export const emailError = (email: string) =>
  /^\S+@\S+\.\S+$/.test(email.trim()) ? undefined : 'Enter a valid email address';

export const passwordError = (password: string) =>
  password.length >= 8 ? undefined : 'Use at least 8 characters';

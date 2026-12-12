export const PHONE_REGEX = /^(?:\+62|62|0)8[1-9][0-9]{6,11}$/;

export function normalizePhone(phone: string) {
  const compact = phone.replace(/[\s().-]/g, "");

  if (compact.startsWith("+62")) return `62${compact.slice(3)}`;
  if (compact.startsWith("62")) return compact;
  if (compact.startsWith("0")) return `62${compact.slice(1)}`;
  return compact;
}

export function isValidPhone(phone: string) {
  return PHONE_REGEX.test(phone.replace(/[\s().-]/g, ""));
}

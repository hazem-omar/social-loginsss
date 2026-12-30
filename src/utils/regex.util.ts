/**
 * Escapes all regex special characters so user input is matched literally.
 * Example: "a.b*" -> "a\.b\*"
 */
export const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

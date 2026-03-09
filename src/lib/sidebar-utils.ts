export function getInitials(name?: string, email?: string): string {
  if (name && name.trim().length > 0) {
    const words = name.trim().split(/\s+/);
    if (words.length === 1) {
      return (words[0]?.[0] ?? "?").toUpperCase();
    }
    const first = words[0]?.[0] ?? "";
    const last = words[words.length - 1]?.[0] ?? "";
    return (first + last).toUpperCase();
  }

  if (email && email.length > 0) {
    return (email[0] ?? "?").toUpperCase();
  }

  return "?";
}

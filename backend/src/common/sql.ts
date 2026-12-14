/** Escape karakter wildcard LIKE (% dan _) agar input pencarian diperlakukan sebagai teks biasa. */
export function likeContains(value: string): string {
  return `%${value.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

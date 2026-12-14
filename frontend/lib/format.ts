const dateFmt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const dayFmt = new Intl.DateTimeFormat('id-ID', { weekday: 'long', timeZone: 'UTC' });

/** "2026-03-15" → "15 Mar 2026" (tanpa pergeseran zona waktu). */
export function formatDate(value: string): string {
  return dateFmt.format(new Date(`${value}T00:00:00Z`));
}

export function formatWeekday(value: string): string {
  return dayFmt.format(new Date(`${value}T00:00:00Z`));
}

/** Tanggal hari ini dalam format YYYY-MM-DD menurut zona waktu lokal browser. */
export function todayLocal(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

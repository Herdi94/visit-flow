/**
 * Klien API tipis di atas fetch. Semua request lewat /api (di-proxy Next.js ke NestJS),
 * cookie sesi httpOnly dikirim otomatis oleh browser.
 */
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly fieldErrors: Record<string, string> = {},
  ) {
    super(message);
  }
}

const FRIENDLY: Record<number, string> = {
  403: 'Anda tidak memiliki akses untuk tindakan ini.',
  404: 'Data tidak ditemukan.',
  429: 'Terlalu banyak percobaan. Coba lagi beberapa saat lagi.',
  500: 'Terjadi kesalahan di server. Coba lagi beberapa saat lagi.',
};

export async function api<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, headers, ...rest } = init;
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      ...rest,
      credentials: 'same-origin',
      headers: { ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers },
      body: json !== undefined ? JSON.stringify(json) : rest.body,
    });
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err;
    throw new ApiError('Tidak dapat terhubung ke server. Pastikan backend berjalan lalu coba lagi.', 0);
  }

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    // Sesi habis: kembali ke halaman login (kecuali sedang di halaman login itu sendiri).
    if (res.status === 401 && !path.startsWith('/auth/login') && typeof window !== 'undefined') {
      window.location.href = '/login?expired=1';
    }
    const message =
      (typeof body.message === 'string' && body.message) ||
      FRIENDLY[res.status] ||
      (res.status >= 500 ? FRIENDLY[500] : 'Permintaan gagal diproses.');
    throw new ApiError(message, res.status, body.errors ?? {});
  }
  return body as T;
}

export function toQuery(params: Record<string, string>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) qs.set(k, v);
  const s = qs.toString();
  return s ? `?${s}` : '';
}

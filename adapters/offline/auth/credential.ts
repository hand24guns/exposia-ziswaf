// Parameter disimpan bersama hasil derivasi agar versi berikutnya bisa mengenalinya.
// Tabel kredensial bersifat lokal dan tidak termasuk data cadangan JSON.
export async function deriveCredential(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const algorithm = 'PBKDF2'
  const hash = 'SHA-256'
  const iterations = 600_000
  const bytes = new TextEncoder().encode(password)
  try {
    const key = await crypto.subtle.importKey('raw', bytes, algorithm, false, ['deriveBits'])
    const bits = await crypto.subtle.deriveBits(
      { name: algorithm, salt, hash, iterations },
      key,
      256,
    )
    return { algorithm, hash, iterations, salt, verifier: new Uint8Array(bits) }
  } finally {
    bytes.fill(0)
  }
}

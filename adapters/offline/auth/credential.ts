// Hanya format kredensial yang dibuat pada 3.4 yang didukung.
// Jangan memakai parameter derivasi yang belum diperiksa dari IndexedDB.
const parameters = { algorithm: 'PBKDF2', hash: 'SHA-256', iterations: 600_000 } as const
const saltSize = 16
const verifierSize = 32

async function deriveVerifier(password: string, salt: Uint8Array<ArrayBuffer>) {
  const { algorithm, hash, iterations } = parameters
  const bytes = new TextEncoder().encode(password)
  try {
    const key = await crypto.subtle.importKey('raw', bytes, algorithm, false, ['deriveBits'])
    const bits = await crypto.subtle.deriveBits(
      { name: algorithm, salt, hash, iterations },
      key,
      verifierSize * 8,
    )
    return new Uint8Array(bits)
  } finally {
    bytes.fill(0)
  }
}

export async function deriveCredential(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(saltSize))
  return { ...parameters, salt, verifier: await deriveVerifier(password, salt) }
}

export type Credential = Awaited<ReturnType<typeof deriveCredential>>

export function validCredential(record: unknown): record is Credential {
  if (!record || typeof record !== 'object') return false
  const value = record as Partial<Credential>
  return (
    value.algorithm === parameters.algorithm &&
    value.hash === parameters.hash &&
    value.iterations === parameters.iterations &&
    value.salt instanceof Uint8Array &&
    value.salt.byteLength === saltSize &&
    value.verifier instanceof Uint8Array &&
    value.verifier.byteLength === verifierSize
  )
}

function equalBytes(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false
  let difference = 0
  for (let i = 0; i < a.length; i++) difference |= a[i]! ^ b[i]!
  return difference === 0
}

export function sameCredential(a: Credential, b: Credential) {
  return equalBytes(a.salt, b.salt) && equalBytes(a.verifier, b.verifier)
}

export async function verifyPassword(password: string, credential: Credential | undefined) {
  // Akun tidak dikenal dan nonaktif tetap menjalani satu derivasi dengan biaya yang sama.
  const salt = credential?.salt ?? crypto.getRandomValues(new Uint8Array(saltSize))
  const result = await deriveVerifier(password, salt)
  try {
    return !!credential && equalBytes(result, credential.verifier)
  } finally {
    result.fill(0)
  }
}

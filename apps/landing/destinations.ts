const production = {
  offline: 'https://amilin-off.exposia.web.id',
  online: 'https://amilin-on.exposia.web.id',
}

function previewOrigin(value: string | undefined) {
  if (!value || !URL.canParse(value)) throw new Error('Lengkapi kedua origin pratinjau.')
  const url = new URL(value)
  if (
    url.protocol !== 'https:' ||
    value.replace(/\/$/, '') !== url.origin ||
    [production.offline, production.online, 'https://amilin.exposia.web.id'].includes(url.origin)
  ) {
    throw new Error('Gunakan origin HTTPS pratinjau tanpa path, kredensial, atau domain produksi.')
  }
  return url.origin
}

// Tujuan login selalu /login pada origin landing yang sedang dibuka.
export function editionOrigins(mode: string, env: Record<string, string>) {
  switch (mode) {
    case 'development':
      return { offline: 'http://localhost:4174', online: 'http://localhost:4175' }
    case 'production':
      return production
    case 'preview': {
      const offline = previewOrigin(env.PREVIEW_OFFLINE_ORIGIN)
      const online = previewOrigin(env.PREVIEW_ONLINE_ORIGIN)
      if (offline === online) throw new Error('Kedua edisi harus memakai origin berbeda.')
      return { offline, online }
    }
    default:
      throw new Error('Mode landing tidak dikenal.')
  }
}

import { describe, expect, it } from 'vitest'
import { editionOrigins } from './destinations'

describe('tujuan navigasi landing', () => {
  const preview = {
    PREVIEW_OFFLINE_ORIGIN: 'https://off.example.test/',
    PREVIEW_ONLINE_ORIGIN: 'https://on.example.test',
  }

  it('memisahkan lokal dan produksi walaupun ada variabel pratinjau', () => {
    expect(editionOrigins('development', preview)).toEqual({
      offline: 'http://localhost:4174',
      online: 'http://localhost:4175',
    })
    expect(editionOrigins('production', preview)).toEqual({
      offline: 'https://amilin-off.exposia.web.id',
      online: 'https://amilin-on.exposia.web.id',
    })
  })

  it('menggunakan kedua origin HTTPS khusus pratinjau', () => {
    expect(editionOrigins('preview', preview)).toEqual({
      offline: 'https://off.example.test',
      online: 'https://on.example.test',
    })
  })

  it.each([
    '',
    'http://off.example.test',
    'https://off.example.test/path',
    'https://on.example.test',
    'https://amilin-on.exposia.web.id',
    'https://amilin-off.exposia.web.id/',
    'https://amilin.exposia.web.id',
  ])('menolak origin pratinjau yang keliru (%s)', (value) => {
    expect(() => editionOrigins('preview', { ...preview, PREVIEW_OFFLINE_ORIGIN: value })).toThrow()
  })

  it('menghentikan build jika lingkungan tidak jelas', () => {
    expect(() => editionOrigins('preview', {})).toThrow()
    expect(() => editionOrigins('staging', {})).toThrow()
  })
})

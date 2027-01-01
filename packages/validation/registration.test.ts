import { expect, it } from 'vitest'
import { registrationSchema } from './registration'

const example = {
  organizationName: ' Masjid Al Ikhlas ',
  address: ' Jl. Merpati 12 ',
  fullName: ' Panitia Contoh ',
  username: ' Amil.01 ',
  password: 'Aa1234',
  confirmation: 'Aa1234',
}

it('menerima enam karakter dan merapikan identitas tanpa mewajibkan telepon', () => {
  expect(registrationSchema.parse(example)).toEqual({
    ...example,
    organizationName: 'Masjid Al Ikhlas',
    address: 'Jl. Merpati 12',
    fullName: 'Panitia Contoh',
    username: 'Amil.01',
  })
})

it.each(['Kecil1!', 'Bisa#2', 'Aa1!💡💡', ' Ada 2 ', 'Kata sandi Panjang 123'])(
  'menerima simbol dan mempertahankan kata sandi %s',
  (password) => {
    const form = { ...example, password, confirmation: password, phone: '+62 812-3456-7890' }
    expect(registrationSchema.parse(form).password).toBe(password)
  },
)

it.each(['Aa123', 'abcdef1', 'ABCDEF1', 'TanpaAngka!', 'Aa1💡💡', '123456', ''])(
  'menolak kata sandi yang tidak memenuhi syarat (%s)',
  (password) => {
    expect(
      registrationSchema.safeParse({ ...example, password, confirmation: password }).success,
    ).toBe(false)
  },
)

it.each([
  { organizationName: '  ' },
  { address: '  ' },
  { phone: 'hubungi pengurus' },
  { phone: '++' },
  { fullName: '' },
  { username: '  ' },
  { username: 'dua kata' },
  { confirmation: 'aa1234' },
  { confirmation: 'Aa1234 ' },
  { role: 'Admin' },
])('menolak data tidak valid atau penggantian peran %j', (patch) => {
  expect(registrationSchema.safeParse({ ...example, ...patch }).success).toBe(false)
})

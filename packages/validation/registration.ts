import { z } from 'zod'

const required = (message: string) => z.string().trim().min(1, message)

const phone = z
  .string()
  .trim()
  .refine(
    (value) => !value || (/^\+?[\d ().-]+$/.test(value) && /\d/.test(value)),
    'Masukkan nomor telepon atau WhatsApp, misalnya 0812 3456 7890.',
  )
  .optional()

export const passwordHint = 'Minimal 6 karakter dengan huruf besar, huruf kecil, dan angka.'

export const registrationSchema = z
  .strictObject({
    organizationName: required('Isi nama masjid atau lembaga.'),
    address: required('Isi alamat masjid atau lembaga.'),
    phone,
    fullName: required('Isi nama lengkap Superadmin.'),
    username: required('Isi username.')
      .normalize()
      .regex(/^\S+$/u, 'Gunakan username tanpa spasi.'),
    // Jangan potong spasi, mengubah kapitalisasi atau membatasi simbol dalam kata sandi.
    password: z
      .string()
      .refine(
        (value) =>
          Array.from(value).length >= 6 &&
          /\p{Lu}/u.test(value) &&
          /\p{Ll}/u.test(value) &&
          /\p{Nd}/u.test(value),
        passwordHint,
      ),
    confirmation: z.string().min(1, 'Masukkan kembali kata sandi.'),
  })
  .refine((input) => input.password === input.confirmation, {
    path: ['confirmation'],
    message: 'Konfirmasi kata sandi belum cocok.',
  })

export type RegistrationForm = z.input<typeof registrationSchema>

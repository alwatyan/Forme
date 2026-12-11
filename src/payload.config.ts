import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { vercelBlobStorage } from '@payloadcms/storage-vercel-blob'
import { ar } from '@payloadcms/translations/languages/ar'
import { en } from '@payloadcms/translations/languages/en'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Categories } from './collections/Categories'
import { Media } from './collections/Media'
import { Orders } from './collections/Orders'
import { PreOrders } from './collections/PreOrders'
import { Products } from './collections/Products'
import { Subscribers } from './collections/Subscribers'
import { Users } from './collections/Users'
import { Homepage } from './globals/Homepage'
import { Settings } from './globals/Settings'
import { migrations } from './migrations'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  serverURL: process.env.NEXT_PUBLIC_SERVER_URL || '',
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    meta: {
      titleSuffix: ' — Sienna',
    },
  },
  collections: [Products, Categories, Orders, PreOrders, Subscribers, Media, Users],
  globals: [Homepage, Settings],
  localization: {
    locales: [
      { code: 'en', label: 'English' },
      { code: 'ar', label: 'العربية', rtl: true },
    ],
    defaultLocale: 'en',
    fallback: true,
  },
  i18n: {
    supportedLanguages: { en, ar },
    fallbackLanguage: 'en',
  },
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: sqliteAdapter({
    client: {
      // Turso connected through the Vercel integration sets DATABASE_TURSO_* variables.
      url:
        process.env.DATABASE_URL ||
        process.env.DATABASE_TURSO_DATABASE_URL ||
        process.env.TURSO_DATABASE_URL ||
        '',
      authToken:
        process.env.DATABASE_AUTH_TOKEN ||
        process.env.DATABASE_TURSO_AUTH_TOKEN ||
        process.env.TURSO_AUTH_TOKEN,
    },
    prodMigrations: migrations,
  }),
  sharp,
  plugins: [
    // Product pictures go to Vercel Blob when deployed there; otherwise they are stored on disk in /media.
    vercelBlobStorage({
      enabled: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
      collections: { media: true },
      token: process.env.BLOB_READ_WRITE_TOKEN,
    }),
  ],
})

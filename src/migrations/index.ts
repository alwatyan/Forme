import * as migration_20261018_115606_initial from './20261018_115606_initial'
import * as migration_20261116_160056_vercel_blob from './20261116_160056_vercel_blob'
import * as migration_20261116_171819_product_subtitle from './20261116_171819_product_subtitle'
import * as migration_20261116_180000_sienna_spelling from './20261116_180000_sienna_spelling'
import * as migration_20261201_115656_product_order from './20261201_115656_product_order'
import * as migration_20261201_131800_product_position from './20261201_131800_product_position'
import * as migration_20261211_182149_pre_orders from './20261211_182149_pre_orders'
import * as migration_20261211_183214_pre_orders_setting from './20261211_183214_pre_orders_setting'

export const migrations = [
  {
    up: migration_20261018_115606_initial.up,
    down: migration_20261018_115606_initial.down,
    name: '20261018_115606_initial',
  },
  {
    up: migration_20261116_160056_vercel_blob.up,
    down: migration_20261116_160056_vercel_blob.down,
    name: '20261116_160056_vercel_blob',
  },
  {
    up: migration_20261116_171819_product_subtitle.up,
    down: migration_20261116_171819_product_subtitle.down,
    name: '20261116_171819_product_subtitle',
  },
  {
    up: migration_20261116_180000_sienna_spelling.up,
    down: migration_20261116_180000_sienna_spelling.down,
    name: '20261116_180000_sienna_spelling',
  },
  {
    up: migration_20261201_115656_product_order.up,
    down: migration_20261201_115656_product_order.down,
    name: '20261201_115656_product_order',
  },
  {
    up: migration_20261201_131800_product_position.up,
    down: migration_20261201_131800_product_position.down,
    name: '20261201_131800_product_position',
  },
  {
    up: migration_20261211_182149_pre_orders.up,
    down: migration_20261211_182149_pre_orders.down,
    name: '20261211_182149_pre_orders',
  },
  {
    up: migration_20261211_183214_pre_orders_setting.up,
    down: migration_20261211_183214_pre_orders_setting.down,
    name: '20261211_183214_pre_orders_setting',
  },
]

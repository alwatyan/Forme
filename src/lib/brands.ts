export const BRANDS = ['forme', 'sienna'] as const
export type Brand = (typeof BRANDS)[number]

/**
 * Brands taken off the storefront for now. Their products, categories and photos stay in the
 * admin untouched; the shop just stops showing them (menus, home page, search, brand and
 * product pages). To bring a brand back, remove it from this list and redeploy.
 */
export const HIDDEN_BRANDS: readonly Brand[] = ['forme']

export const VISIBLE_BRANDS: readonly Brand[] = BRANDS.filter((b) => !HIDDEN_BRANDS.includes(b))

export function isVisibleBrand(value: unknown): value is Brand {
  return typeof value === 'string' && isBrand(value) && !HIDDEN_BRANDS.includes(value)
}

export const brandOptions = [
  { label: 'Formé — Activewear', value: 'forme' },
  { label: 'Sienna — Darra’a (دراعات)', value: 'sienna' },
]

export const brandNames: Record<Brand, string> = {
  forme: 'Formé',
  sienna: 'Sienna',
}

export function isBrand(value: string): value is Brand {
  return (BRANDS as readonly string[]).includes(value)
}

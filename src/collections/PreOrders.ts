import type { CollectionConfig } from 'payload'

const staffOnly = ({ req: { user } }: { req: { user: unknown } }) => Boolean(user)

/** Pre-order requests customers send from a sold-out product. No payment is taken; Joa follows up on WhatsApp. */
export const PreOrders: CollectionConfig = {
  slug: 'pre-orders',
  labels: { singular: 'Pre-order request', plural: 'Pre-order requests' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'phone', 'productName', 'size', 'status', 'createdAt'],
    group: 'Shop',
    description:
      'Customers who asked for a sold-out piece. Contact them on WhatsApp, then update the status.',
  },
  defaultSort: '-createdAt',
  // Requests are created by the website on the server; only staff can see or change them.
  access: {
    create: staffOnly,
    read: staffOnly,
    update: staffOnly,
    delete: staffOnly,
  },
  fields: [
    { name: 'name', label: 'Full name', type: 'text', required: true },
    { name: 'phone', label: 'Phone (WhatsApp)', type: 'text', required: true },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'new',
      index: true,
      options: [
        { label: 'New', value: 'new' },
        { label: 'Contacted', value: 'contacted' },
        { label: 'Confirmed', value: 'confirmed' },
        { label: 'Cancelled', value: 'cancelled' },
      ],
    },
    { name: 'product', type: 'relationship', relationTo: 'products' },
    { name: 'productName', label: 'Product', type: 'text', admin: { readOnly: true } },
    { name: 'size', type: 'text', admin: { readOnly: true } },
    { name: 'locale', label: 'Language', type: 'text', admin: { readOnly: true } },
  ],
}

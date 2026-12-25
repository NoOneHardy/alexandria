import * as z from 'zod'

/** Where the browser goes back to once a Connect Request is answered. */
export const connectReturnAddressSchema = z.object({
  /** `device` is a page on the person's own device, `app` an app's own link. */
  kind: z.enum(['website', 'device', 'app']),
  /** The host of a website or device, or an app's link without its query. */
  address: z.string(),
  /**
   * The part of a website's host that someone registered, found with the
   * Public Suffix List: `example.co.uk` of `agents.example.co.uk`. Null when
   * there is none, as for an IP address.
   */
  mainDomain: z.string().nullable()
})

export type ConnectReturnAddress = z.infer<typeof connectReturnAddressSchema>

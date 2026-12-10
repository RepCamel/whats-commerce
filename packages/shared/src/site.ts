import {z} from 'zod';
import {Credentials} from './auth';

export const RESERVATION_POLICIES = ['off', 'everyone', 'approved'] as const;
export const ReservationPolicy = z.enum(RESERVATION_POLICIES);
export type ReservationPolicy = z.infer<typeof ReservationPolicy>;

export const HOLD_MINUTES = [10, 15, 30, 60, 240, 1440] as const;

export const SiteSettings = z.object({
  name: z.string().trim().min(1, 'Give your store a name.').max(60),
  tagline: z.string().trim().max(140).default(''),
  whatsapp: z
    .string()
    .transform(s => s.replace(/\D/g, ''))
    .pipe(z.string().min(7, 'Enter the full WhatsApp number, including the country code.').max(15, 'That number is too long.')),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, 'Use a three-letter currency code, like USD.'),
  registration: z.boolean().default(true),
  reservations: ReservationPolicy.default('off'),
  holdMinutes: z.number().int().min(5).max(10_080).default(10),
});
export type SiteSettings = z.infer<typeof SiteSettings>;
export type SiteSettingsInput = z.input<typeof SiteSettings>;

export const InstallRequest = z.object({site: SiteSettings, admin: Credentials});
export type InstallRequest = z.input<typeof InstallRequest>;

export type Site = {installed: false} | ({installed: true} & SiteSettings);

export const CURRENCIES = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'CNY', 'HKD', 'SGD', 'AED', 'JPY'] as const;
export type InstallData = z.output<typeof InstallRequest>;

/**
 * Organisation facts used across the site. Values set to null are not yet supplied by ACJR
 * and are rendered as "to be published shortly" — never replace them with invented data.
 */
/** The contact form is live only when the build sets PUBLIC_CONTACT_FORM=on (see README). */
const formOn = (import.meta.env?.PUBLIC_CONTACT_FORM as string | undefined) === 'on';

export const site = {
  legalName: 'African Center for Justice Rights',
  acronym: 'ACJR',
  nameFr: 'Centre Africain pour les Droits de la Justice',
  acronymFr: 'CADJ',
  nameAr: 'المركز الافريقي للحقوق والعدالة',
  rna: 'W751274196',
  foundingDate: '2024-04-25',
  statutesDate: '2026-09-17',
  city: 'Paris',
  country: 'France',
  /** Publishable postal address (registered office or domiciliation), required by LCEN art. 1-1 I (formerly art. 6 III). */
  postalAddress: null as string | null,
  email: 'contact@acjr.org' as string | null,
  phone: null as string | null,
  /** Official accounts, shown in the footer and as schema.org sameAs. */
  social: [{ name: 'X', handle: '@acjr_paris', url: 'https://x.com/acjr_paris' }] as { name: string; handle: string; url: string }[],
  /** Where the safety "Leave this site" button goes: a neutral, widely used page. */
  quickExitUrl: 'https://www.google.com/',
  /** Hosting provider for the legal notice (LCEN). Address from vercel.com/legal/privacy-policy. */
  host: {
    name: 'Vercel Inc.',
    address: '440 N Barranca Avenue #4133, Covina, CA 91723',
    /** Not published by Vercel; to be confirmed before launch. */
    phone: null as string | null,
    url: 'vercel.com',
  },
  /** Same-site relay (api/contact.mjs) that sends through ACJR's Zoho Mail; null keeps the form disabled. */
  formEndpoint: formOn ? '/api/contact' : null,
};

/** Shown where a legally required detail has not yet been supplied by ACJR. */
export const pendingText = {
  fr: 'à communiquer prochainement',
  en: 'to be published shortly',
  ar: 'يُعلَن عنه قريباً',
} as const;

/** Wraps Latin-script text in Unicode isolates so it keeps its order inside Arabic sentences. */
export const isolate = (text: string) => `⁨${text}⁩`;

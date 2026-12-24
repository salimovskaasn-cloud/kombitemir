/**
 * Kombi Təmiri — site configuration.
 * Edit this file to change the phone number, WhatsApp number, brand or canonical domain.
 */
window.SITE_CONFIG = Object.freeze({
  brand: "Kombi Təmiri",
  /** Canonical production URL (no trailing slash). Replace before deploying to your own domain. */
  siteUrl: "https://salimovskaasn-cloud.github.io/kombitemir",
  /** Shown on the page and used inside WhatsApp / SEO messages. */
  phoneDisplay: "+994 77 584 03 43",
  /** Used for tel: links (E.164 format). */
  phoneHref: "tel:+994775840343",
  /** WhatsApp number in international format without "+" or spaces (used for wa.me links). */
  whatsappNumber: "994775840343",
  defaultLanguage: "az",
  languages: ["az", "ru", "en"]
});

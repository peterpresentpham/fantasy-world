import { EN_MESSAGES } from 'src/configs/i18n/en';
import { VI_MESSAGES } from 'src/configs/i18n/vi';
import { TLocale, TMessages } from 'src/types/i18n';

const MESSAGES: Record<TLocale, TMessages> = { en: EN_MESSAGES, vi: VI_MESSAGES };

export function getMessages(locale: TLocale): TMessages {
  return MESSAGES[locale];
}

export function isLocale(value: unknown): value is TLocale {
  return value === 'en' || value === 'vi';
}

/** Vietnamese when the browser's first language is Vietnamese, English otherwise. */
export function detectLocale(languages: readonly string[]): TLocale {
  return languages[0]?.toLowerCase().startsWith('vi') ? 'vi' : 'en';
}

/** Puts `params` into the `{name}` slots of a message; unknown slots stay as they are. */
export function fill(template: string, params: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (slot, key: string) =>
    key in params ? String(params[key]) : slot
  );
}

/** A number written the way the language writes it (1,234 in English, 1.234 in Vietnamese). */
export function formatNumber(value: number, locale: TLocale, options?: Intl.NumberFormatOptions) {
  return value.toLocaleString(locale === 'vi' ? 'vi-VN' : 'en-US', options);
}

/** A number with exactly `digits` decimals, written the way the language writes it. */
export function formatDecimal(value: number, digits: number, locale: TLocale) {
  return formatNumber(value, locale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

/** Makes a name safe to put into a message that is shown as HTML. */
export function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
}

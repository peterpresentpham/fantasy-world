import type { EN_MESSAGES } from 'src/configs/i18n/en';

export type TLocale = 'en' | 'vi';

/** Same shape as a message tree, with every text widened to `string`. */
type TWiden<T> = T extends string
  ? string
  : T extends (...args: infer A) => string
    ? (...args: A) => string
    : { readonly [K in keyof T]: TWiden<T[K]> };

/** Every text of the interface and of generated lore, for one language. */
export type TMessages = TWiden<typeof EN_MESSAGES>;

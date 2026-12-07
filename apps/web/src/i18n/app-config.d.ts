import type { Locale } from './config';
import type messages from './messages/ar.json';

// Gives `useLocale()` the `Locale` union and makes translation keys
// autocomplete from the Arabic catalog.
declare module 'next-intl' {
  interface AppConfig {
    Locale: Locale;
    Messages: typeof messages;
  }
}

import { EN_MESSAGES } from 'src/configs/i18n/en';
// Shown on the welcome screen. The actual key handling lives in services/utils/hotkeys.ts.
/** Shortcut list of the welcome screen; `keys: null` means the keys are words (`hotkeys.wheelKeys`). */
export const HOTKEY_HELP: readonly { keys: string | null; id: keyof typeof EN_MESSAGES.hotkeys }[] =
  [
    { keys: 'R', id: 'random' },
    { keys: '1 – 9', id: 'views' },
    { keys: '+  −  0', id: 'zoom' },
    { keys: 'T', id: 'route' },
    { keys: null, id: 'wheel' },
    { keys: 'Shift', id: 'shift' },
    { keys: 'Esc', id: 'escape' },
  ];

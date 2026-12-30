import { useEffect } from 'react';
import { keyClick } from '../lib/sound';
import { keyActivity, useDesk } from '../state/store';
import { rig } from '../scene/rig';
import type { ScreenId } from '../config/desk';

const NUM: Record<string, ScreenId> = { Digit1: 'work', Digit2: 'takes', Digit3: 'victus', Digit4: 'phone', Numpad1: 'work', Numpad2: 'takes', Numpad3: 'victus', Numpad4: 'phone' };

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);

/**
 * Global input: pointer → parallax, keys → the 3D keyboard, 1/2/3 to lean in,
 * Esc to come back, and the keyboard easter eggs.
 */
export function useDeskInput() {
  useEffect(() => {
    let buffer = '';

    const down = (e: KeyboardEvent) => {
      if (!keyActivity.pressed.get(e.code)) {
        keyActivity.pressed.set(e.code, performance.now());
        keyActivity.lastAny = performance.now();
        if (!e.repeat) keyClick();
      }
      const s = useDesk.getState();
      // The laptop OS (menus, games) claims keys it handles by calling preventDefault.
      if (e.defaultPrevented) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'Escape') {
        if (s.phase === 'intro') s.setPhase('overview');
        else s.back();
        return;
      }
      if (s.phase === 'intro' && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        s.setPhase('overview');
        return;
      }
      if (isTyping(e.target)) return;

      if (s.phase === 'overview') {
        s.discover('typed');
        const id = NUM[e.code];
        if (id) {
          e.preventDefault();
          s.focusScreen(id);
          return;
        }
      }
      if (/^Key[A-Z]$/.test(e.code)) {
        buffer = (buffer + e.code.slice(3).toLowerCase()).slice(-14);
        // Saying hi on the desk's own keyboard wakes him too.
        if (/(hi|hey|hello)priyanshu$/.test(buffer)) {
          window.dispatchEvent(new Event('pal:hi'));
          buffer = '';
        }
        if (buffer.endsWith('domtu')) {
          s.discover('domtu');
          s.wink();
          buffer = '';
        }
      }
    };
    const up = (e: KeyboardEvent) => keyActivity.pressed.set(e.code, 0);
    const blur = () => keyActivity.pressed.clear();
    const move = (e: PointerEvent) => {
      rig.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      rig.pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    };

    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
      window.removeEventListener('pointermove', move);
    };
  }, []);
}

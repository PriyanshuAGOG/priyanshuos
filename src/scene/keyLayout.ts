/**
 * Tenkeyless ANSI layout for the gaming keyboard. Each entry: KeyboardEvent.code,
 * legend, width in key units. `gap` entries are empty space.
 * Positions are computed once into a flat list.
 */
type K = [code: string, label: string, w?: number] | { gap: number };

const letters = (s: string) => s.split('').map((c): K => [`Key${c}`, c]);

const rows: K[][] = [
  [['Escape', 'esc'], { gap: 1 }, ['F1', 'F1'], ['F2', 'F2'], ['F3', 'F3'], ['F4', 'F4'], { gap: 0.5 }, ['F5', 'F5'], ['F6', 'F6'], ['F7', 'F7'], ['F8', 'F8'], { gap: 0.5 }, ['F9', 'F9'], ['F10', 'F10'], ['F11', 'F11'], ['F12', 'F12'], { gap: 0.25 }, ['PrintScreen', 'prt'], ['ScrollLock', 'scr'], ['Pause', 'pse']],
  [['Backquote', '`'], ...'1234567890'.split('').map((d): K => [`Digit${d}`, d]), ['Minus', '-'], ['Equal', '='], ['Backspace', '⌫', 2], { gap: 0.25 }, ['Insert', 'ins'], ['Home', 'home'], ['PageUp', 'pgup']],
  [['Tab', 'tab', 1.5], ...letters('QWERTYUIOP'), ['BracketLeft', '['], ['BracketRight', ']'], ['Backslash', '\\', 1.5], { gap: 0.25 }, ['Delete', 'del'], ['End', 'end'], ['PageDown', 'pgdn']],
  [['CapsLock', 'caps', 1.75], ...letters('ASDFGHJKL'), ['Semicolon', ';'], ['Quote', "'"], ['Enter', 'enter', 2.25]],
  [['ShiftLeft', 'shift', 2.25], ...letters('ZXCVBNM'), ['Comma', ','], ['Period', '.'], ['Slash', '/'], ['ShiftRight', 'shift', 2.75], { gap: 1.25 }, ['ArrowUp', '↑']],
  [['ControlLeft', 'ctrl', 1.25], ['MetaLeft', 'win', 1.25], ['AltLeft', 'alt', 1.25], ['Space', '', 6.25], ['AltRight', 'alt', 1.25], ['Fn', 'fn', 1.25], ['ContextMenu', 'menu', 1.25], ['ControlRight', 'ctrl', 1.25], { gap: 0.25 }, ['ArrowLeft', '←'], ['ArrowDown', '↓'], ['ArrowRight', '→']],
];

export interface KeyDef {
  code: string;
  label: string;
  /** Centre, in key units, from the top-left of the layout. */
  cx: number;
  cy: number;
  w: number;
  /** 0 = function row … 5 = bottom row (drives the sculpted keycap profile). */
  row: number;
}

export const LAYOUT_W = 18.25;
export const LAYOUT_H = 6.5;

export const keys: KeyDef[] = (() => {
  const out: KeyDef[] = [];
  rows.forEach((row, r) => {
    let x = 0;
    // A half-unit gap separates the function row from the rest.
    const y = r === 0 ? 0.5 : r + 1;
    for (const k of row) {
      if (!Array.isArray(k)) {
        x += k.gap;
        continue;
      }
      const [code, label, w = 1] = k;
      out.push({ code, label, cx: x + w / 2, cy: y, w, row: r });
      x += w;
    }
  });
  return out;
})();

export const keyIndex = new Map(keys.map((k, i) => [k.code, i]));

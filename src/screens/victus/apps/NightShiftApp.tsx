import { ALL_DISCOVERIES, useDesk } from '../../../state/store';

/** Hidden app: appears once the visitor finds the light switch. */
export function NightShiftApp() {
  const lightsOn = useDesk((s) => s.lightsOn);
  const toggle = useDesk((s) => s.toggleLights);
  const found = useDesk((s) => s.discoveries);
  return (
    <div className="nightshift">
      <p className="eyebrow">Hidden app</p>
      <h2>Night Shift</h2>
      <p>You found the switch on the LED strip. With the room lights off, only the screens and the keyboard backlight glow.</p>
      <button className="btn" onClick={toggle}>
        {lightsOn ? 'Lights off' : 'Lights back on'}
      </button>
      <p className="muted">
        Discoveries: {found.length} of {ALL_DISCOVERIES.length}
      </p>
    </div>
  );
}

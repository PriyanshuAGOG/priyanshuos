import { RGB_MODES, RGB_SWATCHES, RGB_ZONES, useRgb } from './rgb';

/** Shared lighting UI: used by the HUD panel and by Settings → Lighting on the laptop. */
export function LightingControls({ compact = false }: { compact?: boolean }) {
  const { mode, color, speed, brightness, zones, sign, set, toggleZone, setSign, reset } = useRgb();
  const usesColor = mode === 'static' || mode === 'breathing' || mode === 'reactive';
  const usesSpeed = mode !== 'static' && mode !== 'off';
  return (
    <div className={`lighting${compact ? ' compact' : ''}`}>
      <fieldset>
        <legend>Effect</legend>
        <div className="lt-modes">
          {RGB_MODES.map((m) => (
            <button key={m.id} aria-pressed={mode === m.id} onClick={() => set({ mode: m.id })}>
              <i className={`lt-prev lt-${m.id}`} aria-hidden />
              {m.label}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset disabled={!usesColor}>
        <legend>Colour</legend>
        <div className="lt-swatches">
          {RGB_SWATCHES.map((c) => (
            <button key={c} style={{ background: c }} aria-label={`Colour ${c}`} aria-pressed={color.toLowerCase() === c} onClick={() => set({ color: c })} />
          ))}
          <label className="lt-custom">
            <input type="color" value={color} onChange={(e) => set({ color: e.target.value })} aria-label="Custom colour" />
            Custom
          </label>
        </div>
      </fieldset>
      <div className="lt-sliders">
        <label>
          <span>Brightness</span>
          <input type="range" min={0} max={1} step={0.01} value={brightness} onChange={(e) => set({ brightness: +e.target.value })} />
        </label>
        <label className={usesSpeed ? '' : 'off'}>
          <span>Speed</span>
          <input type="range" min={0.2} max={3} step={0.05} value={speed} disabled={!usesSpeed} onChange={(e) => set({ speed: +e.target.value })} />
        </label>
      </div>
      <fieldset>
        <legend>Devices</legend>
        <div className="lt-zones">
          {RGB_ZONES.map((z) => (
            <label key={z.id}>
              <input type="checkbox" checked={zones[z.id]} onChange={() => toggleZone(z.id)} />
              {z.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Name sign</legend>
        <div className="lt-modes">
          <button aria-pressed={zones.sign && !sign.follow} onClick={() => setSign({ follow: false })}>
            <i className="lt-prev lt-static" style={{ background: sign.color }} aria-hidden />
            Own colour
          </button>
          <button aria-pressed={zones.sign && sign.follow} onClick={() => setSign({ follow: true })}>
            <i className="lt-prev lt-wave" aria-hidden />
            Desk effect
          </button>
          <button aria-pressed={!zones.sign} onClick={() => zones.sign && toggleZone('sign')}>
            <i className="lt-prev lt-off" aria-hidden />
            Off
          </button>
        </div>
        <div className="lt-swatches">
          {['#ffb238', ...RGB_SWATCHES].map((c) => (
            <button key={c} style={{ background: c }} aria-label={`Sign colour ${c}`} aria-pressed={!sign.follow && sign.color.toLowerCase() === c} onClick={() => setSign({ color: c, follow: false })} />
          ))}
          <label className="lt-custom">
            <input type="color" value={sign.color} onChange={(e) => setSign({ color: e.target.value, follow: false })} aria-label="Custom sign colour" />
            Custom
          </label>
        </div>
      </fieldset>
      <button className="lt-reset" onClick={reset}>
        Reset to default
      </button>
    </div>
  );
}

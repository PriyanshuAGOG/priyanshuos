import { useEffect, useState } from 'react';
import { profile } from '../content/profile';

const fmt = new Intl.DateTimeFormat('en-IN', { timeZone: profile.timeZone, hour: '2-digit', minute: '2-digit', hour12: false });
const dayFmt = new Intl.DateTimeFormat('en-IN', { timeZone: profile.timeZone, weekday: 'short', day: 'numeric', month: 'short' });

/** Current time in Jaipur (Asia/Kolkata), refreshed every 15 s. */
export function useJaipurClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(t);
  }, []);
  return { time: fmt.format(now), day: dayFmt.format(now) };
}

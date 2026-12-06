import type { IconName } from '../screens/victus/os/icons';

/**
 * Third-party browser pages that the desk can show full screen, like a game
 * running on the machine. They load inside a sandboxed frame: scripts run, but
 * pop-ups, new windows and redirects of this page are blocked. Ads drawn inside
 * the page itself cannot be removed from here.
 *
 * Only add pages whose owners allow it. Some sites refuse to be framed; the
 * player then offers to open them in a new tab instead.
 */
export interface WebGame {
  id: string;
  title: string;
  /** Shown in Start and on the desktop. */
  subtitle: string;
  url: string;
  icon: IconName;
  /** True once the page has been checked to load inside a frame. */
  verified: boolean;
}

export const webGames: WebGame[] = [
  {
    id: 'gta-vi',
    title: 'GTA VI',
    subtitle: 'Fan-made web page',
    url: 'https://grandtheftgta.com/',
    icon: 'sunsetvi',
    // Could not be loaded from the build environment (its network blocks the host).
    verified: false,
  },
];

export const webGameById = (id?: string) => webGames.find((g) => g.id === id) ?? webGames[0];

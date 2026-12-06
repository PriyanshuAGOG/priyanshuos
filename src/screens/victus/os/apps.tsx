import type { ComponentType } from 'react';
import { webGames } from '../../../content/webgames';
import { TakesApp } from '../../takes/TakesApp';
import { WorkApp } from '../../work/WorkApp';
import { AboutApp } from '../apps/AboutApp';
import { DomtuApp } from '../apps/DomtuApp';
import { ExperimentsApp } from '../apps/ExperimentsApp';
import { NightShiftApp } from '../apps/NightShiftApp';
import { PlaygroundApp } from '../apps/PlaygroundApp';
import { ChairClimb } from '../games/ChairClimb';
import { LightsOut } from '../games/LightsOut';
import { Mines } from '../games/Mines';
import { Browser } from './apps/Browser';
import { Calculator } from './apps/Calculator';
import { Explorer } from './apps/Explorer';
import { Mail } from './apps/Mail';
import { Notepad } from './apps/Notepad';
import { Paint } from './apps/Paint';
import { Photos } from './apps/Photos';
import { Settings } from './apps/Settings';
import { TaskManager } from './apps/TaskManager';
import { Terminal } from './apps/Terminal';
import type { AppProps } from './apps/types';
import type { IconName } from './icons';
import { WebGame } from './WebGame';
import type { AppId } from './osStore';

export interface AppDef {
  title: string;
  icon: IconName;
  Component: ComponentType<AppProps>;
  /** Default window size, as fractions of the desktop. */
  size: [number, number];
  /** Wrap in a padded, scrolling "document" body (for the older content apps). */
  doc?: boolean;
  kind: 'system' | 'app' | 'game';
  /** Content sizes itself to the window (container queries), like the monitors' apps. */
  contain?: boolean;
  /** Runs borderless over the whole display, taskbar included. */
  kiosk?: boolean;
}

const wrap = (C: ComponentType) => (() => <C />) as ComponentType<AppProps>;

export const APPS: Record<AppId, AppDef> = {
  explorer: { title: 'File Explorer', icon: 'folder', Component: Explorer, size: [0.62, 0.7], kind: 'system' },
  recycle: { title: 'Recycle Bin', icon: 'recycle', Component: Explorer, size: [0.5, 0.55], kind: 'system' },
  browser: { title: 'Browser', icon: 'browser', Component: Browser, size: [0.72, 0.78], kind: 'app' },
  notepad: { title: 'Notepad', icon: 'notepad', Component: Notepad, size: [0.5, 0.62], kind: 'app' },
  terminal: { title: 'Terminal', icon: 'terminal', Component: Terminal, size: [0.56, 0.6], kind: 'app' },
  settings: { title: 'Settings', icon: 'settings', Component: Settings, size: [0.66, 0.74], kind: 'system' },
  photos: { title: 'Photos', icon: 'photos', Component: Photos, size: [0.64, 0.72], kind: 'app' },
  calculator: { title: 'Calculator', icon: 'calculator', Component: wrap(Calculator), size: [0.26, 0.6], kind: 'app' },
  mail: { title: 'Mail', icon: 'mail', Component: wrap(Mail), size: [0.52, 0.66], kind: 'app' },
  domtu: { title: 'Domtu', icon: 'domtu', Component: wrap(DomtuApp), size: [0.62, 0.66], doc: true, kind: 'app' },
  about: { title: 'About Priyanshu', icon: 'person', Component: wrap(AboutApp), size: [0.6, 0.76], doc: true, kind: 'app' },
  experiments: { title: 'Experiments', icon: 'flask', Component: wrap(ExperimentsApp), size: [0.56, 0.7], doc: true, kind: 'app' },
  nightshift: { title: 'Night Shift', icon: 'moon', Component: wrap(NightShiftApp), size: [0.42, 0.5], doc: true, kind: 'app' },
  shipit: { title: 'Ship It', icon: 'shipit', Component: wrap(PlaygroundApp), size: [0.66, 0.62], doc: true, kind: 'game' },
  climb: { title: 'Chair Climb', icon: 'climb', Component: wrap(ChairClimb), size: [0.6, 0.86], kind: 'game' },
  lightsout: { title: 'Lights Out', icon: 'lightsout', Component: wrap(LightsOut), size: [0.62, 0.82], kind: 'game' },
  mines: { title: 'Mines', icon: 'mines', Component: wrap(Mines), size: [0.42, 0.68], kind: 'game' },
  projects: { title: 'Projects', icon: 'briefcase', Component: wrap(WorkApp), size: [0.8, 0.84], kind: 'app', contain: true },
  takes: { title: 'Takes', icon: 'pen', Component: wrap(TakesApp), size: [0.7, 0.84], kind: 'app', contain: true },
  taskmgr: { title: 'Task Manager', icon: 'gauge', Component: wrap(TaskManager), size: [0.56, 0.66], kind: 'system' },
  paint: { title: 'Paint', icon: 'paint', Component: wrap(Paint), size: [0.66, 0.72], kind: 'app' },
  webgame: { title: webGames[0]?.title ?? 'Web game', icon: webGames[0]?.icon ?? 'gamepad', Component: WebGame, size: [1, 1], kind: 'game', kiosk: true },
};

/** Desktop icons, top-to-bottom then left-to-right like Windows. */
export const DESKTOP: { app: AppId; label?: string; arg?: string; icon?: IconName }[] = [
  { app: 'recycle' },
  { app: 'projects' },
  { app: 'takes' },
  { app: 'explorer', label: 'This PC' },
  { app: 'browser' },
  { app: 'about', label: 'About me' },
  { app: 'domtu' },
  { app: 'terminal' },
  { app: 'shipit' },
  { app: 'climb' },
  { app: 'lightsout' },
  { app: 'mines' },
  { app: 'experiments' },
  { app: 'mail', label: 'Contact' },
  { app: 'paint' },
  ...webGames.map((g) => ({ app: 'webgame' as AppId, label: g.title, arg: g.id, icon: g.icon })),
];

export const PINNED_TASKBAR: AppId[] = ['explorer', 'projects', 'takes', 'browser', 'terminal', 'domtu', 'settings'];
export const PINNED_START: AppId[] = ['projects', 'takes', 'explorer', 'browser', 'about', 'domtu', 'mail', 'notepad', 'terminal', 'settings', 'photos', 'paint', 'calculator', 'taskmgr', 'experiments', 'shipit', 'climb', 'lightsout', 'mines', 'webgame'];

export const openApp = (launch: (a: AppId, arg?: string, size?: [number, number]) => void, app: AppId, arg?: string) => launch(app, arg, APPS[app].size);

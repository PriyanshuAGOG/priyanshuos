import { create } from 'zustand';
import type { Gesture, Mood } from './avatar/AvatarStage';

/** Something the visitor can tap: the agent never opens other sites or sends anything by itself. */
export interface Card {
  label: string;
  detail: string;
  href: string;
}

/**
 * How he is talking right now.
 *  - `local`: the built-in text brain. Works with no keys and no network.
 *  - `text`:  typed conversation with the ElevenLabs agent.
 *  - `voice`: live call with the ElevenLabs agent, in Priyanshu's cloned voice.
 */
export type Mode = 'local' | 'text' | 'voice';

interface PalState {
  mode: Mode;
  /** A session is being set up. */
  connecting: boolean;
  mood: Mood;
  /** Speech bubble. */
  caption: string;
  /** What the visitor last said or typed. */
  heard: string;
  cards: Card[];
  suggestions: string[];
  /** Folded away to a small button. */
  folded: boolean;
  micMuted: boolean;
  /** Listening for "Hi Priyanshu" through the browser's speech recognition. */
  wake: 'off' | 'on' | 'unsupported';
  /** Listening for one spoken question while there is no voice session. */
  ears: boolean;
  /** Bumped to play a gesture. */
  gesture: { name: Gesture; id: number } | null;
  /** The visitor has said, typed or tapped something. */
  met: boolean;
  touring: boolean;
  set: (p: Partial<Omit<PalState, 'set' | 'play'>>) => void;
  play: (name: Gesture) => void;
}

export const SUGGESTIONS = ['Walk me through your work', 'Who are you?', 'Explain a project', 'Your socials'];

export const usePal = create<PalState>((set) => ({
  mode: 'local',
  connecting: false,
  mood: 'idle',
  caption: '',
  heard: '',
  cards: [],
  suggestions: SUGGESTIONS,
  folded: false,
  micMuted: false,
  wake: 'off',
  ears: false,
  gesture: null,
  met: false,
  touring: false,
  set: (p) => set(p),
  play: (name) => set((s) => ({ gesture: { name, id: (s.gesture?.id ?? 0) + 1 } })),
}));

/** Which project, and which part of it, is open on the left monitor. Reported by WorkApp. */
export const useViewing = create<{ project: string | null; section: string | null }>(() => ({ project: null, section: null }));

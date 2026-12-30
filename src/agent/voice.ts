import type { TextConversation, VoiceConversation } from '@elevenlabs/client';
import type { AudioTap } from './avatar/AvatarStage';
import { describeView, runTool, toolNames } from './actions';

/**
 * Live sessions with the ElevenLabs agent. The browser never sees an API key:
 * /api/voice-token exchanges it for a short-lived credential on the server.
 */
export class NotConnected extends Error {}

export interface SessionEvents {
  onSay: (text: string) => void;
  onHeard: (text: string) => void;
  onMode: (m: 'speaking' | 'listening') => void;
  onTiming: (chars: string[], starts: number[], durations: number[]) => void;
  onInterrupted: () => void;
  onTool: (name: string) => void;
  /** `reason` is set when the session ended for a reason worth telling the visitor. */
  onEnd: (reason: string | null) => void;
}

export interface Session {
  kind: 'voice' | 'text';
  send: (text: string) => void;
  context: (text: string) => void;
  mute: (m: boolean) => void;
  end: () => Promise<void>;
  audio: AudioTap | null;
}

async function credential(kind: 'voice' | 'text'): Promise<string> {
  let r: Response;
  try {
    r = await fetch(`/api/voice-token?mode=${kind}`, { cache: 'no-store', headers: { Accept: 'application/json' } });
  } catch {
    throw new Error('offline');
  }
  if (r.status === 429) throw new Error('busy');
  // On a static host (or `npm run dev`) there is no server, so this comes back as a page or a 404.
  if (r.status === 404 || r.status === 503 || !r.headers.get('content-type')?.includes('json')) throw new NotConnected();
  const d = (await r.json().catch(() => ({}))) as { token?: string; signedUrl?: string };
  const c = kind === 'voice' ? d.token : d.signedUrl;
  if (!r.ok || !c) throw new Error('unavailable');
  return c;
}

export async function openSession(kind: 'voice' | 'text', ev: SessionEvents): Promise<Session> {
  const cred = await credential(kind);
  const { Conversation, stripAudioTags } = await import('@elevenlabs/client');

  const clientTools = Object.fromEntries(
    toolNames.map((name) => [
      name,
      async (args: Record<string, string>) => {
        ev.onTool(name);
        return runTool(name, args ?? {});
      },
    ]),
  );
  let ended = false;
  const common = {
    clientTools,
    dynamicVariables: { page_state: describeView(), local_time: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) },
    onMessage: (m: { message: string; role: 'user' | 'agent' }) => {
      const text = m.role === 'agent' ? stripAudioTags(m.message).trim() : m.message.trim();
      if (text) (m.role === 'agent' ? ev.onSay : ev.onHeard)(text);
    },
    onError: (message: string) => console.warn('[pal] session', message),
    onDisconnect: (d: { reason: 'error' | 'agent' | 'user' }) => {
      if (ended) return;
      ended = true;
      ev.onEnd(d.reason === 'error' ? 'The line dropped.' : null);
    },
  };

  let conv: VoiceConversation | TextConversation;
  let audio: AudioTap | null = null;
  if (kind === 'voice') {
    const v = await Conversation.startSession({
      ...common,
      textOnly: false,
      conversationToken: cred,
      connectionType: 'webrtc',
      onModeChange: ({ mode }) => ev.onMode(mode),
      onInterruption: () => ev.onInterrupted(),
      onAudioAlignment: (a) => ev.onTiming(a.chars, a.char_start_times_ms, a.char_durations_ms),
    });
    conv = v;
    audio = { volume: () => v.getOutputVolume(), spectrum: () => v.getOutputByteFrequencyData() };
  } else {
    conv = await Conversation.startSession({ ...common, textOnly: true, signedUrl: cred, connectionType: 'websocket', overrides: { agent: { firstMessage: '' }, conversation: { textOnly: true } } });
  }

  const safe = (fn: () => void) => {
    if (conv.isOpen()) fn();
  };
  return {
    kind,
    audio,
    send: (t) => safe(() => conv.sendUserMessage(t)),
    context: (t) => safe(() => conv.sendContextualUpdate(t)),
    mute: (m) => kind === 'voice' && safe(() => conv.setMicMuted(m)),
    end: async () => {
      if (ended) return;
      ended = true;
      await conv.endSession().catch(() => undefined);
    },
  };
}

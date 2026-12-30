#!/usr/bin/env node
/**
 * Creates (or updates) the voice agent in the ElevenLabs account whose key you give it.
 *
 *   ELEVENLABS_API_KEY=sk_… node agent/setup.mjs            create or update
 *   node agent/setup.mjs --dry-run                          print what would be sent, no network
 *
 * Optional: ELEVENLABS_VOICE_ID (when the account has several cloned voices),
 * ELEVENLABS_AGENT_ID (update this agent), ELEVENLABS_LLM, ELEVENLABS_TTS_MODEL.
 *
 * Run it again whenever src/content or agent/prompt.md changes. Needs Node 22.18 or newer.
 */
import { readFileSync } from 'node:fs';
import { knowledge } from './knowledge.mjs';

const NAME = 'Priyanshu — THE DESK';
const dry = process.argv.includes('--dry-run');
const key = process.env.ELEVENLABS_API_KEY;
const here = (p) => new URL(p, import.meta.url);

const tools = JSON.parse(readFileSync(here('../src/agent/tools.json'), 'utf8'));
const prompt = readFileSync(here('./prompt.md'), 'utf8').replace('<<KNOWLEDGE>>', () => knowledge());

const toolConfig = (t) => ({
  type: 'client',
  name: t.name,
  description: t.description,
  expects_response: true,
  // The camera takes a few seconds to travel between screens.
  response_timeout_secs: 20,
  parameters: { type: 'object', required: t.required, properties: t.properties },
});

const system = (name, params = {}) => ({ type: 'system', name, description: '', params: { system_tool_type: name, ...params } });

const agentBody = (voiceId, toolIds) => ({
  name: NAME,
  tags: ['portfolio', 'the-desk'],
  conversation_config: {
    agent: {
      language: 'en',
      first_message: 'Hey! I’m Priyanshu. Well, the AI version of him. Want the tour, or is there something you’re curious about?',
      dynamic_variables: { dynamic_variable_placeholders: { page_state: 'The visitor is looking at the whole desk.', local_time: 'unknown' } },
      prompt: {
        prompt,
        // Left out, ElevenLabs uses its own default, which is tuned for quick replies.
        ...(process.env.ELEVENLABS_LLM ? { llm: process.env.ELEVENLABS_LLM } : {}),
        temperature: 0.5,
        tool_ids: toolIds,
        built_in_tools: { end_call: system('end_call'), language_detection: system('language_detection') },
      },
    },
    language_presets: {
      hi: { overrides: { agent: { language: 'hi', first_message: 'नमस्ते! मैं प्रियांशु हूँ, मतलब उसका AI version. पूरा tour दूँ, या कुछ ख़ास जानना है?' } } },
    },
    asr: { keywords: ['Priyanshu', 'Restozio', 'Student.social', 'KeyTune', 'ArtDIY', 'Nirog Bhumi', 'Hackorizon', 'Air Pocket'] },
    tts: { voice_id: voiceId, model_id: process.env.ELEVENLABS_TTS_MODEL || 'eleven_v4_turbo', stability: 0.45, similarity_boost: 0.85 },
    turn: { turn_timeout: 10, silence_end_call_timeout: 60, speculative_turn: true },
    conversation: { max_duration_seconds: 600 },
  },
  platform_settings: {
    // Only a credential from /api/voice-token can start a conversation.
    auth: { enable_auth: true },
    call_limits: { agent_concurrency_limit: 4, daily_limit: 150, bursting_enabled: false },
    overrides: { conversation_config_override: { agent: { first_message: true }, conversation: { text_only: true } } },
    privacy: { record_voice: false, retention_days: 30 },
  },
});

async function call(method, path, body) {
  const r = await fetch(`https://api.elevenlabs.io${path}`, {
    method,
    headers: { 'xi-api-key': key, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  const text = await r.text();
  if (!r.ok) throw new Error(`${method} ${path} → ${r.status}\n${text.slice(0, 1200)}`);
  return text ? JSON.parse(text) : {};
}

async function pickVoice() {
  if (process.env.ELEVENLABS_VOICE_ID) return process.env.ELEVENLABS_VOICE_ID;
  const { voices } = await call('GET', '/v1/voices');
  const mine = voices.filter((v) => v.category === 'cloned' || v.category === 'professional');
  const named = mine.filter((v) => /priyanshu/i.test(v.name));
  const pick = named.length === 1 ? named[0] : mine.length === 1 ? mine[0] : null;
  if (!pick) {
    const seen = mine.map((v) => `  ${v.voice_id}  ${v.name} (${v.category})`).join('\n');
    throw new Error(mine.length ? `Several cloned voices. Choose one with ELEVENLABS_VOICE_ID:\n${seen}` : 'This account has no cloned voice. Is this the key of the paid account?');
  }
  console.log(`Voice: ${pick.name} (${pick.category})`);
  return pick.voice_id;
}

async function main() {
  if (dry) return console.log(JSON.stringify({ tools: tools.map(toolConfig), agent: agentBody('<cloned voice>', ['<tool ids>']) }, null, 2));
  if (!key) throw new Error('Set ELEVENLABS_API_KEY (the paid account that holds the cloned voice).');

  const voice = await pickVoice();
  let id = process.env.ELEVENLABS_AGENT_ID;
  if (!id) id = (await call('GET', `/v1/convai/agents?page_size=100&search=${encodeURIComponent(NAME)}`)).agents?.find((a) => a.name === NAME)?.agent_id;

  // Update only the tools that already belong to this agent; never touch another agent's.
  const owned = new Map();
  if (id) {
    const current = await call('GET', `/v1/convai/agents/${id}`);
    for (const t of current.conversation_config?.agent?.prompt?.tool_ids ?? []) {
      const { tool_config } = await call('GET', `/v1/convai/tools/${t}`);
      if (tool_config?.type === 'client') owned.set(tool_config.name, t);
    }
  }
  const ids = [];
  for (const t of tools) {
    const have = owned.get(t.name);
    const body = { tool_config: toolConfig(t) };
    if (have) await call('PATCH', `/v1/convai/tools/${have}`, body);
    ids.push(have ?? (await call('POST', '/v1/convai/tools', body)).id);
  }
  console.log(`Tools: ${ids.length} ready`);

  if (id) await call('PATCH', `/v1/convai/agents/${id}`, agentBody(voice, ids));
  else id = (await call('POST', '/v1/convai/agents/create', agentBody(voice, ids))).agent_id;

  console.log(`Agent: ${id}\n\nNow set these on the site's host (Vercel → Settings → Environment Variables), then redeploy:\n  ELEVENLABS_AGENT_ID=${id}\n  ELEVENLABS_API_KEY=<the same key>`);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});

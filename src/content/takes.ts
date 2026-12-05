/**
 * Right monitor — TAKES.
 *
 * Priyanshu will supply the posts he wants featured. Until then every entry is a
 * PLACEHOLDER: the UI labels each one visibly as a sample so no visitor mistakes
 * it for something he wrote. To publish a real post, add an entry with
 * `placeholder: false` and real `body` paragraphs.
 */

export type TakeSection = 'takes' | 'linkedin' | 'articles' | 'notes' | 'learning';

export const takeSections: { id: TakeSection; label: string; empty: string }[] = [
  { id: 'takes', label: 'Takes', empty: 'Short opinions on building, operating and AI will live here.' },
  { id: 'linkedin', label: 'LinkedIn', empty: 'Selected LinkedIn posts, chosen by Priyanshu, will be featured here.' },
  { id: 'articles', label: 'Articles', empty: 'Longer pieces will be published here.' },
  { id: 'notes', label: 'Notes', empty: 'Working notes from the desk — small, frequent, unpolished.' },
  { id: 'learning', label: 'Learning', empty: 'What he is learning right now, and what it changed.' },
];

export interface Take {
  id: string;
  section: TakeSection;
  title: string;
  dek: string;
  date: string | null;
  readMinutes: number | null;
  body: string[];
  sourceUrl: string | null;
  placeholder: boolean;
}

const sampleBody = [
  'This is a sample layout, not a real post. It shows how a Take will read once Priyanshu publishes one: a clear headline, a one-line dek, and comfortable paragraphs at a reading measure of about sixty-five characters.',
  'Real posts will replace these samples. Nothing in this paragraph is an opinion, a claim or a quotation from Priyanshu.',
];

export const takes: Take[] = [
  { id: 'sample-1', section: 'takes', title: 'Sample Take — headline of a future post', dek: 'Placeholder dek: one sentence on what the post argues.', date: null, readMinutes: 2, body: sampleBody, sourceUrl: null, placeholder: true },
  { id: 'sample-2', section: 'linkedin', title: 'Sample LinkedIn feature — awaiting selection', dek: 'Placeholder: a featured LinkedIn post will appear with a link to the original.', date: null, readMinutes: 1, body: sampleBody, sourceUrl: null, placeholder: true },
  { id: 'sample-3', section: 'notes', title: 'Sample note — a short working note', dek: 'Placeholder for a small, frequent note from the desk.', date: null, readMinutes: 1, body: sampleBody, sourceUrl: null, placeholder: true },
];

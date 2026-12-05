import { experiments } from '../../../content/experiments';
import { loop, now, principles, profile, route, skills } from '../../../content/profile';
import { collections, projects } from '../../../content/projects';
import type { IconName } from './icons';
import type { AppId } from './osStore';

/**
 * The laptop's "disk": a virtual file system generated from the content files.
 * Nothing in it is invented — every file is a view of src/content/*.
 */
export interface FsNode {
  name: string;
  kind: 'folder' | 'file';
  icon: IconName;
  /** What opening it does. Folders open in Explorer by path. */
  open?: { app: AppId; arg?: string };
  meta?: string;
  children?: FsNode[];
}

export const documents: Record<string, string> = {
  'README.txt': [
    profile.name,
    profile.oneLiner,
    '',
    profile.intro,
    '',
    'THE ROUTE SO FAR',
    ...route.map((r) => `- ${r.title} (${r.when}): ${r.text}`),
    '',
    `Email: ${profile.email}`,
    `LinkedIn: ${profile.linkedin}`,
  ].join('\n'),
  'now.txt': [
    'NOW',
    '',
    `Building: ${now.building.join(', ')}`,
    `Learning: ${now.learning.join(', ')}`,
    `Avoiding: ${now.avoiding.join(', ')}`,
  ].join('\n'),
  'principles.txt': principles.map((p) => `${p.title}\n${p.text}`).join('\n\n'),
  'the-loop.txt': `${loop.join(' → ')}\n\nAI drafts and tests. Priyanshu decides what is true and what ships.`,
  'tools.txt': skills.map((s) => `${s.group}\n  ${s.items.join(', ')}`).join('\n\n'),
};

const projectLink = (id: string, name: string, kind: string): FsNode => ({
  name: `${name}.url`,
  kind: 'file',
  icon: 'link',
  meta: kind,
  open: { app: 'browser', arg: `desk://projects/${id}` },
});

export const root: FsNode = {
  name: 'This PC',
  kind: 'folder',
  icon: 'folder',
  children: [
    {
      name: 'Projects',
      kind: 'folder',
      icon: 'folder',
      meta: `${projects.length} projects`,
      children: [
        ...collections
          .filter((c) => c.id !== 'all' && projects.some((p) => p.collections.includes(c.id as never)))
          .map(
            (c): FsNode => ({
              name: c.label,
              kind: 'folder',
              icon: 'folder',
              children: projects.filter((p) => p.collections.includes(c.id as never)).map((p) => projectLink(p.id, p.name, p.kind)),
            }),
          ),
        ...projects.map((p) => projectLink(p.id, p.name, p.kind)),
      ],
    },
    {
      name: 'Pictures',
      kind: 'folder',
      icon: 'folder',
      children: projects
        .filter((p) => p.media.hero)
        .map((p): FsNode => ({ name: `${p.name}.webp`, kind: 'file', icon: 'image', meta: 'Screenshot of the live site', open: { app: 'photos', arg: p.id } })),
    },
    {
      name: 'Documents',
      kind: 'folder',
      icon: 'folder',
      children: Object.keys(documents).map((n): FsNode => ({ name: n, kind: 'file', icon: 'file', meta: 'Text document', open: { app: 'notepad', arg: n } })),
    },
    {
      name: 'Experiments',
      kind: 'folder',
      icon: 'folder',
      children: experiments.map((x): FsNode => ({ name: x.title, kind: 'file', icon: 'flask', meta: x.when, open: { app: 'experiments' } })),
    },
    {
      name: 'Games',
      kind: 'folder',
      icon: 'folder',
      children: [
        { name: 'Ship It', kind: 'file', icon: 'shipit', open: { app: 'shipit' }, meta: 'Game' },
        { name: 'Chair Climb', kind: 'file', icon: 'climb', open: { app: 'climb' }, meta: 'Game' },
        { name: 'Lights Out', kind: 'file', icon: 'lightsout', open: { app: 'lightsout' }, meta: 'Game' },
        { name: 'Mines', kind: 'file', icon: 'mines', open: { app: 'mines' }, meta: 'Game' },
      ],
    },
  ],
};

/** Things Priyanshu says he avoids (content/profile.ts → now.avoiding), filed in the Recycle Bin. */
export const recycled: FsNode[] = now.avoiding.map((a) => ({ name: a, kind: 'file', icon: 'file', meta: 'Deleted on purpose' }));

export function nodeAt(path: string): FsNode | null {
  if (!path) return root;
  let cur: FsNode | undefined = root;
  for (const part of path.split('/')) {
    cur = cur?.children?.find((c) => c.name === part);
    if (!cur) return null;
  }
  return cur;
}

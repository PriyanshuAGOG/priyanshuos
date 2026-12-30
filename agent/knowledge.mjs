// Turns the site's own content files into the agent's knowledge, so the two never drift apart.
import { experiments } from '../src/content/experiments.ts';
import { loop, now, principles, profile, route, skills } from '../src/content/profile.ts';
import { projects } from '../src/content/projects.ts';
import { takes } from '../src/content/takes.ts';

const bullets = (a) => a.map((x) => `- ${x}`).join('\n');
const tbc = (v) => v ?? 'to confirm (unknown)';

export function knowledge() {
  const about = `## Priyanshu
${profile.name}, ${profile.city}, India. ${profile.oneLiner} ${profile.intro}
Shared contacts (show with show_links, never read aloud): email, LinkedIn${profile.whatsapp ? ', WhatsApp' : ''}.${profile.youtube ? ' YouTube too.' : ' No YouTube, GitHub, Instagram or X link has been shared yet.'}

His route, in his words:
${bullets(route.map((r) => `${r.title} (${r.when}): ${r.text}`))}

His principles, in his words:
${bullets(principles.map((p) => `${p.title} ${p.text}`))}

His build loop: ${loop.join(', ')}.

Skills:
${bullets(skills.map((s) => `${s.group}: ${s.items.join(', ')}`))}

Now. Building: ${now.building.join(', ')}. Learning: ${now.learning.join(', ')}. Avoiding: ${now.avoiding.join(', ')}.`;

  const work = projects
    .map((p) =>
      [
        `### ${p.name} (id: ${p.id})`,
        `${p.kind}. Status: ${p.status}. Tagline: "${p.tagline}" ${p.url ? 'Has a live link (show_links, project).' : ''}`,
        `What it is: ${p.presents}`,
        `Problem: ${p.problem}`,
        p.features.length ? `Features: ${p.features.join('; ')}.` : 'Features: not written up.',
        p.decisions.length ? `Decisions: ${p.decisions.join(' ')}` : '',
        `Stack seen on the live site: ${p.stackDetected.join(', ') || 'not detectable'}.`,
        p.fromPriyanshu ? `From Priyanshu (${p.fromPriyanshu.source}): ${p.fromPriyanshu.points.join('; ')}.` : '',
        p.postmortem ? `What broke: ${p.postmortem.broke.join('; ')}. Fixed: ${p.postmortem.fixed.join('; ')}. Lesson: ${p.postmortem.lesson}` : 'What broke: not written up.',
        `Role: ${tbc(p.role)}. Year: ${tbc(p.year)}. Contribution: ${tbc(p.contribution)}.`,
      ]
        .filter(Boolean)
        .join('\n'),
    )
    .join('\n\n');

  const real = takes.filter((t) => !t.placeholder);
  const writing = real.length ? real.map((t) => `### ${t.title}\n${t.dek}\n${t.body.join('\n')}`).join('\n\n') : 'Nothing published yet: every entry on the Takes monitor is a sample layout.';
  const small = bullets(experiments.map((e) => `${e.title} (${e.when}): ${e.what}`));
  return `${about}\n\n## Projects\n\n${work}\n\n## Published takes\n${writing}\n\n## Experiments\n${small}`;
}

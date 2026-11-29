// Plain-HTML copy of the portfolio, written into index.html at build time (see vite.config.ts).
//
// The 3D site is rendered by React in the browser, so the HTML a server sends is otherwise an empty
// <div id="root">. Search engines that do not run JavaScript, AI crawlers (GPTBot, ClaudeBot, PerplexityBot),
// link previews and screen readers on a failed load would then see nothing. This module builds the same
// content (bio, projects, skills, journey, contact) from content/ as plain, semantic HTML.
//
// Browsers with JavaScript never see it: a <style> in <head> hides it and React replaces it on start-up.
// Without JavaScript, a <noscript> style shows it as a readable page.
import fs from 'node:fs'
import path from 'node:path'
import YAML from 'yaml'
import { marked } from 'marked'

export const SITE_URL = 'https://burhanuddin-hassan.vercel.app'

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const ok = (v) => v != null && v !== '' && !(typeof v === 'string' && /TODO/.test(v))
const link = (href, text) => `<a href="${esc(href)}">${esc(text)}</a>`

export function loadContent(root) {
  const read = (p) => fs.readFileSync(path.join(root, p), 'utf8')
  const profile = YAML.parse(read('content/profile.yaml'))
  const journey = YAML.parse(read('content/journey.yaml')).entries ?? []
  const skills = YAML.parse(read('content/skills.yaml')).groups ?? []
  const projects = []
  for (const file of fs.readdirSync(path.join(root, 'content/projects')).sort()) {
    if (!file.endsWith('.md')) continue
    const m = read(`content/projects/${file}`).match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/)
    if (!m) continue
    const data = YAML.parse(m[1])
    if (data.draft) continue
    projects.push({ ...data, body: m[2].replace(/<!--[\s\S]*?-->/g, '') })
  }
  projects.sort((a, b) => (a.order ?? 99) - (b.order ?? 99))
  return { profile, journey, skills, projects }
}

function projectHtml(p) {
  const facts = [
    ok(p.year) && `<li>Year: ${esc(p.year)}</li>`,
    ok(p.team) && `<li>Team: ${esc(p.team)}</li>`,
    ok(p.role) && `<li>Role: ${esc(p.role)}</li>`,
    p.engine?.length && `<li>Built with: ${esc(p.engine.join(', '))}</li>`,
  ].filter(Boolean)
  const links = [
    ok(p.links?.play) && link(p.links.play, 'Play it'),
    ok(p.links?.live) && link(p.links.live, 'Open the live site'),
    ok(p.video) && link(`https://www.youtube.com/watch?v=${p.video}`, 'Watch the video'),
  ].filter(Boolean)
  // write-up headings become h4 under the project's h3
  const body = marked.parse(p.body.replace(/^## /gm, '#### ').replace(/^# /gm, '#### '))
  return `<article id="${esc(p.slug)}">
<h3>${esc(p.title)}</h3>
<p>${esc(p.summary)}</p>
${facts.length ? `<ul>${facts.join('')}</ul>` : ''}
${body}
${links.length ? `<p>${links.join(' · ')}</p>` : ''}
</article>`
}

export function renderStaticSite(root) {
  const { profile, journey, skills, projects } = loadContent(root)
  const L = profile.links ?? {}
  const main = projects.filter((p) => p.island !== 'harbor')
  const more = projects.filter((p) => p.island === 'harbor')
  const contact = [
    ok(L.email) && `<li>Email: ${link(`mailto:${L.email}`, L.email)}</li>`,
    ok(L.linkedin) && `<li>${link(L.linkedin, 'LinkedIn')}</li>`,
    ok(L.github) && `<li>${link(L.github, 'GitHub')}</li>`,
    ok(L.itch) && `<li>${link(L.itch, 'itch.io')}</li>`,
    ok(profile.cv) && `<li>${link(profile.cv, 'CV (PDF)')}</li>`,
  ].filter(Boolean)
  return `<div id="static-site">
<header>
<h1>${esc(profile.name)}</h1>
<p><strong>${esc(profile.headline)}</strong> · ${esc(profile.subline)}</p>
<p><em>${esc(profile.tagline)}</em></p>
<p>${esc(profile.intro)}</p>
${ok(profile.availability) ? `<p>${esc(profile.availability)}${ok(profile.location) ? ` Based in ${esc(profile.location)}.` : ''}</p>` : ''}
<nav aria-label="Sections"><a href="#projects">Projects</a> · <a href="#more-work">More work</a> · <a href="#skills">Skills</a> · <a href="#journey">Journey</a> · <a href="#contact">Contact</a></nav>
</header>
<main>
<section id="projects"><h2>Projects</h2>
${main.map(projectHtml).join('\n')}
</section>
<section id="more-work"><h2>More work</h2>
${more.map(projectHtml).join('\n')}
</section>
<section id="skills"><h2>Skills</h2>
${skills.map((g) => `<h3>${esc(g.name)}</h3><ul>${g.skills.map((s) => `<li>${esc(s.name)}</li>`).join('')}</ul>`).join('\n')}
</section>
<section id="journey"><h2>Journey</h2><ol>
${journey.map((e) => `<li><strong>${esc(e.title)}</strong>, ${esc(e.where)}${ok(e.when) ? ` (${esc(e.when)})` : ''}. ${esc(e.text ?? '')}</li>`).join('\n')}
</ol></section>
${ok(profile.trailer) ? `<section id="trailer"><h2>Trailer</h2><p>${link(`https://www.youtube.com/watch?v=${profile.trailer}`, 'Watch the promo trailer on YouTube')}</p></section>` : ''}
<section id="contact"><h2>Contact</h2><ul>${contact.join('')}</ul></section>
</main>
<footer><p>This is the plain-text version of an interactive 3D portfolio. Open ${link(SITE_URL, SITE_URL.replace('https://', ''))} in a browser with JavaScript for the full experience.</p></footer>
</div>`
}

// <head> tags for link previews (Open Graph, X), search engines (canonical, JSON-LD) and the static copy's styles.
export function renderHead(root) {
  const { profile } = loadContent(root)
  const L = profile.links ?? {}
  const title = `${profile.name} — ${profile.headline}`
  const description = `${profile.headline} (${profile.subline}). ${profile.tagline} ${ok(profile.availability) ? profile.availability : ''}`.trim()
  const image = `${SITE_URL}/og-image.jpg`
  const person = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: profile.name,
    jobTitle: profile.headline,
    url: SITE_URL,
    image,
    ...(ok(L.email) && { email: `mailto:${L.email}` }),
    ...(ok(profile.location) && { address: { '@type': 'PostalAddress', addressLocality: profile.location.split(',')[0].trim(), addressCountry: profile.location.split(',').pop().trim() } }),
    alumniOf: { '@type': 'CollegeOrUniversity', name: 'NED University of Engineering and Technology' },
    sameAs: [L.linkedin, L.github, L.itch].filter(ok),
  }
  // "</" inside JSON-LD would end the script element early
  const json = JSON.stringify(person).replace(/</g, '\\u003c')
  return `<link rel="canonical" href="${SITE_URL}/" />
    <meta property="og:type" content="profile" />
    <meta property="og:site_name" content="${esc(profile.name)}" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(description)}" />
    <meta property="og:url" content="${SITE_URL}/" />
    <meta property="og:image" content="${image}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${esc(profile.name)}'s 3D portfolio: floating islands, one per game project" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(title)}" />
    <meta name="twitter:description" content="${esc(description)}" />
    <meta name="twitter:image" content="${image}" />
    <script type="application/ld+json">${json}</script>
    <style>#static-site{display:none}</style>
    <noscript><style>#static-site{display:block;max-width:46rem;margin:0 auto;padding:2rem 1.25rem 4rem;font:16px/1.6 Inter,system-ui,sans-serif;color:#1e1e24;background:#fbf7f1}#static-site h1{font:600 2.4rem Fredoka,system-ui,sans-serif;color:#F26B3A;margin:0 0 .25rem}#static-site h2{border-bottom:2px solid #F26B3A;padding-bottom:.2rem;margin-top:2.5rem}#static-site article{margin:1.5rem 0 2rem}#static-site a{color:#c2481b}</style></noscript>`
}

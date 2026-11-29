// The plain-HTML copy in index.html is what search engines, AI crawlers and link previews read
// (they don't run JavaScript). These checks make sure it stays complete and safe.
import { describe, expect, it } from 'vitest'
// @ts-expect-error plain .mjs build helper, no type declarations
import { loadContent, renderHead, renderStaticSite } from '../tools/static-site.mjs'

const root = process.cwd()
const html: string = renderStaticSite(root)
const head: string = renderHead(root)
const { profile, projects, journey } = loadContent(root)
const text = html.replace(/<[^>]+>/g, ' ')

describe('static HTML copy of the portfolio', () => {
  it('names the person, headline and availability', () => {
    expect(html).toContain(`<h1>${profile.name}</h1>`)
    expect(text).toContain('Game Developer')
    expect(text).toContain(profile.tagline)
  })

  it('contains every published project with its title, summary and role', () => {
    expect(projects.length).toBeGreaterThanOrEqual(5)
    for (const p of projects) {
      expect(html, p.slug).toContain(`<h3>${p.title.replace(/&/g, '&amp;')}</h3>`)
      expect(html, p.slug).toContain(`id="${p.slug}"`)
      if (p.role && !/TODO/.test(p.role)) expect(text, p.slug).toContain(p.role)
    }
  })

  it('contains every journey entry and the contact links', () => {
    for (const e of journey) expect(text, e.title).toContain(e.title.replace(/&/g, '&amp;'))
    expect(html).toContain(`mailto:${profile.links.email}`)
    expect(html).toContain(profile.links.linkedin)
  })

  it('leaks no placeholders or HTML comments', () => {
    expect(html).not.toMatch(/TODO/)
    expect(html).not.toContain('<!--')
  })

  it('has every tag a link preview needs, with an absolute JPG image', () => {
    for (const tag of ['og:title', 'og:description', 'og:url', 'og:image', 'twitter:card'])
      expect(head, tag).toContain(tag)
    expect(head).toMatch(/og:image" content="https:\/\/[^"]+\.jpg"/)
  })

  it('has valid JSON-LD that cannot break out of its script tag', () => {
    const json = head.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]
    expect(json).not.toContain('</')
    const person = JSON.parse(json)
    expect(person['@type']).toBe('Person')
    expect(person.name).toBe(profile.name)
  })

  it('stays hidden in browsers that run JavaScript', () => {
    expect(head).toContain('<style>#static-site{display:none}</style>')
    expect(head).toMatch(/<noscript><style>#static-site\{display:block/)
  })
})

// Validates sitemap ↔ worker PUBLIC_ROUTES SEO intent (no live crawl required).
import { readFileSync } from 'node:fs'
import { FAQ } from '../src/data/faq.js'

const seo = readFileSync(new URL('../worker/seo.ts', import.meta.url), 'utf8')
const sitemap = readFileSync(new URL('../public/sitemap.xml', import.meta.url), 'utf8')

const publicBlock = seo.match(/PUBLIC_ROUTES[^=]*=\s*\{([\s\S]*?)\n\}/)
if (!publicBlock) throw new Error('PUBLIC_ROUTES not found in worker/seo.ts')

const publicPaths = [...publicBlock[1].matchAll(/^\s+'([^']+)':/gm)].map((m) => m[1])
const sitemapLocs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])

const origin = 'https://macau430.com'
const expectedSitemap = [
  `${origin}/`,
  `${origin}/about`,
  `${origin}/430-vs-260`,
  `${origin}/430-syllabus`,
  ...publicPaths.filter((p) => p !== '/').map((p) => `${origin}${p}`),
].sort()

const actualSitemap = [...sitemapLocs].sort()

const missing = expectedSitemap.filter((u) => !actualSitemap.includes(u))
const extra = actualSitemap.filter((u) => !expectedSitemap.includes(u))

if (missing.length || extra.length) {
  console.error('Sitemap vs PUBLIC_ROUTES mismatch', { missing, extra })
  process.exit(1)
}

const mustNoindexPathPrefixes = [
  '/quiz/',
  '/result',
  '/wrong',
  '/review',
  '/progress',
  '/challenge/result',
  '/challenge/430',
  '/challenge/260',
]

for (const prefix of mustNoindexPathPrefixes) {
  if (publicPaths.includes(prefix.replace(/\/$/, ''))) {
    console.error(`PUBLIC_ROUTES must not include private route: ${prefix}`)
    process.exit(1)
  }
}

const aboutHtml = readFileSync(new URL('../public/about.html', import.meta.url), 'utf8')
const aboutHead = aboutHtml.match(/<head>([\s\S]*?)<\/head>/i)?.[1] ?? ''
if (!aboutHead.includes('<meta property="og:url" content="https://macau430.com/about"')) {
  console.error('/about is missing og:url matching its canonical')
  process.exit(1)
}
if (!aboutHead.includes('"@type": "AboutPage"') || !aboutHead.includes('"@type": "FAQPage"')) {
  console.error('/about is missing AboutPage or FAQPage JSON-LD in <head>')
  process.exit(1)
}
if (aboutHead.includes('data-seo="homepage-faq"') || aboutHead.includes('https://macau430.com/#faq')) {
  console.error('/about leaked homepage FAQPage JSON-LD')
  process.exit(1)
}

const robots = readFileSync(new URL('../public/robots.txt', import.meta.url), 'utf8')
const llms = readFileSync(new URL('../public/llms.txt', import.meta.url), 'utf8')
if (!robots.includes('Sitemap: https://macau430.com/sitemap.xml') || !robots.includes('Disallow: /api/')) {
  console.error('robots.txt regression')
  process.exit(1)
}
if (!llms.includes('https://macau430.com/about') || !llms.includes('https://macau430.com/sitemap.xml')) {
  console.error('llms.txt regression')
  process.exit(1)
}

const shell = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const faqLd = JSON.parse(shell.match(/data-seo="homepage-faq">([\s\S]*?)<\/script>/)[1])['@graph'][0].mainEntity
const ldFaq = faqLd.map((e) => ({ q: e.name, a: e.acceptedAnswer.text }))
if (JSON.stringify(ldFaq) !== JSON.stringify(FAQ)) {
  console.error('index.html FAQ JSON-LD differs from src/data/faq.js')
  process.exit(1)
}

console.log(`OK: sitemap lists ${actualSitemap.length} indexable URLs aligned with worker SEO`)

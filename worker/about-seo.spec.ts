import { describe, expect, it } from 'vitest'
import { ABOUT_HTML } from './fixtures/about-html.generated'
import { SHELL_HTML } from './fixtures/spa-shell.generated'

const HOMEPAGE_FAQ_QUESTIONS = [
  '430 統考綜合能力評估的練習格式是什麼？',
  '260 統考與 430 統考有何不同？',
  '本站是澳門公職局官方網站嗎？',
  '練習成績如何計算合格？',
  '有哪些學習功能？',
]

const ABOUT_FAQ = [
  {
    name: '本站有哪些功能？',
    text: '依考試類型與題目分類練習、挑戰模式、錯題本、依艾賓浩斯曲線的間隔複習；進度儲存在瀏覽器本機。',
  },
  {
    name: '題目來源可靠嗎？',
    text: '題庫包含官方法例選擇題整理、自編練習題及社區回憶版等，僅供備考參考，不保證與未來官方試卷一致。',
  },
  {
    name: '如何開始練習？',
    text: '請前往首頁或選擇考試類型，再進入 430 或 260 練習。',
  },
]

function headOf(html: string): string {
  const match = html.match(/<head>([\s\S]*?)<\/head>/i)
  if (!match) throw new Error('missing <head>')
  return match[1]
}

function jsonLdByDataSeo(html: string, dataSeo: string): unknown {
  const re = new RegExp(
    `<script type="application/ld\\+json" data-seo="${dataSeo}">([\\s\\S]*?)</script>`,
  )
  const match = html.match(re)
  if (!match) throw new Error(`missing JSON-LD data-seo="${dataSeo}"`)
  return JSON.parse(match[1])
}

describe('/about static SEO head', () => {
  const head = headOf(ABOUT_HTML)

  it('keeps canonical and adds matching og:url in <head>', () => {
    expect(head).toContain('<link rel="canonical" href="https://macau430.com/about"')
    expect(head).toContain('<meta property="og:url" content="https://macau430.com/about"')
  })

  it('includes valid AboutPage JSON-LD grounded in existing about metadata', () => {
    const aboutPage = jsonLdByDataSeo(head, 'about-page') as {
      '@context'?: string
      '@type'?: string
      url?: string
      name?: string
      description?: string
      inLanguage?: string
    }
    expect(aboutPage['@context']).toBe('https://schema.org')
    expect(aboutPage['@type']).toBe('AboutPage')
    expect(aboutPage.url).toBe('https://macau430.com/about')
    expect(aboutPage.name).toBe('關於本站 | 澳門 430 / 260 統考練習 — macau430.com')
    expect(aboutPage.description).toBe(
      '澳門公職 430、260 綜合能力評估線上練習平台說明、題型與常見問題。非官方網站，正式開考請參閱公職局。',
    )
    expect(aboutPage.inLanguage).toBe('zh-TW')
    expect(head).toContain(aboutPage.name)
    expect(head).toContain(aboutPage.description)
  })

  it('includes valid FAQPage JSON-LD matching the visible about FAQ copy', () => {
    const faqPage = jsonLdByDataSeo(head, 'about-faq') as {
      '@context'?: string
      '@type'?: string
      url?: string
      mainEntity?: Array<{
        '@type'?: string
        name?: string
        acceptedAnswer?: { '@type'?: string; text?: string }
      }>
    }
    expect(faqPage['@context']).toBe('https://schema.org')
    expect(faqPage['@type']).toBe('FAQPage')
    expect(faqPage.url).toBe('https://macau430.com/about')
    expect(faqPage.mainEntity).toHaveLength(ABOUT_FAQ.length)
    for (const [i, expected] of ABOUT_FAQ.entries()) {
      const item = faqPage.mainEntity?.[i]
      expect(item?.['@type']).toBe('Question')
      expect(item?.name).toBe(expected.name)
      expect(item?.acceptedAnswer?.['@type']).toBe('Answer')
      expect(item?.acceptedAnswer?.text).toBe(expected.text)
      expect(ABOUT_HTML).toContain(expected.name)
    }
    expect(ABOUT_HTML).toContain(ABOUT_FAQ[0].text)
    expect(ABOUT_HTML).toContain(ABOUT_FAQ[1].text)
  })

  it('does not leak homepage FAQPage JSON-LD onto /about', () => {
    expect(head).not.toContain('data-seo="homepage-faq"')
    expect(head).not.toContain('https://macau430.com/#faq')
    for (const question of HOMEPAGE_FAQ_QUESTIONS) {
      expect(head).not.toContain(question)
    }
  })
})

describe('homepage JSON-LD remains intact', () => {
  it('index.html still exposes site + homepage FAQ scripts', () => {
    expect(SHELL_HTML).toContain('data-seo="site"')
    expect(SHELL_HTML).toContain('data-seo="homepage-faq"')
    expect(SHELL_HTML).toContain('"@type": "FAQPage"')
    expect(SHELL_HTML).toContain('https://macau430.com/#faq')
  })
})

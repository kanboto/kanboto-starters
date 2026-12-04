/**
 * Known robots, recognised by their User-Agent: search engines, link previews, AI crawlers. The User-Agent is
 * what the robot declares, never checked (that would take a reverse DNS lookup per request): a line says
 * `declared_bot`, not `bot`.
 */

/** Label → what its User-Agent contains. First match wins: the more specific ones come first. */
const CRAWLERS: [string, RegExp][] = [
  ['google-inspection', /Google-InspectionTool/i],
  ['adsbot-google', /AdsBot-Google/i],
  ['googlebot', /Googlebot/i],
  ['bingbot', /bingbot/i],
  ['applebot', /Applebot/i],
  ['duckduckbot', /DuckDuckBot/i],
  ['yandexbot', /YandexBot/i],
  ['baiduspider', /Baiduspider/i],
  ['qwant', /Qwant(bot|ify)/i],
  ['facebook', /facebookexternalhit|meta-externalagent/i],
  ['twitterbot', /Twitterbot/i],
  ['linkedinbot', /LinkedInBot/i],
  ['slackbot', /Slackbot/i],
  ['discordbot', /Discordbot/i],
  ['gptbot', /GPTBot/i],
  ['oai-searchbot', /OAI-SearchBot/i],
  ['chatgpt-user', /ChatGPT-User/i],
  ['claudebot', /ClaudeBot|Claude-(User|SearchBot)/i],
  ['perplexitybot', /Perplexity(Bot|-User)/i],
  ['ccbot', /CCBot/i],
  ['amazonbot', /Amazonbot/i],
  ['bytespider', /Bytespider/i],
]

/** The robot a User-Agent declares, as a short label (bounded: it labels a metric); null for anything else. */
export function crawlerOf(userAgent: string | undefined): string | null {
  if (!userAgent) return null
  return CRAWLERS.find(([, pattern]) => pattern.test(userAgent))?.[0] ?? null
}

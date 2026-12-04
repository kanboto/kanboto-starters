/** Log lines and settings, without a server. */
import { describe, expect, it } from 'vitest'
import { crawlerOf } from '../server/lib/crawlers'
import { context, entry } from '../server/lib/log'
import { readSettings } from '../server/lib/settings'

describe('log entry', () => {
  it('carries the request id and fields, and an error with its stack', () => {
    context.requestId = () => 'r1'
    try {
      const line = entry({ level: 'error', logger: 'app', message: 'request failed' }, { route: '/', error: new TypeError('boom') })
      expect(JSON.parse(JSON.stringify(line))).toMatchObject({
        level: 'error',
        logger: 'app',
        message: 'request failed',
        request_id: 'r1',
        route: '/',
        error: 'TypeError: boom',
      })
      expect(line.exception).toMatch(/^TypeError: boom\n\s+at /)
    }
    finally {
      context.requestId = () => undefined
    }
  })
})

describe('settings', () => {
  it('have defaults and reject invalid values', () => {
    expect(readSettings({})).toEqual({ logLevel: 'info', drainDelayS: 5, shutdownTimeoutS: 20 })
    expect(readSettings({ LOG_LEVEL: 'WARN', SHUTDOWN_TIMEOUT_S: '3' })).toMatchObject({
      logLevel: 'warn',
      shutdownTimeoutS: 3,
    })
    expect(() => readSettings({ LOG_LEVEL: 'verbose' })).toThrow(/LOG_LEVEL/)
    expect(() => readSettings({ DRAIN_DELAY_S: 'soon' })).toThrow(/DRAIN_DELAY_S/)
  })
})

describe('robots', () => {
  it('are named by their User-Agent, the most specific first, and visitors are not robots', () => {
    expect(crawlerOf('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)')).toBe('googlebot')
    expect(crawlerOf('Googlebot-Image/1.0')).toBe('googlebot')
    expect(crawlerOf('Mozilla/5.0 (compatible; Google-InspectionTool/1.0)')).toBe('google-inspection')
    expect(crawlerOf('Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)')).toBe('bingbot')
    expect(crawlerOf('facebookexternalhit/1.1')).toBe('facebook')
    expect(crawlerOf('Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0)')).toBe('claudebot')
    expect(crawlerOf('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15')).toBeNull()
    expect(crawlerOf(undefined)).toBeNull()
  })
})

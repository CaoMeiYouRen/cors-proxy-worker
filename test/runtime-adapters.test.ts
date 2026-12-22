import { afterAll, describe, expect, test } from 'vitest'
import cloudflareApp from '../src/cloudflare-workers'

const bunGlobal = globalThis as { Bun?: unknown }
const needsBunShim = typeof bunGlobal.Bun === 'undefined'

if (needsBunShim) {
    bunGlobal.Bun = { write: async () => undefined }
}

afterAll(() => {
    if (needsBunShim) {
        delete bunGlobal.Bun
    }
})

describe('Hono 5 运行时适配', () => {
    test('@hono/bun 提供 serveStatic', async () => {
        const bunAdapter = await import('@hono/bun')
        expect(typeof bunAdapter.serveStatic).toBe('function')
    })

    test('Bun 入口默认导出 fetch 与 port', async () => {
        const bun = await import('../src/bun')
        expect(typeof bun.default.fetch).toBe('function')
        expect(typeof bun.default.port).toBe('number')
    })

    test('Vercel 入口默认导出请求监听器', async () => {
        const vercel = await import('../src/vercel')
        expect(vercel.runtime).toBe('nodejs')
        expect(typeof vercel.default).toBe('function')
    })

    test('Cloudflare Workers 入口响应请求', async () => {
        const res = await cloudflareApp.request('/')
        expect(res.status).toBe(200)
        expect(await res.json()).toEqual({ message: 'Hello Hono!' })
    })
})

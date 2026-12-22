import { afterEach, beforeEach, expect, test } from 'vitest'
import app from '../src/app'

const originalFetch = globalThis.fetch
let calls: Array<{ url: URL, init?: RequestInit }> = []

beforeEach(() => {
    calls = []
})

afterEach(() => {
    globalThis.fetch = originalFetch
})

function stubFetch(handler: (url: URL, init?: RequestInit) => Response | Promise<Response>) {
    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
        let url: URL
        if (input instanceof URL) {
            url = input
        } else if (typeof input === 'string') {
            url = new URL(input)
        } else {
            url = new URL(input.url)
        }
        calls.push({ url, init })
        return handler(url, init)
    }) as typeof fetch
}

test('代理缺少 targetUrl 时返回 400', async () => {
    const res = await app.request('/proxy')
    expect(res.status).toBe(400)
    expect(await res.json()).toMatchObject({
        status: 400,
        message: expect.stringContaining('targetUrl is required'),
    })
})

test('代理通过 query targetUrl 转发并保留其余查询参数', async () => {
    stubFetch(() => new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
    }))

    const res = await app.request('/api/items?targetUrl=https%3A%2F%2Fupstream.example&page=2', {
        headers: { 'x-test': '1' },
    })

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true })
    expect(calls).toHaveLength(1)
    expect(calls[0].url.toString()).toBe('https://upstream.example/api/items?page=2')
    expect((calls[0].init?.headers as Headers).get('x-test')).toBe('1')
})

test('代理通过 x-target-url 请求头转发并移除该请求头', async () => {
    stubFetch(() => new Response('pong', {
        status: 200,
        headers: { 'content-type': 'text/plain' },
    }))

    const res = await app.request('/ping', {
        headers: {
            'x-target-url': 'https://upstream.example',
            'x-custom': 'abc',
        },
    })

    expect(res.status).toBe(200)
    expect(await res.text()).toBe('pong')
    expect(calls).toHaveLength(1)
    expect(calls[0].url.toString()).toBe('https://upstream.example/ping')
    const forwardedHeaders = calls[0].init?.headers as Headers
    expect(forwardedHeaders.get('x-target-url')).toBeNull()
    expect(forwardedHeaders.get('x-custom')).toBe('abc')
})

test('代理透传上游 JSON 错误状态码', async () => {
    stubFetch(() => new Response(JSON.stringify({ error: 'Not Found' }), {
        status: 404,
        headers: { 'content-type': 'application/json; charset=utf-8' },
    }))

    const res = await app.request('/missing?targetUrl=https%3A%2F%2Fupstream.example')

    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ error: 'Not Found' })
})

// @vitest-environment node
import { describe, expect, it, vi } from "vitest"

import { onRequestGet } from "../search"

type Context = Parameters<typeof onRequestGet>[0]

const createDB = (results: unknown[] | undefined) => {
  const all = vi.fn().mockResolvedValue({ results })
  const bind = vi.fn().mockReturnValue({ all })
  const prepare = vi.fn().mockReturnValue({ bind })
  return { DB: { prepare }, prepare, bind, all }
}

const createContext = (query: string, env: { DB: unknown }) =>
  ({ request: new Request(`https://til.swfz.io/api/search${query}`), env }) as unknown as Context

const row = {
  slug: "/entries/foo/",
  title: "Foo",
  date: "2024-01-01",
  timeToRead: 2,
  snippet: "<mark>foo</mark>",
  rank: -1.5,
}

describe("GET /api/search", () => {
  it("2文字のクエリでは DB を呼ばずに空の結果を返す", async () => {
    const db = createDB([])
    const res = await onRequestGet(createContext("?q=ab", db))

    expect(await res.json()).toEqual({ hits: [], nbHits: 0 })
    expect(db.prepare).not.toHaveBeenCalled()
  })

  it("q が無いときも DB を呼ばずに空の結果を返す", async () => {
    const db = createDB([])
    const res = await onRequestGet(createContext("", db))

    expect(await res.json()).toEqual({ hits: [], nbHits: 0 })
    expect(db.prepare).not.toHaveBeenCalled()
  })

  it("前後の空白を除いて3文字未満なら DB を呼ばない", async () => {
    const db = createDB([])
    const res = await onRequestGet(createContext("?q=%20ab%20", db))

    expect(await res.json()).toEqual({ hits: [], nbHits: 0 })
    expect(db.prepare).not.toHaveBeenCalled()
  })

  it("3文字のクエリはフレーズ化して件数上限とともに bind する", async () => {
    const db = createDB([])
    await onRequestGet(createContext("?q=abc", db))

    expect(db.prepare).toHaveBeenCalledTimes(1)
    expect(db.bind).toHaveBeenCalledWith('"abc"', 20)
  })

  it('二重引用符は "" にエスケープして bind する', async () => {
    const db = createDB([])
    await onRequestGet(createContext(`?q=${encodeURIComponent('a"bc')}`, db))

    expect(db.bind).toHaveBeenCalledWith('"a""bc"', 20)
  })

  it("tags が null なら空配列、JSON 文字列なら配列にして返す", async () => {
    const db = createDB([
      { ...row, slug: "/entries/a/", tags: null },
      { ...row, slug: "/entries/b/", tags: '["TypeScript","Vitest"]' },
    ])
    const res = await onRequestGet(createContext("?q=foo", db))

    expect(await res.json()).toEqual({
      hits: [
        {
          slug: "/entries/a/",
          title: "Foo",
          tags: [],
          date: "2024-01-01",
          timeToRead: 2,
          snippet: "<mark>foo</mark>",
        },
        {
          slug: "/entries/b/",
          title: "Foo",
          tags: ["TypeScript", "Vitest"],
          date: "2024-01-01",
          timeToRead: 2,
          snippet: "<mark>foo</mark>",
        },
      ],
      nbHits: 2,
    })
  })

  it("results が無いときは0件を返す", async () => {
    const db = createDB(undefined)
    const res = await onRequestGet(createContext("?q=foo", db))

    expect(await res.json()).toEqual({ hits: [], nbHits: 0 })
  })
})

// @vitest-environment node
import { describe, expect, it, vi } from "vitest"

import { onRequestGet, onRequestPost } from "../like"
import { onRequestGet as onRequestGetLikes } from "../likes"

type Context = Parameters<typeof onRequestGet>[0]

const createDB = (result: unknown) => {
  const run = vi.fn().mockResolvedValue(result)
  const bind = vi.fn().mockReturnValue({ run })
  const prepare = vi.fn().mockReturnValue({ bind, run })
  return { DB: { prepare }, prepare, bind, run }
}

const createContext = (request: Request, env: { DB: unknown }) => ({ request, env }) as unknown as Context

const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request("https://til.swfz.io/api/like", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  })

describe("POST /api/like", () => {
  it("slug が無ければ DB を呼ばずに success:false を返す", async () => {
    const db = createDB({ success: true })
    const res = await onRequestPost(createContext(post({}), db))

    expect(await res.json()).toEqual({ success: false })
    expect(db.prepare).not.toHaveBeenCalled()
  })

  it("slug が空文字なら DB を呼ばずに success:false を返す", async () => {
    const db = createDB({ success: true })
    const res = await onRequestPost(createContext(post({ slug: "" }), db))

    expect(await res.json()).toEqual({ success: false })
    expect(db.prepare).not.toHaveBeenCalled()
  })

  it("x-real-ip が無ければ ip に unknown を bind する", async () => {
    const db = createDB({ success: true })
    const res = await onRequestPost(createContext(post({ slug: "/entries/foo/" }), db))

    expect(db.prepare).toHaveBeenCalledWith("INSERT INTO likes(slug, ip) VALUES(?1, ?2)")
    expect(db.bind).toHaveBeenCalledWith("/entries/foo/", "unknown")
    expect(await res.json()).toEqual({ success: true })
  })

  it("x-real-ip があればその値を bind する", async () => {
    const db = createDB({ success: true })
    await onRequestPost(createContext(post({ slug: "/entries/foo/" }, { "x-real-ip": "192.0.2.1" }), db))

    expect(db.bind).toHaveBeenCalledWith("/entries/foo/", "192.0.2.1")
  })

  it("DB の success をそのまま返す", async () => {
    const db = createDB({ success: false })
    const res = await onRequestPost(createContext(post({ slug: "/entries/foo/" }), db))

    expect(await res.json()).toEqual({ success: false })
  })
})

describe("GET /api/like", () => {
  it("クエリの slug を bind して DB の結果を返す", async () => {
    const result = { success: true, results: [{ c: 3 }] }
    const db = createDB(result)
    const res = await onRequestGet(
      createContext(new Request("https://til.swfz.io/api/like?slug=%2Fentries%2Ffoo%2F"), db)
    )

    expect(db.prepare).toHaveBeenCalledWith("SELECT COUNT(*) AS c FROM likes WHERE slug = ?1")
    expect(db.bind).toHaveBeenCalledWith("/entries/foo/")
    expect(await res.json()).toEqual(result)
  })
})

describe("GET /api/likes", () => {
  it("slug ごとの件数を集計した結果を返す", async () => {
    const result = { success: true, results: [{ slug: "/entries/foo/", c: 3 }] }
    const db = createDB(result)
    const res = await onRequestGetLikes(createContext(new Request("https://til.swfz.io/api/likes"), db))

    expect(db.prepare).toHaveBeenCalledWith("SELECT slug, count(*) AS c FROM likes GROUP BY slug")
    expect(db.bind).not.toHaveBeenCalled()
    expect(await res.json()).toEqual(result)
  })
})

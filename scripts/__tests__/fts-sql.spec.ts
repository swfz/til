// @vitest-environment node
import { buildFtsSql, escape, FtsRecord, valuesFor } from "../fts-sql"

const record = (overrides: Partial<FtsRecord> = {}): FtsRecord => ({
  objectID: "id-1",
  slug: "/entries/sample/",
  title: "タイトル",
  description: "説明",
  tags: ["TypeScript", "Gatsby"],
  date: "2023-10-01",
  timeToRead: 3,
  text: "本文",
  ...overrides,
})

describe("escape", () => {
  it("シングルクォートで囲む", () => {
    expect(escape("abc")).toBe("'abc'")
  })

  it("' を '' にエスケープする", () => {
    expect(escape("it's 'quoted'")).toBe("'it''s ''quoted'''")
  })
})

describe("valuesFor", () => {
  it("slug, title, description, text, tags, date, timeToRead の順に並べる", () => {
    expect(valuesFor(record())).toBe(
      `'/entries/sample/', 'タイトル', '説明', '本文', '["TypeScript","Gatsby"]', '2023-10-01', 3`
    )
  })

  it("title と text の ' をエスケープする", () => {
    const values = valuesFor(record({ title: "Bob's note", text: "it's ok" }))
    expect(values).toContain("'Bob''s note'")
    expect(values).toContain("'it''s ok'")
  })

  it("tags を JSON 文字列として入れ、中の ' もエスケープする", () => {
    const values = valuesFor(record({ tags: ["a'b", "c"] }))
    expect(values).toContain(`'["a''b","c"]'`)
  })

  it("timeToRead はクォートしない", () => {
    expect(valuesFor(record({ timeToRead: 12 }))).toMatch(/, 12$/)
  })
})

describe("buildFtsSql", () => {
  it("先頭が DELETE FROM blog_fts; で、レコード数と同じ数の INSERT がある", () => {
    const sql = buildFtsSql([record(), record({ slug: "/entries/2/" }), record({ slug: "/entries/3/" })])
    const lines = sql.split("\n")

    expect(lines[0]).toBe("DELETE FROM blog_fts;")
    expect(sql.match(/INSERT INTO blog_fts/g)).toHaveLength(3)
    expect(sql.endsWith(";\n")).toBe(true)
  })

  it("1 件ずつ INSERT 文を作る", () => {
    const sql = buildFtsSql([record()])

    expect(sql).toBe(
      "DELETE FROM blog_fts;\n" +
        "INSERT INTO blog_fts(slug, title, description, text, tags, date, timeToRead) VALUES\n" +
        `  ('/entries/sample/', 'タイトル', '説明', '本文', '["TypeScript","Gatsby"]', '2023-10-01', 3);\n`
    )
  })

  it("0 件なら DELETE だけ", () => {
    expect(buildFtsSql([])).toBe("DELETE FROM blog_fts;\n")
  })
})

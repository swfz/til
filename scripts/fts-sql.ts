export type FtsRecord = {
  objectID: string
  slug: string
  title: string
  description: string
  tags: string[]
  date: string
  timeToRead: number
  text: string
}

// SQLite (D1) の 1 statement あたり ~1MB 上限を踏まないように 1 行ずつ INSERT する。
// 1 記事の text が ~200KB 程度ある可能性があるため、安全側で 1 件ずつ。
const CHUNK_SIZE = 1

export const escape = (value: string): string => `'${value.replace(/'/g, "''")}'`

export const valuesFor = (r: FtsRecord): string =>
  [
    escape(r.slug),
    escape(r.title),
    escape(r.description),
    escape(r.text),
    escape(JSON.stringify(r.tags)),
    escape(r.date),
    String(r.timeToRead),
  ].join(", ")

export const buildFtsSql = (records: FtsRecord[]): string => {
  const lines: string[] = ["DELETE FROM blog_fts;"]

  for (let i = 0; i < records.length; i += CHUNK_SIZE) {
    const chunk = records.slice(i, i + CHUNK_SIZE)
    const values = chunk.map(r => `  (${valuesFor(r)})`).join(",\n")
    lines.push(`INSERT INTO blog_fts(slug, title, description, text, tags, date, timeToRead) VALUES\n${values};`)
  }

  return lines.join("\n") + "\n"
}

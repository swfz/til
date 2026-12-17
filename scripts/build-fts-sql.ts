import fs from "fs"
import path from "path"

import { buildFtsSql, FtsRecord } from "./fts-sql"

const projectRoot = path.resolve(__dirname, "..")
const inputPath = path.join(projectRoot, "public", "search-index.json")
const outputPath = path.join(projectRoot, "public", "fts.sql")

const log = (msg: string) => process.stdout.write(`${msg}\n`)
const errlog = (msg: string) => process.stderr.write(`${msg}\n`)

if (process.env.CONTENT_CHANGED === "false") {
  log("[build-fts-sql] CONTENT_CHANGED=false のためスキップ")
  process.exit(0)
}

if (!fs.existsSync(inputPath)) {
  errlog(`[build-fts-sql] ${inputPath} が存在しません。先に gatsby build を実行してください。`)
  process.exit(1)
}

const records: FtsRecord[] = JSON.parse(fs.readFileSync(inputPath, "utf-8"))

fs.writeFileSync(outputPath, buildFtsSql(records))
log(`[build-fts-sql] ${records.length} records → ${outputPath}`)

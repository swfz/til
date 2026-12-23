module.exports = {
  "**/*.md": ["textlint"],
  "**/*.{ts,tsx}": ["bash -c 'pnpm typecheck'"],
  // gatsby-eslint-custom-rules.mjs が読み込む Gatsby 内部モジュールが console の出力を差し替え、
  // 非TTYで80桁折り返しにするため、-o /dev/stdout で console を経由せずに出力して reviewdog に渡す
  "*.@(js|ts|tsx)": filenames =>
    `bash -c 'pnpm eslint -f compact -c ./eslint.config.mjs --no-warn-ignored -o /dev/stdout ${filenames.join(
      " "
    )} | reviewdog -f=eslint-compact -fail-level=error -diff="git diff --cached" -reporter=local'`,
}

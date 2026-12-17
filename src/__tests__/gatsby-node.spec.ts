// @vitest-environment node
import { createFilePath } from "gatsby-source-filesystem"

import { onCreateNode } from "../../gatsby-node"

vi.mock("gatsby-source-filesystem", () => ({
  createFilePath: vi.fn(() => "/entries/sample-post/"),
}))

type FakeNode = {
  id: string
  parent: string | null
  internal: { type: string }
  frontmatter?: { date: string }
}

type OnCreateNodeArgs = {
  node: FakeNode
  actions: { createNodeField: ReturnType<typeof vi.fn>; deleteNode: ReturnType<typeof vi.fn> }
  getNode: (id: string) => { sourceInstanceName: string } | undefined
}

const callOnCreateNode = onCreateNode as unknown as (args: OnCreateNodeArgs) => void

const markdownNode = (date: string): FakeNode => ({
  id: "markdown-1",
  parent: "file-1",
  internal: { type: "MarkdownRemark" },
  frontmatter: { date },
})

const setup = (node: FakeNode, sourceInstanceName = "blog") => {
  const actions = { createNodeField: vi.fn(), deleteNode: vi.fn() }
  const getNode = vi.fn(() => ({ sourceInstanceName }))
  callOnCreateNode({ node, actions, getNode })
  return { actions, getNode }
}

describe("onCreateNode", () => {
  beforeEach(() => {
    vi.stubEnv("START_DATE", undefined)
    vi.stubEnv("END_DATE", undefined)
    vi.mocked(createFilePath).mockClear()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it("START_DATE / END_DATE が未設定なら slug と collection を付与する", () => {
    const node = markdownNode("2023-11-01")
    const { actions } = setup(node)

    expect(actions.createNodeField).toHaveBeenCalledTimes(2)
    expect(actions.createNodeField).toHaveBeenNthCalledWith(1, {
      name: "slug",
      node,
      value: "/entries/sample-post/",
    })
    expect(actions.createNodeField).toHaveBeenNthCalledWith(2, {
      name: "collection",
      node,
      value: "blog",
    })
    expect(actions.deleteNode).not.toHaveBeenCalled()
    expect(createFilePath).toHaveBeenCalledTimes(1)
  })

  it("END_DATE と同じ日付の記事は削除される(境界は未満)", () => {
    vi.stubEnv("END_DATE", "2023-11-01")
    const node = markdownNode("2023-11-01")
    const { actions } = setup(node)

    expect(actions.deleteNode).toHaveBeenCalledTimes(1)
    expect(actions.deleteNode).toHaveBeenCalledWith(node, { name: "gatsby-transformer-remark" })
    expect(actions.createNodeField).not.toHaveBeenCalled()
  })

  it("END_DATE より前の記事は残る", () => {
    vi.stubEnv("END_DATE", "2023-11-01")
    const { actions } = setup(markdownNode("2023-10-31"))

    expect(actions.createNodeField).toHaveBeenCalledTimes(2)
    expect(actions.deleteNode).not.toHaveBeenCalled()
  })

  it("START_DATE より前の記事は削除され、START_DATE と同じ日付の記事は残る", () => {
    vi.stubEnv("START_DATE", "2023-11-01")

    const before = setup(markdownNode("2023-10-31"))
    expect(before.actions.deleteNode).toHaveBeenCalledTimes(1)
    expect(before.actions.createNodeField).not.toHaveBeenCalled()

    const same = setup(markdownNode("2023-11-01"))
    expect(same.actions.createNodeField).toHaveBeenCalledTimes(2)
    expect(same.actions.deleteNode).not.toHaveBeenCalled()
  })

  it("期間外でも親の sourceInstanceName が sample なら残る", () => {
    vi.stubEnv("END_DATE", "2023-11-01")
    const node = markdownNode("2024-01-01")
    const { actions } = setup(node, "sample")

    expect(actions.deleteNode).not.toHaveBeenCalled()
    expect(actions.createNodeField).toHaveBeenCalledTimes(2)
    expect(actions.createNodeField).toHaveBeenNthCalledWith(2, {
      name: "collection",
      node,
      value: "sample",
    })
  })

  it("MarkdownRemark 以外のノードは何もしない", () => {
    const node: FakeNode = { id: "file-1", parent: null, internal: { type: "File" } }
    const { actions, getNode } = setup(node)

    expect(actions.createNodeField).not.toHaveBeenCalled()
    expect(actions.deleteNode).not.toHaveBeenCalled()
    expect(getNode).not.toHaveBeenCalled()
    expect(createFilePath).not.toHaveBeenCalled()
  })
})

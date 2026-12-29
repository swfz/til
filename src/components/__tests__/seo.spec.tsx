import { render } from "@testing-library/react"
import React from "react"

import SEO from "../seo"

vi.mock("gatsby", () => ({
  graphql: vi.fn(),
  useStaticQuery: () => ({
    site: { siteMetadata: { title: "til", description: "site description", social: { twitter: "@example" } } },
  }),
}))

const imageUrl = (name: string) => {
  const content = document.querySelector(`meta[name="${name}"]`)?.getAttribute("content")
  return new URL(content ?? "")
}

describe("SEO", () => {
  it.each(["og:image", "twitter:image"])("%s points to the terminal-image service", name => {
    render(<SEO title="GA4 & BigQueryのメモ" tags={["BigQuery", "GA4"]} />)

    const url = imageUrl(name)
    expect(url.origin + url.pathname).toBe("https://terminal-image.swfz.dev/")
    expect(url.searchParams.get("title")).toBe("GA4 & BigQueryのメモ")
    expect(url.searchParams.get("bottom_line_texts")).toBe("BigQuery,GA4")
  })

  it("omits the tags parameter when there are no tags", () => {
    render(<SEO title="All posts" />)

    expect(imageUrl("og:image").searchParams.has("bottom_line_texts")).toBe(false)
  })
})

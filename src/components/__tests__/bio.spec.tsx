import { render, screen } from "@testing-library/react"
import { useStaticQuery } from "gatsby"
import React from "react"

import Bio from "../bio"

vi.mock("gatsby", () => ({
  graphql: vi.fn(),
  useStaticQuery: vi.fn(),
  Link: ({ to, children }: { to: string; children: React.ReactNode }) => <a href={to}>{children}</a>,
}))
vi.mock("gatsby-plugin-image", () => ({
  GatsbyImage: ({ alt }: { alt: string }) => <img data-testid="avatar" alt={alt} />,
}))

const renderBio = (site: Queries.BioQuery["site"]) => {
  const data: Queries.BioQuery = { avatar: null, site }
  vi.mocked(useStaticQuery).mockReturnValue(data)
  return render(<Bio />)
}

const hrefs = () => screen.getAllByRole("link").map(link => link.getAttribute("href"))

describe("Bio", () => {
  it("siteMetadata の著者名と SNS アカウントへのリンクを表示する", () => {
    renderBio({
      siteMetadata: {
        author: { name: "alice", summary: null },
        social: { twitter: "alice_tw", github: "alice_gh" },
      },
    })

    expect(screen.getByText("alice")).toBeVisible()
    expect(screen.getByTestId("avatar")).toHaveAttribute("alt", "alice")
    expect(hrefs()).toEqual(["https://twitter.com/alice_tw", "https://github.com/alice_gh", "/rss.xml"])
  })

  it.each([
    ["site が null", null],
    ["siteMetadata が null", { siteMetadata: null }],
    ["author と social が null", { siteMetadata: { author: null, social: null } }],
  ])("%s でも例外にならず、アカウント名なしで表示する", (_, site) => {
    renderBio(site)

    expect(screen.getByRole("heading", { name: "Profile" })).toBeVisible()
    expect(screen.getByTestId("avatar")).toHaveAttribute("alt", "")
    expect(hrefs()).toEqual(["https://twitter.com/", "https://github.com/", "/rss.xml"])
  })
})

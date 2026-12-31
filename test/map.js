import { expect } from "chai"

import wdk from "../lib/wdk.js"
import * as wds from "../lib/wikidata-wrapper.js"
import { readFile } from "node:fs/promises"

const { WikidataConceptSchemeSet } = wds

let Q42
let Q42concept
let Q42mappings


describe("mapEntity", () => {

  before(async () => {
    let fileUrl
    fileUrl = new URL("./Q42.json", import.meta.url)
    Q42 = JSON.parse(await readFile(fileUrl, "utf8"))

    fileUrl = new URL("./Q42.jskos.json", import.meta.url)
    Q42concept = JSON.parse(await readFile(fileUrl, "utf8"))

    fileUrl = new URL("./Q42.mappings.json", import.meta.url)
    Q42mappings = JSON.parse(await readFile(fileUrl, "utf8"))
  })

  it("map(Simple)Entity", done => {
    expect(wds.mapSimpleEntity(wdk.simplify.entity(Q42))).deep.equal(Q42concept)
    expect(wds.mapEntity(Q42)).deep.equal(Q42concept)
    done()
  })

  it("mapLabels", done => {
    expect(wds.mapLabels(undefined)).deep.equal({})

    const labels = { xx: { language: "xx", value: "Y" } }
    const expected = { prefLabel: { xx: "Y" } }
    expect(wds.mapLabels(labels)).deep.equal(expected)

    done()
  })

  it("combines claims from properties mapped to the same field", () => {
    const claims = { P31: ["Q1"], P279: ["Q2", "Q3"], P361: ["Q4"] }
    expect(wds.mapSimpleClaims(claims)).deep.equal({
      broader: ["Q1", "Q2", "Q3", "Q4"].map(wds.mapIdentifier),
    })
  })

  it("reuses claim mappings across entities without changing their transforms", () => {
    const claims = {
      P31: ["Q5"],
      P18: ["A B.jpg", "C.png"],
      P856: ["https://example.org/", "https://example.com/"],
      P625: [[51, 10], [52, 11]],
      P999999: ["ignored"],
    }
    const expected = {
      broader: [wds.mapIdentifier("Q5")],
      depiction: [
        "http://commons.wikimedia.org/wiki/Special:FilePath/A%20B.jpg",
        "http://commons.wikimedia.org/wiki/Special:FilePath/C.png",
      ],
      url: "https://example.org/",
      location: { type: "Point", coordinates: [10, 51] },
    }
    expect(wds.mapSimpleClaims(claims)).deep.equal(expected)
    expect(wds.mapSimpleClaims(claims)).deep.equal(expected)
  })

  it("mapMappingClaims", async () => {
    expect(wds.mapMappingClaims(Q42.claims)).deep.equal([])

    const fileUrl = new URL("./schemes.json", import.meta.url)
    const jsonSchemes = JSON.parse(await readFile(fileUrl, "utf8"))
    const schemes = new WikidataConceptSchemeSet(jsonSchemes)
    expect(wds.mapMappingClaims(Q42.claims, { schemes })).deep.equal(Q42mappings)
  })
})

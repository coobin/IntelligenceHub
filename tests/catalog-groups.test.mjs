import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const source = readFileSync(new URL("../app.js", import.meta.url), "utf8");
const slice = (from, until) => source.slice(source.indexOf(from), source.indexOf(until));
const helpers = [
  slice("function entryItems(", "function togglePinEntry("),
  slice("function findCatalogMatches(", "function hideCommandMatches("),
  slice("function escapeHtml(", "function applyBranding("),
  slice("function renderGroupCard(", "let chatConversationId")
].join("\n");

function fixture() {
  const group = { type: "group", name: "Finance", url: "", links: [
    { name: "A & B", url: "https://example.com/a" },
    { name: "Projects", url: "https://example.com/b" }
  ] };
  const state = {
    catalog: [{ id: "tools", items: [group, { name: "Single", url: "https://example.com/" }] }],
    pinnedNames: ["Projects", "A & B"], localClicks: {}
  };
  const ctx = vm.createContext({ state, SEARCH_ALIAS_KEYWORDS: {}, getIcon: () => "wallet" });
  vm.runInContext(helpers, ctx);
  return { ctx, state, group };
}

test("directory groups stay intact while search and pins point at individual links", () => {
  const { ctx, state } = fixture();
  assert.equal(state.catalog[0].items.length, 2);
  assert.equal(ctx.flattenCatalogItems().length, 3);
  assert.equal(ctx.findCatalogMatches("Finance").length, 2);
  assert.equal(ctx.findCatalogMatches("Projects")[0].item.url, "https://example.com/b");
  assert.deepEqual(Array.from(ctx.getValidPinnedEntries(), e => e.item.url),
    ["https://example.com/b", "https://example.com/a"]);
});

test("only group destinations are clickable, independently tracked and escaped", () => {
  const { ctx, group } = fixture();
  group.links.push(null, { name: "invalid", url: "javascript:alert(1)" });
  const html = ctx.renderCard(group);
  assert.doesNotMatch(html, /resource-card-link|javascript:|invalid/);
  assert.equal(html.match(/target="_blank" rel="noopener noreferrer"/g).length, 2);
  assert.match(html, /data-track-name="A &amp; B"/);
  assert.match(html, /data-pin-name="Projects" aria-pressed="true"/);
  assert.match(ctx.renderCard({ name: "Single", type: "website", url: "https://example.com/" }), /resource-card-link/);
});

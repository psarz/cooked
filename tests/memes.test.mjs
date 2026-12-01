import test from "node:test";
import assert from "node:assert/strict";
import { memes, filterMemes, shuffled, parseFavorites, collageItems, memeSvg } from "../memes.mjs";

test("search matches captions, ignores case and whitespace, and combines with category", () => {
  const found = filterMemes(memes, "tech", "  TIMEZONE  ", new Set());
  assert.deepEqual(found.map(meme => meme.id), ["css"]);
  assert.deepEqual(filterMemes(memes, "work", "timezone", new Set()), []);
});

test("saved filter and search both apply to the stash", () => {
  const favorites = new Set(["css", "available"]);
  assert.deepEqual(filterMemes(memes, "saved", "soul", favorites).map(meme => meme.id), ["available"]);
  assert.equal(filterMemes(memes, "saved", "", new Set()).length, 0);
});

test("stash parsing removes stale and duplicate IDs but surfaces corrupt data", () => {
  assert.deepEqual([...parseFavorites('["css","removed","css"]')], ["css"]);
  assert.deepEqual([...parseFavorites(null)], []);
  for (const value of ['{"css":true}', '["css",2]', "invalid", "null"]) {
    assert.throws(() => parseFavorites(value));
  }
});

test("shuffle changes order without losing memes or mutating the source", () => {
  const source = [...memes];
  const result = shuffled(source, () => 0);
  assert.notDeepEqual(result, source);
  assert.deepEqual(source, memes);
  assert.deepEqual(result.map(meme => meme.id).sort(), memes.map(meme => meme.id).sort());
});

test("collage exports the full stash or at most six currently visible memes", () => {
  const favorites = new Set(memes.slice(0, 9).map(meme => meme.id));
  assert.deepEqual(collageItems(memes, favorites, []), memes.slice(0, 9));
  const visible = [...memes].reverse();
  assert.deepEqual(collageItems(memes, new Set(), visible), visible.slice(0, 6));
  assert.deepEqual(collageItems(memes, new Set(), []), []);
});

test("all original illustrations render self-contained SVGs and escape text", () => {
  for (const meme of memes) {
    const svg = memeSvg(meme);
    assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
    assert.ok(!svg.includes("undefined"));
    assert.ok(!svg.includes("NaN"));
    assert.ok(!svg.includes("<image"));
  }
  const svg = memeSvg({ ...memes[0], top: "<script> & hello" });
  assert.ok(svg.includes("&lt;script&gt; &amp; hello"));
  assert.ok(!svg.includes("<script>"));
});

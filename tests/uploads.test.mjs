import test from "node:test";
import assert from "node:assert/strict";
import { memes, parseFavorites, filterMemes } from "../memes.mjs";
import { parseRepository, validateManifest, validateImageFile, loadUploads, uploadedMeme, uploadToGitHub, maxFileSize } from "../uploads.mjs";

const record = {
  id: "upload-35ad6600-1c96-432e-b2d1-1f74c8177ea8",
  title: "Current mood: <very cooked> [skip ci]",
  category: "life",
  src: "uploads/35ad6600-1c96-432e-b2d1-1f74c8177ea8.webp",
  width: 800,
  height: 600,
  createdAt: "2026-12-01T10:00:00.000Z",
};
const previous = {
  ...record,
  title: "Mood: caf\u00e9 \u2615",
  id: "upload-4969a7a6-6b43-4fdc-b497-bb23d7dd409d",
  src: "uploads/4969a7a6-6b43-4fdc-b497-bb23d7dd409d.webp",
};
const manifest = { version: 1, memes: [previous] };
const options = () => ({
  repository: "psarz/meme-wall",
  branch: "",
  token: "test-only-mock-token",
  record: { ...record },
  blob: new Blob([new Uint8Array([1, 2, 3])], { type: "image/webp" }),
});

function github({ index = manifest, missing = false, privateRepo = false, push = true, refStatus = 200, networkFailure = false } = {}) {
  const calls = [];
  const fetcher = async (url, init) => {
    calls.push({ url, ...init, body: init.body ? JSON.parse(init.body) : undefined });
    const path = new URL(url).pathname.replace("/repos/psarz/meme-wall", "");
    let data;
    if (!path) data = { private: privateRepo, default_branch: "main", permissions: { push } };
    else if (path === "/git/ref/heads/main") data = { object: { sha: "parent-sha" } };
    else if (path === "/git/commits/parent-sha") data = { tree: { sha: "base-tree" } };
    else if (path === "/contents/uploads/index.json") {
      assert.equal(new URL(url).searchParams.get("ref"), "parent-sha");
      if (missing) return Response.json({ message: "Not Found" }, { status: 404 });
      data = { type: "file", encoding: "base64", content: Buffer.from(JSON.stringify(index)).toString("base64") };
    } else if (path === "/git/blobs") data = { sha: "image-sha" };
    else if (path === "/git/trees") data = { sha: "new-tree" };
    else if (path === "/git/commits") data = { sha: "new-commit" };
    else if (path === "/git/refs/heads/main") {
      if (networkFailure) throw new TypeError("Network interrupted");
      return Response.json({ object: { sha: "new-commit" } }, { status: refStatus });
    } else throw new Error(`Unexpected request: ${path}`);
    return Response.json(data);
  };
  return { calls, fetcher };
}

test("repository input accepts GitHub repository URLs but not accounts or credential destinations", () => {
  assert.equal(parseRepository(" https://github.com/psarz/memes.git/ "), "psarz/memes");
  assert.equal(parseRepository("github.com/psarz/memes"), "psarz/memes");
  for (const input of ["github.com/psarz", "https://evil.example/owner/repo", "psarz/../repo", "psarz/repo?x=1", "psarz/repo/tree/main", "psarz/.."]) {
    assert.throws(() => parseRepository(input));
  }
});

test("manifest rejects unsafe paths, malformed metadata, and duplicate entries", () => {
  assert.equal(validateManifest(manifest), manifest);
  for (const bad of [
    { ...record, src: "https://example.com/image.webp" },
    { ...record, src: "uploads/../index.html" },
    { ...record, category: "__proto__" },
    { ...record, width: 0 },
    { ...record, height: 1601 },
    { ...record, title: "" },
    { ...record, createdAt: "invalid" },
  ]) assert.throws(() => validateManifest({ version: 1, memes: [bad] }));
  assert.throws(() => validateManifest({ version: 1, memes: [record, record] }));
  assert.throws(() => validateManifest([]));
});

test("uploaded memes keep aspect ratio and support search and persistent favorites", () => {
  const uploaded = uploadedMeme(record);
  assert.equal(uploaded.height, 300);
  const collection = [uploaded, ...memes];
  const favorites = parseFavorites(JSON.stringify([uploaded.id]), collection);
  assert.deepEqual(filterMemes(collection, "saved", "CURRENT MOOD", favorites), [uploaded]);
});

test("image validation checks bytes rather than trusting a supplied MIME type", () => {
  const file = { size: 12, type: "image/png" };
  validateImageFile(file, new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]));
  validateImageFile(file, new Uint8Array([255, 216, 255, 0]));
  validateImageFile(file, new TextEncoder().encode("RIFF1234WEBP"));
  assert.throws(() => validateImageFile(file, new TextEncoder().encode("<svg></svg>")));
  assert.throws(() => validateImageFile({ size: maxFileSize + 1 }, new Uint8Array([255, 216, 255])));
  assert.throws(() => validateImageFile({ size: 0 }, new Uint8Array([255, 216, 255])));
});

test("published upload loading is relative and surfaces missing or corrupt indexes", async () => {
  const loaded = await loadUploads(async (url, init) => {
    assert.equal(url, "./uploads/index.json");
    assert.equal(init.cache, "no-cache");
    return Response.json(manifest);
  });
  assert.deepEqual(loaded, [previous]);
  await assert.rejects(loadUploads(async () => Response.json({}, { status: 404 })), /HTTP 404/);
  await assert.rejects(loadUploads(async () => Response.json({ version: 2 })), /unsupported format/);
});

test("upload commits image and merged index atomically without overwriting unrelated files", async () => {
  const { calls, fetcher } = github();
  const progress = [];
  const result = await uploadToGitHub({ ...options(), onProgress: message => progress.push(message) }, fetcher);
  assert.equal(result.commitUrl, "https://github.com/psarz/meme-wall/commit/new-commit");
  assert.ok(progress.length >= 3);
  for (const call of calls) {
    assert.ok(call.url.startsWith("https://api.github.com/repos/psarz/meme-wall"));
    assert.equal(call.headers.Authorization, "Bearer test-only-mock-token");
    assert.equal(call.redirect, "error");
  }
  const tree = calls.find(call => call.url.endsWith("/git/trees")).body;
  assert.equal(tree.base_tree, "base-tree");
  assert.equal(tree.tree.length, 2);
  assert.deepEqual(tree.tree[0], { path: record.src, mode: "100644", type: "blob", sha: "image-sha" });
  const savedManifest = JSON.parse(tree.tree[1].content);
  assert.deepEqual(savedManifest.memes, [record, previous]);
  assert.ok(!JSON.stringify(tree).includes("test-only-mock-token"));
  const commit = calls.find(call => call.url.endsWith("/git/commits")).body;
  assert.deepEqual(commit.parents, ["parent-sha"]);
  assert.equal(commit.tree, "new-tree");
  assert.ok(!commit.message.includes("[skip ci]"));
  assert.equal(calls.at(-1).method, "PATCH");
  assert.deepEqual(calls.at(-1).body, { sha: "new-commit", force: false });
});

test("first upload initializes a missing remote index", async () => {
  const { calls, fetcher } = github({ missing: true });
  await uploadToGitHub(options(), fetcher);
  const tree = calls.find(call => call.url.endsWith("/git/trees")).body;
  assert.deepEqual(JSON.parse(tree.tree[1].content).memes, [record]);
});

test("private repositories, missing permissions, and corrupt indexes stop before any writes", async () => {
  for (const config of [{ privateRepo: true }, { push: false }, { index: { version: 1, memes: [{ invalid: true }] } }]) {
    const { calls, fetcher } = github(config);
    await assert.rejects(uploadToGitHub(options(), fetcher));
    assert.ok(calls.every(call => call.method === "GET"));
  }
  const { calls, fetcher } = github();
  await assert.rejects(uploadToGitHub({ ...options(), repository: "https://evil.example/owner/repo" }, fetcher));
  assert.equal(calls.length, 0);
});

test("authentication and branch update failures don't report success or force a push", async () => {
  await assert.rejects(uploadToGitHub(options(), async () => Response.json({}, { status: 401 })), /rejected the token/);
  for (const status of [403, 409, 422]) {
    const { calls, fetcher } = github({ refStatus: status });
    await assert.rejects(uploadToGitHub(options(), fetcher));
    assert.equal(calls.at(-1).body.force, false);
  }
  const { fetcher } = github({ networkFailure: true });
  await assert.rejects(uploadToGitHub(options(), fetcher), /commit may have succeeded/);
});

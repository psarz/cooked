import { categories } from "./memes.mjs";

export const manifestPath = "uploads/index.json";
export const maxFileSize = 5 * 1024 * 1024;
const uuidPattern = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const uploadId = new RegExp(`^upload-${uuidPattern}$`);

export function parseRepository(value) {
  const repository = value.trim().replace(/^https:\/\/github\.com\//i, "").replace(/^github\.com\//i, "").replace(/\/$/, "").replace(/\.git$/, "");
  const match = /^([a-z0-9](?:[a-z0-9-]{0,38}))\/([a-z0-9_.-]{1,100})$/i.exec(repository);
  if (!match || match[2] === "." || match[2] === "..") {
    throw new Error("Enter a GitHub repository as owner/repository, not an account or another website.");
  }
  return `${match[1]}/${match[2]}`;
}

function validateTitle(title) {
  if (typeof title !== "string" || !title.trim() || title.length > 100 || /[\u0000-\u001f]/.test(title)) {
    throw new Error("Give your meme a title between 1 and 100 characters.");
  }
}

export function validateManifest(value) {
  if (!value || value.version !== 1 || !Array.isArray(value.memes)) {
    throw new Error("The uploaded meme index has an unsupported format. Nothing was overwritten.");
  }
  const ids = new Set();
  for (const meme of value.memes) {
    if (!meme || typeof meme.id !== "string" || !uploadId.test(meme.id) || ids.has(meme.id)) {
      throw new Error("The uploaded meme index has an invalid or duplicate ID.");
    }
    validateTitle(meme.title);
    if (!Object.hasOwn(categories, meme.category) ||
        !["png", "jpg", "webp"].some(extension => meme.src === `uploads/${meme.id.slice(7)}.${extension}`) ||
        !Number.isInteger(meme.width) || !Number.isInteger(meme.height) ||
        meme.width < 1 || meme.height < 1 || Math.max(meme.width, meme.height) > 1600 ||
        typeof meme.createdAt !== "string" || !Number.isFinite(Date.parse(meme.createdAt))) {
      throw new Error("The uploaded meme index contains invalid metadata or an unsafe image path.");
    }
    ids.add(meme.id);
  }
  return value;
}

export function uploadedMeme(record) {
  return { ...record, top: record.title, bottom: "", height: Math.max(1, Math.round(record.height / record.width * 400)) };
}

export async function loadUploads(fetcher = fetch) {
  const response = await fetcher(`./${manifestPath}`, { cache: "no-cache", signal: AbortSignal.timeout(15_000) });
  if (!response.ok) throw new Error(`Couldn't load uploaded memes (HTTP ${response.status}). Reload to retry.`);
  return validateManifest(await response.json()).memes;
}

export function validateImageFile(file, bytes) {
  if (!file || file.size < 1 || file.size > maxFileSize) {
    throw new Error("Choose an image larger than 0 bytes and no larger than 5 MB.");
  }
  const png = bytes.length >= 8 && [137, 80, 78, 71, 13, 10, 26, 10].every((byte, i) => bytes[i] === byte);
  const jpeg = bytes.length >= 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  const webp = bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  if (!png && !jpeg && !webp) throw new Error("Choose a PNG, JPEG, or WebP image. SVG and GIF files aren't supported.");
}

export async function prepareUpload(file, title, category) {
  validateTitle(title);
  if (!Object.hasOwn(categories, category)) throw new Error("Choose one of the wall's categories.");
  if (!file || file.size < 1 || file.size > maxFileSize) {
    throw new Error("Choose a PNG, JPEG, or WebP image no larger than 5 MB.");
  }
  validateImageFile(file, new Uint8Array(await file.slice(0, 12).arrayBuffer()));
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("That image couldn't be decoded. Try a different PNG, JPEG, or WebP file.");
  }
  try {
    if (bitmap.width * bitmap.height > 20_000_000) throw new Error("Choose an image no larger than 20 megapixels.");
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser doesn't support image processing.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/webp", 0.88));
    if (!blob) throw new Error("Your browser couldn't prepare the image. Try another image.");
    if (blob.size > maxFileSize) throw new Error("The processed image is too large. Choose a smaller image.");
    const uuid = crypto.randomUUID();
    const record = {
      id: `upload-${uuid}`,
      title: title.trim(),
      category,
      src: `uploads/${uuid}.${blob.type === "image/webp" ? "webp" : "png"}`,
      width: canvas.width,
      height: canvas.height,
      createdAt: new Date().toISOString(),
    };
    validateManifest({ version: 1, memes: [record] });
    return { record, blob };
  } finally {
    bitmap.close();
  }
}

function base64(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

class GitHubError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export async function uploadToGitHub({ repository, branch, token, record, blob, onProgress = () => {} }, fetcher = fetch) {
  const repo = parseRepository(repository);
  if (typeof token !== "string" || !token.trim()) throw new Error("Enter a GitHub token with Contents: read and write for this repository.");
  validateManifest({ version: 1, memes: [record] });
  if (!blob || blob.size < 1 || blob.size > maxFileSize) throw new Error("The prepared image is missing or too large.");
  const root = `https://api.github.com/repos/${repo}`;
  async function request(path, method = "GET", body, allowMissing = false) {
    const response = await fetcher(`${root}${path}`, {
      method,
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token.trim()}`,
        "X-GitHub-Api-Version": "2026-03-10",
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(30_000),
    });
    if (allowMissing && response.status === 404) return null;
    if (!response.ok) {
      const messages = {
        401: "GitHub rejected the token. Check it or create a new fine-grained token.",
        403: "GitHub blocked this request. Check Contents: read and write, repository rules, organization approval, and API limits.",
        404: "GitHub couldn't find the repository or branch, or your token can't access it.",
        409: "The branch changed or the repository is empty. Check GitHub before retrying.",
        422: "GitHub rejected the update. The branch may have changed or require pull requests. Check GitHub before retrying.",
        429: "GitHub's API limit was reached. Wait before trying again.",
      };
      throw new GitHubError(response.status, messages[response.status] ?? `GitHub returned HTTP ${response.status}. Check the repository before retrying.`);
    }
    return response.json();
  }

  onProgress("Checking repository access...");
  const info = await request("");
  if (info.private !== false) throw new Error("Use a public repository for the public meme wall. Don't upload private images.");
  if (info.archived) throw new Error("This repository is archived. Choose a writable repository.");
  if (info.permissions?.push === false) throw new Error("Your GitHub account doesn't have write access to this repository.");
  const targetBranch = branch.trim() || info.default_branch;
  if (typeof targetBranch !== "string" || !targetBranch || /[\s~^:?*[\]\\]/.test(targetBranch) ||
      targetBranch.includes("..") || targetBranch.includes("@{") ||
      targetBranch.split("/").some(part => !part || part.startsWith(".") || part.endsWith(".") || part.endsWith(".lock"))) {
    throw new Error("Enter an existing, valid Git branch name, or leave it blank for the default branch.");
  }
  const branchPath = targetBranch.split("/").map(encodeURIComponent).join("/");
  const head = await request(`/git/ref/heads/${branchPath}`);
  const parent = await request(`/git/commits/${head.object.sha}`);
  const existing = await request(`/contents/${manifestPath}?ref=${encodeURIComponent(head.object.sha)}`, "GET", undefined, true);
  let manifest = { version: 1, memes: [] };
  if (existing) {
    if (existing.type !== "file" || existing.encoding !== "base64" || typeof existing.content !== "string") {
      throw new Error("GitHub couldn't return the meme index as a file. Nothing was overwritten.");
    }
    manifest = validateManifest(JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(
      Uint8Array.from(atob(existing.content.replace(/\s/g, "")), char => char.charCodeAt(0))
    )));
  }
  if (manifest.memes.some(meme => meme.id === record.id)) throw new Error("This upload already exists. Reload the wall before trying again.");
  onProgress("Saving your image to GitHub...");
  const image = await request("/git/blobs", "POST", {
    content: base64(new Uint8Array(await blob.arrayBuffer())),
    encoding: "base64",
  });
  const nextManifest = { version: 1, memes: [record, ...manifest.memes] };
  const tree = await request("/git/trees", "POST", {
    base_tree: parent.tree.sha,
    tree: [
      { path: record.src, mode: "100644", type: "blob", sha: image.sha },
      { path: manifestPath, mode: "100644", type: "blob", content: `${JSON.stringify(nextManifest, null, 2)}\n` },
    ],
  });
  const commit = await request("/git/commits", "POST", {
    message: "Add meme to the wall\n\nCo-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>",
    tree: tree.sha,
    parents: [head.object.sha],
  });
  onProgress("Publishing the image and wall index together...");
  try {
    await request(`/git/refs/heads/${branchPath}`, "PATCH", { sha: commit.sha, force: false });
  } catch (error) {
    if (error instanceof GitHubError) throw error;
    throw new Error("Couldn't confirm the final GitHub save. Check the repository before retrying; the commit may have succeeded.", { cause: error });
  }
  return { record, commitUrl: `https://github.com/${repo}/commit/${commit.sha}`, branch: targetBranch };
}

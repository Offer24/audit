#!/usr/bin/env node
/**
 * sync.mjs - يزامن صفحة المنتجات مع متجر Beacons وينشر التغيير على Offer24/audit
 *
 * الأوضاع:
 *   node sync.mjs --snapshot live.json [--token-file FILE] [--dry-run]
 *       يقرا لقطة المنتجات الحية من Beacons، يقارنها بـ products/data.json في الريبو،
 *       يضيف الجديد (مع صورته)، يعلّم المختفي «مش متاح»، يبني index.html، ويعمل كوميت واحد.
 *       لو مفيش تغيير ميعملش كوميت.
 *
 *   node sync.mjs --deploy [--token-file FILE]
 *       يرفع الحالة المحلية زي ما هي (أول مرة أو إصلاح).
 *
 *   node sync.mjs --fetch ...
 *       يحاول يجيب المنتجات مباشرة من Beacons. Beacons بيرفض الطلبات من السيرفر (403)،
 *       فالأغلب هيفشل، وساعتها استخدم --snapshot من متصفح.
 *
 * القفل: refs/heads/sync-lock على الريبو نفسه (ذرّي، ومش بيعمل كوميت). لو الوكيل اللي ماسكه
 * وقع، القفل بيتمسح أوتوماتيك بعد 15 دقيقة.
 *
 * ممنوع الحذف: أي منتج مش موجود في اللقطة بيعلّم available=false وبيفضل في الصفحة.
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync, readdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "./build.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = process.env.SYNC_REPO || "Offer24/audit";
const BRANCH = process.env.SYNC_BRANCH || "main";
const DIR = "products";
const LOCK_REF = "refs/heads/sync-lock";
const LOCK_TTL_MIN = 15;

const argv = process.argv.slice(2);
const flag = (n) => argv.includes(n);
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : d; };

const tokenFile = opt("--token-file") || process.env.GITHUB_TOKEN_FILE;
const token = process.env.GITHUB_TOKEN || (tokenFile && existsSync(tokenFile) ? readFileSync(tokenFile, "utf8").trim() : "");
const dryRun = flag("--dry-run");
if (!token) {
    console.error(JSON.stringify({ error: "no_token", hint: "مرّر --token-file بمسار ملف التوكن من الخزنة (tools vault write-file)، أو GITHUB_TOKEN في البيئة." }));
    process.exit(2);
}

const API = "https://api.github.com";
const H = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "User-Agent": "instinct-products-sync",
    "X-GitHub-Api-Version": "2022-11-28",
};

async function gh(path, init = {}) {
    const res = await fetch(API + path, { ...init, headers: { ...H, ...(init.headers || {}) } });
    const text = await res.text();
    let body = null;
    try { body = text ? JSON.parse(text) : null; } catch { body = { raw: text.slice(0, 300) }; }
    if (!res.ok) {
        const err = new Error(`${init.method || "GET"} ${path} -> ${res.status}`);
        err.status = res.status;
        err.body = body;
        throw err;
    }
    return body;
}

const gitBlobSha = (buf) => createHash("sha1").update(Buffer.concat([Buffer.from(`blob ${buf.length}\0`), buf])).digest("hex");

async function getHead() {
    const ref = await gh(`/repos/${REPO}/git/ref/heads/${BRANCH}`);
    return ref.object.sha;
}

async function readRemoteFile(path) {
    try {
        const f = await gh(`/repos/${REPO}/contents/${path}?ref=${BRANCH}`);
        return { sha: f.sha, content: Buffer.from(f.content || "", "base64") };
    } catch (e) {
        if (e.status === 404) return null;
        throw e;
    }
}

async function acquireLock() {
    const head = await getHead();
    for (let attempt = 0; attempt < 2; attempt++) {
        try {
            await gh(`/repos/${REPO}/git/refs`, {
                method: "POST",
                body: JSON.stringify({ ref: LOCK_REF, sha: head }),
            });
            return { held: true, how: "created" };
        } catch (e) {
            if (e.status !== 422) throw e;
            const ref = await gh(`/repos/${REPO}/git/ref/${LOCK_REF}`).catch(() => null);
            if (!ref) continue;
            const commit = await gh(`/repos/${REPO}/git/commits/${ref.object.sha}`).catch(() => null);
            const at = commit && (commit.committer?.date || commit.author?.date);
            const ageMin = at ? (Date.now() - Date.parse(at)) / 60000 : LOCK_TTL_MIN + 1;
            if (ageMin < LOCK_TTL_MIN) {
                return { held: false, how: "busy", ageMin: Math.round(ageMin), sha: ref.object.sha };
            }
            await gh(`/repos/${REPO}/git/refs/${LOCK_REF.replace("refs/", "")}`, { method: "DELETE" }).catch(() => {});
        }
    }
    return { held: false, how: "busy" };
}

async function releaseLock() {
    await gh(`/repos/${REPO}/git/refs/heads/sync-lock`, { method: "DELETE" }).catch(() => {});
}

async function commitFiles(files, message) {
    const head = await getHead();
    const base = await gh(`/repos/${REPO}/git/commits/${head}`);
    const tree = [];
    for (const f of files) {
        const blob = await gh(`/repos/${REPO}/git/blobs`, {
            method: "POST",
            body: JSON.stringify({ content: f.content.toString("base64"), encoding: "base64" }),
        });
        tree.push({ path: f.path, mode: "100644", type: "blob", sha: blob.sha });
    }
    const newTree = await gh(`/repos/${REPO}/git/trees`, {
        method: "POST",
        body: JSON.stringify({ base_tree: base.tree.sha, tree }),
    });
    const commit = await gh(`/repos/${REPO}/git/commits`, {
        method: "POST",
        body: JSON.stringify({ message, tree: newTree.sha, parents: [head] }),
    });
    await gh(`/repos/${REPO}/git/refs/heads/${BRANCH}`, {
        method: "PATCH",
        body: JSON.stringify({ sha: commit.sha, force: false }),
    });
    return { commit: commit.sha, files: files.map((f) => f.path) };
}

const guessCategory = (name) => {
    const n = String(name).toLowerCase();
    if (/(audit|seo|consult|service|retainer)/.test(n)) return "services";
    if (/(colour|color)/.test(n)) return "colouring";
    if (/(tracing|kids|children|counting|alphabet|letter|first-skills|activity)/.test(n)) return "kids";
    if (/(journal|thank-you|gratitude|diary)/.test(n)) return "journals";
    if (/(planner|plan\b|kitchen|goal|calendar|schedule)/.test(n)) return "planners";
    if (/(workbook|brief|binder|system|habit|template|pack)/.test(n)) return "workbooks";
    return "other";
};

const normPrice = (p) => {
    if (p === null || p === undefined) return "";
    return String(p).replace(/[^0-9.]/g, "");
};

function normalizeImage(file) {
    // توجيه الصورة على كانفس موحّد 2:1 عشان كل الكروت تبان زي بعض (best effort)
    try {
        const tmp = resolve(HERE, ".incoming" + (file.path.split(".").pop() ? "." + file.path.split(".").pop() : ".jpg"));
        writeFileSync(tmp, file.content);
        const out = execFileSync("python3", [resolve(HERE, "normalize.py"), tmp], { encoding: "utf8" }).trim().split("\n").pop();
        const outPath = out && out.startsWith("normalized ") ? out.slice("normalized ".length) : tmp;
        const buf = readFileSync(outPath);
        file.path = `${DIR}/img/${file.path.split("/").pop().replace(/\.[^.]+$/, "")}.jpg`;
        file.content = buf;
        try { if (outPath !== tmp) writeFileSync("/dev/null", ""); } catch {}
    } catch (e) {
        // لو مفيش PIL، بنرفع الصورة زي ما هي
    }
}

async function downloadImage(url, id) {
    if (!url) return null;
    try {
        const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0", Accept: "image/*" } });
        if (!res.ok) return null;
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length < 1000) return null;
        let ext = "jpg";
        try {
            const m = /\.(webp|png|jpe?g|gif)(?:$|\?)/i.exec(new URL(url).pathname);
            if (m) ext = m[1].toLowerCase().replace("jpeg", "jpg");
        } catch { /* keep jpg */ }
        return { path: `${DIR}/img/${id}.${ext}`, content: buf };
    } catch {
        return null;
    }
}

function normalizeSnapshot(raw) {
    const arr = Array.isArray(raw) ? raw : Array.isArray(raw?.products) ? raw.products : [];
    return arr
        .map((p) => ({
            id: String(p.id || p.productId || "").trim(),
            name: String(p.name || p.title || "").trim(),
            price: normPrice(p.price ?? p.amount),
            url: String(p.url || p.link || "").trim() || (p.id ? `https://shop.beacons.ai/creatives/${p.id}` : ""),
            image: String(p.image || p.imageUrl || p.img || "").trim(),
        }))
        .filter((p) => p.id && p.name);
}

async function main() {
    const mode = flag("--deploy") ? "deploy" : flag("--fetch") ? "fetch" : "snapshot";
    const lock = await acquireLock();
    if (!lock.held) {
        console.log(JSON.stringify({ skipped: "locked", how: lock.how, ageMin: lock.ageMin ?? null }));
        return;
    }
    try {
        const today = new Date().toISOString().slice(0, 10);
        const remoteData = await readRemoteFile(`${DIR}/data.json`);
        let data = remoteData ? JSON.parse(remoteData.content.toString("utf8")) : JSON.parse(readFileSync(resolve(HERE, "data.json"), "utf8"));
        const changed = [];
        const summary = { mode, added: [], markedUnavailable: [], restored: [], updated: [], imageFailures: [] };

        if (mode === "snapshot" || mode === "fetch") {
            let snapshot;
            if (mode === "fetch") {
                try {
                    const res = await fetch(data.source || "https://beacons.ai/creatives", { headers: { "User-Agent": "Mozilla/5.0" } });
                    if (!res.ok) throw new Error(`beacons ${res.status}`);
                    const html = await res.text();
                    const ids = [...html.matchAll(/shop\.beacons\.ai\/creatives\/([a-f0-9-]{36})/g)].map((m) => m[1]);
                    snapshot = [...new Set(ids)].map((id) => ({ id, name: id, price: "", url: `https://shop.beacons.ai/creatives/${id}` }));
                } catch (e) {
                    console.log(JSON.stringify({ error: "fetch_blocked", detail: String(e.message), hint: "استخدم --snapshot بملف من المتصفح." }));
                    return;
                }
            } else {
                const snapPath = opt("--snapshot");
                if (!snapPath || !existsSync(snapPath)) {
                    console.log(JSON.stringify({ error: "no_snapshot", hint: "--snapshot <file> مطلوب" }));
                    return;
                }
                snapshot = normalizeSnapshot(JSON.parse(readFileSync(snapPath, "utf8")));
            }
            if (!snapshot.length) {
                console.log(JSON.stringify({ error: "empty_snapshot", hint: "اللقطة فاضية، مفيش تغيير اتعمل." }));
                return;
            }

            const byId = new Map(data.products.map((p) => [p.id, p]));
            const liveIds = new Set(snapshot.map((s) => s.id));

            for (const s of snapshot) {
                const existing = byId.get(s.id);
                if (!existing) {
                    const img = await downloadImage(s.image, s.id);
                    if (img) { normalizeImage(img); changed.push(img); }
                    else summary.imageFailures.push(s.id);
                    data.products.push({
                        id: s.id,
                        name: s.name,
                        category: guessCategory(s.name),
                        price: s.price,
                        url: s.url,
                        image: img ? img.path : "",
                        available: true,
                        added: today,
                    });
                    summary.added.push(s.name);
                    continue;
                }
                let touched = false;
                if (s.name && s.name !== existing.name) { existing.name = s.name; touched = true; }
                if (s.price && s.price !== existing.price) { existing.price = s.price; touched = true; }
                if (existing.available === false) { existing.available = true; summary.restored.push(existing.name); touched = true; }
                if (touched) summary.updated.push(existing.name);
            }

            for (const p of data.products) {
                if (!liveIds.has(p.id) && p.available !== false) {
                    p.available = false;
                    p.missingSince = today;
                    summary.markedUnavailable.push(p.name);
                }
            }

            const hasChange = summary.added.length || summary.markedUnavailable.length || summary.restored.length || summary.updated.length;
            if (!hasChange) {
                console.log(JSON.stringify({ noChange: true, products: data.products.length }));
                return;
            }
            data.updated = today;
            const dataBuf = Buffer.from(JSON.stringify(data, null, 2) + "\n");
            const built = build({ dataPath: writeTmp(dataBuf), outPath: resolve(HERE, "index.html") });
            const files = [
                { path: `${DIR}/data.json`, content: dataBuf },
                { path: `${DIR}/index.html`, content: readFileSync(built.outPath) },
                ...changed,
            ];
            if (dryRun) {
                console.log(JSON.stringify({ dryRun: true, ...summary, files: files.map((f) => f.path) }));
                return;
            }
            const res = await commitFiles(files, commitMessage(summary));
            console.log(JSON.stringify({ ...summary, commit: res.commit, files: res.files }));
            return;
        }

        // deploy: ارفع الحالة المحلية زي ما هي
        const localData = JSON.parse(readFileSync(resolve(HERE, "data.json"), "utf8"));
        const built = build({ dataPath: resolve(HERE, "data.json"), outPath: resolve(HERE, "index.html") });
        const files = [
            { path: `${DIR}/data.json`, content: readFileSync(resolve(HERE, "data.json")) },
            { path: `${DIR}/index.html`, content: readFileSync(built.outPath) },
            { path: `${DIR}/build.mjs`, content: readFileSync(resolve(HERE, "build.mjs")) },
            { path: `${DIR}/sync.mjs`, content: readFileSync(resolve(HERE, "sync.mjs")) },
            { path: `${DIR}/normalize.py`, content: readFileSync(resolve(HERE, "normalize.py")) },
        ];
        if (existsSync(resolve(HERE, "README.md"))) files.push({ path: `${DIR}/README.md`, content: readFileSync(resolve(HERE, "README.md")) });
        for (const f of readdirSync(resolve(HERE, "img"))) {
            files.push({ path: `${DIR}/img/${f}`, content: readFileSync(resolve(HERE, "img", f)) });
        }
        const head = await getHead();
        const remoteFiles = {};
        const tree = await gh(`/repos/${REPO}/git/trees/${head}?recursive=1`);
        for (const t of tree.tree || []) remoteFiles[t.path] = t.sha;
        const toPush = files.filter((f) => remoteFiles[f.path] !== gitBlobSha(f.content));
        if (!toPush.length) {
            console.log(JSON.stringify({ noChange: true, products: localData.products.length }));
            return;
        }
        if (dryRun) {
            console.log(JSON.stringify({ dryRun: true, wouldPush: toPush.map((f) => f.path) }));
            return;
        }
        const res = await commitFiles(toPush, `products: deploy pipeline (${localData.products.length} products)`);
        console.log(JSON.stringify({ deployed: res.files, commit: res.commit, products: localData.products.length }));
    } finally {
        await releaseLock();
    }
}

function writeTmp(buf) {
    const p = resolve(HERE, ".data.tmp.json");
    writeFileSync(p, buf);
    return p;
}

function commitMessage(s) {
    const parts = [];
    if (s.added.length) parts.push(`add ${s.added.length} product(s)`);
    if (s.markedUnavailable.length) parts.push(`mark ${s.markedUnavailable.length} unavailable`);
    if (s.restored.length) parts.push(`restore ${s.restored.length}`);
    if (s.updated.length) parts.push(`update ${s.updated.length}`);
    return `products: sync with Beacons (${parts.join(", ") || "no-op"})`;
}

main().catch((e) => {
    console.log(JSON.stringify({ error: "sync_failed", detail: String(e.message), body: e.body || null }));
    process.exitCode = 1;
});

#!/usr/bin/env python3
"""يرفع مجلد dropservice (أو أي مجلد) لريبو Offer24/audit عبر GitHub API بدون git clone.

الاستخدام:
  python3 publish.py --dir /tmp/ds/publish/dropservice --prefix dropservice \
      --token-file /home/sandbox/.vault/<entry>/password --message "رسالة الكوميت"

التوكن: بيتجاب بـ `tools vault write-file --name 'GitHub token Offer24 audit (rotated)' --key password --return-channel telegram`
وامسح الملف بعد الرفع. السكربت بيضيف/يحدّث ملفات بس — مش بيمسح أي حاجة موجودة.
"""
import argparse, base64, json, os, urllib.request

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dir", required=True)
    ap.add_argument("--prefix", default="dropservice")
    ap.add_argument("--token-file", required=True)
    ap.add_argument("--message", default="dropservice: تحديث يومي")
    ap.add_argument("--repo", default="Offer24/audit")
    ap.add_argument("--branch", default="main")
    a = ap.parse_args()
    tok = open(a.token_file).read().strip()
    api = "https://api.github.com/repos/" + a.repo

    def req(method, path, body=None):
        data = json.dumps(body).encode() if body is not None else None
        r = urllib.request.Request(api + path, data=data, method=method, headers={
            "Authorization": "Bearer " + tok, "Accept": "application/vnd.github+json",
            "User-Agent": "instinct-agent", "Content-Type": "application/json"})
        with urllib.request.urlopen(r, timeout=60) as resp:
            return json.loads(resp.read().decode())

    head = req("GET", "/git/ref/heads/" + a.branch)["object"]["sha"]
    tree = req("GET", "/git/commits/" + head)["tree"]["sha"]
    entries = []
    for root, _, files in os.walk(a.dir):
        for f in sorted(files):
            p = os.path.join(root, f)
            rel = a.prefix + "/" + os.path.relpath(p, a.dir)
            blob = req("POST", "/git/blobs", {"content": base64.b64encode(open(p, "rb").read()).decode(), "encoding": "base64"})
            entries.append({"path": rel, "mode": "100644", "type": "blob", "sha": blob["sha"]})
            print("blob", rel)
    nt = req("POST", "/git/trees", {"base_tree": tree, "tree": entries})
    commit = req("POST", "/git/commits", {"message": a.message, "tree": nt["sha"], "parents": [head]})
    req("PATCH", "/git/refs/heads/" + a.branch, {"sha": commit["sha"]})
    print("committed", commit["sha"], "files", len(entries))

if __name__ == "__main__":
    main()

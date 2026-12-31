#!/usr/bin/env python3
"""Trusted publisher computes digests AFTER staging protections."""
import hashlib,json,pathlib,sys
root=pathlib.Path(sys.argv[1]); manifest=json.loads(sys.argv[2])
manifest.update(source_sha=sys.argv[3],workflow_run_id=sys.argv[4],pages={
    p.relative_to(root).as_posix():hashlib.sha256(p.read_bytes()).hexdigest()
    for p in sorted(root.glob("blogs/**/index.html")) if p.is_file()
})
(root/"staging-deployment.json").write_text(json.dumps(manifest,sort_keys=True)+"\n")

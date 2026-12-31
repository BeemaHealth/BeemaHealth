#!/usr/bin/env python3
"""Resolve an immutable current input set, integrate in a disposable checkout."""
import json, os, pathlib, re, subprocess, sys
SHA=re.compile(r"^[0-9a-f]{40}$")
REF=re.compile(r"^refs/heads/staging-input/(?:manual/[a-z0-9-]+|blog/\d{4}-\d{2}-\d{2})$")

def call(args):return subprocess.check_output(args,text=True).strip()
def resolve(repo):
    base=call(["gh","api",f"repos/{repo}/git/ref/heads/main","--jq",".object.sha"])
    prs=json.loads(call(["gh","api","--paginate","--slurp",f"repos/{repo}/pulls?state=open&base=main&per_page=100"]))
    members={}
    for row in (x for page in prs for x in page):
        if row["head"]["repo"] and row["head"]["repo"]["full_name"].lower()==repo.lower() and not row["draft"]:
            members["pr/"+str(row["number"])]=row["head"]["sha"]
    # Read-scoped GitHub token used for listing only; never persisted in the build checkout.
    refs=json.loads(call(["gh","api","--paginate","--slurp",f"repos/{repo}/git/matching-refs/heads/staging-input/"]))
    for row in (x for page in refs for x in page):
        if REF.fullmatch(row["ref"]): members[row["ref"].removeprefix("refs/heads/staging-input/")]=row["object"]["sha"]
    if not SHA.fullmatch(base) or any(not SHA.fullmatch(v) for v in members.values()):raise ValueError("invalid SHA")
    return {"schema":2,"base":base,"members":dict(sorted(members.items()))}

def integrate(path,manifest):
    def git(*args):return call(["git","-C",str(path),*args])
    if git("rev-parse","HEAD")!=manifest["base"]:raise RuntimeError("wrong integration base")
    env={**os.environ,"GIT_AUTHOR_NAME":"Beema Staging","GIT_AUTHOR_EMAIL":"actions@users.noreply.github.com","GIT_COMMITTER_NAME":"Beema Staging","GIT_COMMITTER_EMAIL":"actions@users.noreply.github.com"}
    for key,sha in manifest["members"].items():
        if not SHA.fullmatch(sha):raise RuntimeError("invalid input")
        # Fetch immutable source objects without granting any write credential to the build.
        if subprocess.run(["git","-C",str(path),"cat-file","-e",sha+"^{commit}"],capture_output=True).returncode:
            raise RuntimeError("missing source commit "+key)
        if subprocess.run(["git","-C",str(path),"merge","--no-ff","--no-edit",sha],env=env).returncode:
            subprocess.run(["git","-C",str(path),"merge","--abort"],check=False)
            raise RuntimeError("Integration conflict in "+key+"; prior deployment retained")
    return git("rev-parse","HEAD")

def main():
    action=sys.argv[1]
    if action=="resolve":print(json.dumps(resolve(sys.argv[2]),sort_keys=True,separators=(",",":")))
    elif action=="integrate":print(integrate(pathlib.Path(sys.argv[2]),json.loads(sys.argv[3])))
    else:raise ValueError("invalid action")
if __name__=="__main__":main()

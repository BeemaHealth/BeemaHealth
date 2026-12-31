#!/usr/bin/env python3
"""Publish a named preview snapshot without altering the working tree/index."""
import argparse, os, pathlib, re, subprocess, tempfile

def run(repo,*args,env=None,check=True,stdin=None):
    p=subprocess.run(["git","-C",str(repo),*args],env=env,input=stdin,stdout=subprocess.PIPE,stderr=subprocess.PIPE,check=False)
    if check and p.returncode: raise RuntimeError("git "+args[0]+" failed: "+p.stderr.decode(errors="replace")[:700])
    return p

def out(repo,*args,**kw):return run(repo,*args,**kw).stdout.decode().strip()
def snapshot(repo,name,paths=None,remote="origin"):
    if not re.fullmatch(r"(?:manual/[a-z0-9-]+|blog/\d{4}-\d{2}-\d{2})",name):raise ValueError("invalid staging input name")
    ref="refs/heads/staging-input/"+name
    head=out(repo,"rev-parse","HEAD")
    # Only this dedicated preview branch is updated. Retain its prior commit
    # as an additional parent so every update is an ordinary fast-forward.
    old=out(repo,"ls-remote",remote,ref).split()
    previous=old[0] if old else None
    if previous:
        run(repo,"fetch","--no-tags",remote,ref)
        if out(repo,"rev-parse","FETCH_HEAD")!=previous:raise RuntimeError("preview branch changed, retry")
    with tempfile.TemporaryDirectory() as tmp:
        env={**os.environ,"GIT_INDEX_FILE":str(pathlib.Path(tmp)/"index")}
        run(repo,"read-tree",head,env=env)
        run(repo,"add","-A","--",*(paths if paths is not None else ["."]),env=env)
        changed=run(repo,"diff","--cached","--name-only","-z",head,env=env).stdout.decode().split("\0")
        for name in filter(None,changed):
            if re.search(r"(^|/)(?:\.env(?:\..*)?|\.credentials|patients\.json|[^/]*\.pem|[^/]*\.p12|[^/]*\.key|id_rsa|id_ed25519)(?:/|$)",name,re.I):
                raise RuntimeError("refusing sensitive path: "+name)
        if paths is not None and set(filter(None,changed))!=set(paths):raise RuntimeError("snapshot differs from approved file scope")
        tree=out(repo,"write-tree",env=env)
    if previous and out(repo,"rev-parse",previous+"^{tree}")==tree and head in out(repo,"show","-s","--format=%P",previous).split():return previous
    args=["commit-tree",tree,"-p",head]
    if previous and previous!=head:args+=["-p",previous]
    sha=out(repo,*args,"-m","Staging input "+ref)
    run(repo,"push",remote,sha+":"+ref)
    if out(repo,"ls-remote",remote,ref).split()[0]!=sha:raise RuntimeError("preview registration not verified")
    return sha

def remove(repo,name,expected,remote="origin"):
    if not re.fullmatch(r"(?:manual/[a-z0-9-]+|blog/\d{4}-\d{2}-\d{2})",name):raise ValueError("invalid staging input")
    ref="refs/heads/staging-input/"+name
    old=out(repo,"ls-remote",remote,ref).split()
    if not old:return
    if old[0]!=expected:raise RuntimeError("preview changed; refusing to remove newer revision")
    # Git's explicit lease protects the named ephemeral input only; never
    # rewrites main, and only deletes the exact registered revision.
    run(repo,"push","--force-with-lease="+ref+":"+expected,remote,":"+ref)

if __name__=="__main__":
    ap=argparse.ArgumentParser();ap.add_argument("--repo",default=".");ap.add_argument("--name",required=True);ap.add_argument("--clear",action="store_true");ap.add_argument("paths",nargs="*");a=ap.parse_args()
    if a.clear:
        ref="refs/heads/staging-input/"+a.name
        old=out(a.repo,"ls-remote","origin",ref).split()
        if old:remove(a.repo,a.name,old[0])
    else:print(snapshot(a.repo,a.name,a.paths or None))

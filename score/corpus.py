import sys,json,re,subprocess,os,hashlib
D=sys.argv[1]; out=D+"/mmd"; os.makedirs(out,exist_ok=True)
def flow(s):
    body=re.sub(r"\A\s*---.*?\n---\s*\n","",s,flags=re.S)
    lines=[l.strip() for l in body.splitlines() if l.strip() and not l.strip().startswith("%%")]
    return bool(lines) and re.match(r"(graph|flowchart)\b",lines[0]) is not None
docs=open(D+"/docs.md").read()
n=0; seen=set()
for m in re.finditer(r"```mermaid(?:-example)?[^\n]*\n(.*?)```",docs,re.S):
    s=m.group(1)
    if flow(s) and s not in seen:
        seen.add(s); n+=1; open(f"{out}/docs-{n:02}.mmd","w").write(s)
print("docs",n)
k=0; repos=set()
for hit in json.load(open(D+"/search.json")):
    if k>=40: break
    repo=hit["repository"]["nameWithOwner"]
    if repo in repos or repo.startswith(("mermaid-js/","lucianfialho/")): continue
    ref=hit["url"].split("/blob/")[1].split("/")[0]
    r=subprocess.run(["gh","api",f"repos/{repo}/contents/{hit['path']}?ref={ref}","-H","Accept: application/vnd.github.raw"],capture_output=True)
    if r.returncode: continue
    try: s=r.stdout.decode()
    except: continue
    if flow(s) and 80<len(s)<6000 and s not in seen:
        seen.add(s); repos.add(repo); k+=1; open(f"{out}/gh-{k:02}.mmd","w").write(s)
print("github",k)

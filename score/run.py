import sys,os,subprocess,json,glob
corpus,hemo,off=sys.argv[1:4]; res={}
for f in sorted(glob.glob(corpus+"/mmd/*.mmd")):
    n=os.path.basename(f)[:-4]; r={"src":open(f).read()}
    for k,b in (("hemo",hemo),("off",off)):
        try:
            p=subprocess.run([b,f],capture_output=True,timeout=10)
            r[k]=p.stdout.decode("utf8","replace") if p.returncode==0 else None
        except subprocess.TimeoutExpired: r[k]=None
    res[n]=r
json.dump(res,open(corpus+"/out.json","w"))
print(len(res),"hemo ok",sum(1 for r in res.values() if r["hemo"]),"off ok",sum(1 for r in res.values() if r["off"]))

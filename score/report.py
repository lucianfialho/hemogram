import json,sys,collections,statistics,re
D=sys.argv[1]
m=json.load(open(D+"/measures.json")); src=json.load(open(D+"/out.json"))
ref={n:r["mermaid"] for n,r in m.items() if "mermaid" in r}
print("corpus",len(m),"| mermaid.js desenha",len(ref))
def diff(a,b):
    x,y=collections.Counter(a),collections.Counter(b)
    return sum(((x-y)+(y-x)).values())/max(1,len(b))
def inverted(a,b):
    keys=[k for k in a if k in b and a[k] is not None and b[k] is not None]
    pairs=[(i,j) for x,i in enumerate(keys) for j in keys[x+1:] if abs(b[i]-b[j])>10]
    return sum((a[i]-a[j])*(b[i]-b[j])<0 for i,j in pairs)/len(pairs) if pairs else 0
for t in ("hemo","off"):
    worst=sorted(((inverted(m[n][t]["places"],ref[n]["places"]),n) for n in ref if t in m[n]),reverse=True)
    print(t,"ordem invertida >10%:",sum(v>0.1 for v,_ in worst),[(n,round(v,2)) for v,n in worst[:6]])
both=[n for n in ref if "hemo" in m[n] and "off" in m[n]]
print("os tres desenham",len(both))
for t in ("mermaid","hemo","off"):
    ok=[n for n in ref if t in m[n]]
    bad=lambda k:sum(1 for n in ok if m[n][t][k]>0)
    wrongtext=sum(1 for n in ok if diff(m[n][t]["text"],ref[n]["text"])>0.02)
    area=statistics.median(m[n][t]["w"]*m[n][t]["h"]/(ref[n]["w"]*ref[n]["h"]) for n in both)
    clean=sum(1 for n in ok if not any(m[n][t][k] for k in("through","overlap","spill")) and diff(m[n][t]["text"],ref[n]["text"])<=0.02 and m[n][t]["nodes"]==ref[n]["nodes"] if True)
    print(f"{t:8} recusa {len(ref)-len(ok):3} | atravessa caixa {bad('through'):3} | caixas sobrepostas {bad('overlap'):3} | texto fora {bad('spill'):3} | texto diferente {wrongtext:3} | n. caixas diferente {sum(1 for n in ok if m[n][t]['nodes']!=ref[n]['nodes']):3} | limpos {clean:3} | area mediana {area:.2f}x")
for t in ("hemo","off"):
    why=collections.Counter()
    for n in ref:
        if t not in m[n]:
            s=src[n]["src"]
            for k,p in (("@{",r"@\{"),("edge id",r"\w@[-=.]"),("icone fa:",r"fa[bsr]?:"),("linkStyle/click",r"^\s*(linkStyle|click)"),("subgraph link",r"subgraph"),("config front",r"\A---")):
                if re.search(p,s,re.M): why[k]+=1; break
            else: why["outro"]+=1
    print(t,"recusas por traco",dict(why))

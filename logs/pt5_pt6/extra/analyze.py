import json,os,collections
R={}
for v in ('base','pt6','pt6d'):
    for s in range(11,17):
        f=f'/tmp/m6/{v}_{s}.json'
        if not os.path.exists(f): continue
        try: d=json.load(open(f))
        except Exception: continue
        c=collections.Counter()
        for l in d:
            x=l['cause']; c[x]+=1
        nat=sum(n for k,n in c.items() if '조용히' in k or '천수' in k)
        ev=collections.Counter(e for l in d for e in l['ev'])
        last=collections.Counter(l['ev'][-1] for l in d if not('조용히' in l['cause'] or '천수' in l['cause']) and l['ev'])
        R[v,s]=(len(d)-nat,sum(l['age'] for l in d)/len(d),{k:ev[k] for k in('sea','purple_moth','buy_elemental_cloth')},c,last)
if __name__=='__main__':
    for k,r in R.items(): print(k,r[0],round(r[1],2),r[2])
    for v in ('base','pt6','pt6d'):
        c=collections.Counter(); l=collections.Counter()
        n=0
        for (a,s),r in R.items():
            if a==v: c+=r[3]; l+=r[4]; n+=1
        print(v,n,'비자연',sum(r[0] for (a,s),r in R.items() if a==v)); print('  ',l.most_common(14)); print('  ',[(k[:40],m) for k,m in c.most_common(14)])

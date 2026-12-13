# after the formatter: a stylesheet comment that makes its line longer than 160 goes on lines of its own, wrapped
import re, sys, textwrap
p=sys.argv[1]; L=open(p).read().split('\n'); out=[]; n=0
def block(text, ind):
    w=textwrap.wrap(' '.join(text.split()), 150-len(ind)-3); 
    return [ind+'/* '+w[0]+(' */' if len(w)==1 else '')] + [ind+'   '+x+(' */' if i==len(w)-2 else '') for i,x in enumerate(w[1:])]
for line in L:
    if len(line) <= 160: out.append(line); continue
    ind=re.match(r'\s*', line).group(0); cs=re.findall(r'/\*(.*?)\*/', line); code=re.sub(r'\s*/\*.*?\*/', '', line).rstrip()
    assert cs, line[:80]; n+=1
    if code.strip() in ('', '}'):
        if code.strip()=='}':   # after a rule's closing brace: over the rule's first line
            j=len(out)-1
            while j>=0 and not (out[j].startswith(ind) and not out[j].startswith(ind+' ') and out[j].rstrip().endswith('{')): j-=1
            while j>0 and out[j-1].rstrip().endswith(','): j-=1
            assert j>=0; ins=[]
            for c in cs: ins+=block(c, ind)
            out[j:j]=ins; out.append(code)
        else:
            for c in cs: out+=block(c, ind)
    else:
        for c in cs: out+=block(c, ind)
        out.append(code)
open(p,'w').write('\n'.join(out)); print('long comment lines rewritten:', n)

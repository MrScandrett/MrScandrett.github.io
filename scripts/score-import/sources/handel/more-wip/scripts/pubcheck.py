# pubcheck.py PUBLISHED.json OURS_MIDI.json NAME: onsets in the published (2009) MIDI that ours lacks, and whether each
# falls inside a note of the same pitch that ours holds (a tie the old MIDI re-struck).
import json,sys
from collections import Counter
pub=json.load(open(sys.argv[1])); ref=json.load(open(sys.argv[2]))
key=lambda x:(round(x['start']*48),x['midi'])
ps=Counter(map(key,pub)); rs=Counter(map(key,ref))
miss=[(k,ps[k]-rs[k]) for k in ps if ps[k]>rs[k]]; extra=sum(rs[k]-ps[k] for k in rs if rs[k]>ps[k])
held=0; nm=0; bad=[]
for (t48,p),c in miss:
  t=t48/48; nm+=c
  if any(x['midi']==p and x['start']<t-1e-6 and x['start']+x['dur']>t+1e-6 for x in ref): held+=c
  else: bad.append((t,p))
print(sys.argv[3],'published',len(pub),'ours',len(ref),'| published-only',nm,'inside a held note',held,'| ours-only',extra, bad[:6])

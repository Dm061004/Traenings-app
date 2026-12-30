"""Kør efter hver ændring: giver sw.js et nyt versionsnummer, så telefonerne henter den nye udgave."""
import hashlib,re
s=open('sw.js').read()
f=[x for x in re.findall(r"'([\w./-]+\.\w+)'",s)]
v=hashlib.sha256(b''.join(open(x,'rb').read() for x in f)).hexdigest()[:10]
open('sw.js','w').write(re.sub(r"'log-\w+'","'log-"+v+"'",s,count=1));print(v,len(f),'filer')

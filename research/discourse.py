import re,itertools
from core import Fact
from reader import Document,N
from frames import frame
from scope import flags
from knowledge import Book,Evidence
from dataclasses import replace
D='(開いている|閉まっている|施錠されている|解錠されている|点灯している|消灯している|届いている|届いていない|作動している|停止している)'
states={x:(a,v)for a,y,n in [('開閉','開いている','閉まっている'),('施錠','施錠されている','解錠されている'),('点灯','点灯している','消灯している'),('作動','作動している','停止している'),('到着済','届いている','届いていない')] for x,v in [(y,True),(n,False)]}
def expand(text):
    choices=[];pair=None
    for raw in text.rstrip('。').split('。'):
        s=raw.strip()
        m=re.fullmatch(N+'と'+N+'がある',s)
        if m:pair=m.groups()
        if pair and re.match('^(前者|後者|それ|その一方)[はが]',s):
            tag=re.match('前者|後者|それ|その一方',s)[0]
            names={'前者':pair[:1],'後者':pair[1:]}.get(tag,pair)
            choices.append([(n+s[len(tag):],n) for n in names])
        else:choices.append([(s,None)])
    if sum(len(c)>1 for c in choices)>3:return []
    return list(itertools.product(*choices))
def state(name,v,i):
    axis,yes=states[v]
    return Fact('本文','今',name,axis,(yes,),(i,))
def extra(s,i,doc):
    def take(*facts):
        doc.facts.extend(facts);return True
    def m(p):return re.fullmatch(p,s)
    def fact(x,a,*v):return Fact('本文','基準',x,a,v,(i,))
    if b:=m(N+'と'+N+'がある'):
        return take(*[fact(x,'存在',True) for x in b.groups()])
    if b:=m('(?:今、?)?'+N+'[はが](?:まだ|もう)?'+D):
        return take(state(b[1],b[2],i))
    if b:=m(N+'は(?:もう)?届いた'):return take(state(b[1],'届いている',i))
    if b:=m(N+'[はが]'+D+'なら(?:ば)?、'+N+'[はが]'+D+'(?:。)?'):
        return take(fact(b[1],'条件',b[2],b[3],b[4]))
    if b:=m(N+'[はが]'+D+'ので、'+N+'[はが]'+D):
        return take(state(b[1],b[2],i),state(b[3],b[4],i),fact(b[1],'原因',b[2],b[3],b[4]))
    if b:=m(N+'を除き、すべての'+N+'は'+D):
        return take(fact(b[2],'例外付き全称',b[1],b[3]))
    if b:=m(N+'と'+N+'は別の'+N+'だ'):
        return take(fact(b[1],'所属',b[3]),fact(b[2],'所属',b[3]),fact(b[1],'別個体',b[2]),fact(b[2],'別個体',b[1]))
    if b:=m('(昨日|今朝|今日)([一二三四五六七八九十0-9]+時)に(?:同じ)?([一-龥々ァ-ヶーの]+?)[はが](施錠|解錠)されていた'):
        return take(Fact('本文',b[1]+b[2],b[3],'施錠',(b[4]=='施錠',),(i,)))
    if b:=m('(締め切り|締切|期限)は(あさって|明後日|明日|今日)だ'):
        return take(fact('期限','相対日',{'今日':0,'明日':1}.get(b[2],2)))
    if b:=m(N+'は明日帰るつもりだった'):
        return take(Fact('意図/'+b[1],'明日',b[1],'帰宅',(True,),(i,)))
    if s=='結局、今日帰った' and doc.facts and doc.facts[-1].axis=='帰宅':
        return take(Fact('本文','今日',doc.facts[-1].subject,'帰宅',(True,),(i,)))
    if b:=m('(昨日|今日)は一日中誰も'+N+'に入らなかった'):
        return take(Fact('本文',b[1],b[2],'入室者数',(0,0),(i,)))
    if b:=m('(昨日|今日)の(?:昼|夜|朝)、'+N+'がその'+N+'に入った'):
        return take(Fact('本文',b[1],b[3],'入室者数',(1,None),(i,)),Fact('本文',b[1],b[3],'入室者',(b[2],),(i,)))
def document(seq,use_net=False):
    doc=Document();doc.links=[];doc.sources=[];doc.advice=[]
    for i,(s,bind) in enumerate(seq,1):
        if bind:doc.links.append([i,bind])
        # Bind references only with one unambiguous preceding clock statement.
        if s.startswith('同じ') and '同じ時刻に' in s and doc.facts:
            f=doc.facts[-1];name,desc=s[2:].split('が同じ時刻に',1) if 'が同じ時刻に'in s else ('','')
            if f.axis=='施錠' and f.subject.endswith(name) and name and desc in ('施錠されていた','解錠されていた'):
                doc.facts.append(replace(f,value=(desc.startswith('施錠'),),lines=(*f.lines,i)))
                doc.sources.append('照応');continue
        if extra(s,i,doc):src='拡張文法'
        elif doc.sentence(s,i):src='基本文法'
        else:
            a=frame(s,i,use_net)
            if a:doc.facts.append(a);src='モデル＋照合' if use_net else '助詞照合'
            else:
                src='未解釈';doc.unread.append(i)
                doc.advice.append([i,flags(s)])
        doc.sources.append(src)
    return doc
def derive(x,y):
    if x.axis=='条件':
        cond,obj,effect=x.value
        if (y.subject,y.axis,y.value,y.time,y.world)==(x.subject,states[cond][0],(states[cond][1],),'今','本文'):
            return state(obj,effect,1)
    if x.axis=='例外付き全称' and y.axis=='別個体' and y.value==(x.value[0],):
        return Fact('本文','基準',y.subject,'例外適用',(x.subject,x.value[1]),())
    if x.axis=='例外適用' and y.axis=='所属' and x.subject==y.subject and y.value==(x.value[0],):
        return state(x.subject,x.value[1],1)
def evidence(fs):
    # Local to the reading. Distinct assertions about a single-valued state can conflict.
    b=Book();keys=set()
    for j,f in enumerate(fs):
        if f.axis not in {a for a,v in states.values()}:continue
        b.put(Evidence(str(j),f.world,'本文','本文',f.axis,f.time,'真偽',0,1,'observation',str(f.value[0]),f.subject,confirmed=True))
        keys.add((f.world,f.subject,f.axis,f.time))
    out=[]
    for w,x,a,when in sorted(keys):
        r=b.view(w,0,when,'真偽').query(a,subject=x)
        out.append(dict(world=w,time=when,subject=x,axis=a,state=r['state'],lines=sorted({i for k in r['evidence']for i in fs[int(k)].lines})))
    return out

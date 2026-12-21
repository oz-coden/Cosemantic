"""Evidence store. Closed fields, half-open intervals and derived views rebuilt on demand."""
from dataclasses import dataclass, asdict, replace
from pathlib import Path
from collections import defaultdict
import json
@dataclass(frozen=True)
class Evidence:
    id:str
    world:str
    source:str
    family:str
    axis:str
    domain:str
    unit:str
    start:int
    stop:int
    kind:str
    value:str
    subject:str=''
    verb:str=''
    before:str=''
    actor:str=''
    conditions:tuple=()
    confirmed:bool=False

class Book:
    def __init__(self):
        self.rows={}
        self.inactive=set()
    def put(self,r):
        if not r.id or r.id in self.rows or r.start>=r.stop:raise ValueError('id or validity interval')
        if not all((r.world,r.source,r.family,r.axis,r.domain,r.unit,r.value)):raise ValueError('provenance')
        if r.kind not in ('observation','report','forecast','transition','alias'):raise ValueError('kind')
        if r.kind!='alias' and not r.subject:raise ValueError('subject')
        if r.kind=='transition' and not all((r.actor,r.verb,r.before)):raise ValueError('transition')
        if r.kind=='alias' and not r.confirmed:raise ValueError('unverified alias')
        if not isinstance(r.confirmed,bool):raise ValueError('confirmed')
        self.rows[r.id]=replace(r,conditions=tuple(sorted(set(r.conditions))))
    def retract(self,id):
        if id not in self.rows:raise KeyError(id)
        self.inactive.add(id)
    def correct(self,id,r):
        if id not in self.rows or id in self.inactive:raise KeyError(id)
        self.put(r)
        self.retract(id)
    def forget(self,source):
        drop={k for k,r in self.rows.items() if r.source==source}
        for k in drop:del self.rows[k]
        self.inactive-=drop
        return len(drop)
    def view(self,world,at,domain,unit,context=()):
        rows=[r for k,r in self.rows.items() if k not in self.inactive and
              (r.world,r.domain,r.unit)==(world,domain,unit) and r.start<=at<r.stop and set(r.conditions)<=set(context)]
        return View(rows)
    def save(self,path):
        p=Path(path);tmp=p.with_suffix(p.suffix+'.tmp')
        tmp.write_text(json.dumps(dict(rows=[asdict(r)for r in self.rows.values()],inactive=sorted(self.inactive)),ensure_ascii=False,indent=2),encoding='utf8')
        tmp.replace(p)
    @classmethod
    def load(cls,path):
        data=json.loads(Path(path).read_text(encoding='utf8'));b=cls()
        for row in data['rows']:b.put(Evidence(**row))
        for k in data['inactive']:b.retract(k)
        return b

class View:
    """Snapshot. Obtain a fresh view after changes."""
    def __init__(self,rows):
        self.rows=rows
        self.graph=defaultdict(list)
        for r in rows:
            if r.kind=='alias':
                self.graph[r.axis].append((r.value,r.id));self.graph[r.value].append((r.axis,r.id))
    def cluster(self,axis):
        seen=set();ids=set();todo=[axis]
        while todo:
            a=todo.pop()
            if a in seen:continue
            seen.add(a)
            for b,k in self.graph[a]:ids.add(k);todo.append(b)
        return seen,sorted(ids)
    def candidates(self):
        # A shared transition is only a suggestion, never a declaration of synonymy.
        groups=defaultdict(set)
        for r in self.rows:
            if r.kind=='transition':groups[r.verb,r.before,r.value,r.conditions].add(r.axis)
        return [sorted(v)for v in groups.values() if len(v)>1]
    def query(self,axis,subject='',verb='',before=''):
        axes,links=self.cluster(axis)
        if verb and not before:raise ValueError('missing prior value')
        if not verb and not subject:raise ValueError('missing subject')
        rs=[r for r in self.rows if r.axis in axes and
            ((r.kind=='transition' and (r.verb,r.before)==(verb,before)) if verb else
            (r.kind in ('observation','forecast','report') and r.subject==subject))]
        valid=[r for r in rs if r.confirmed and r.kind in ('observation','transition')]
        vals={r.value for r in valid}
        state='unknown';value=None
        if len(vals)>1:state='quarantine'
        elif not valid and rs:state='tentative'
        elif valid:
            if verb:
                distinct=any(a.source!=b.source and a.family!=b.family and a.actor!=b.actor and a.subject!=b.subject
                             for a in valid for b in valid)
                state='supported' if distinct else 'tentative'
            else:state='observed'
            if state in ('observed','supported'):value=valid[0].value
        return dict(state=state,value=value,axes=sorted(axes),links=links,
                    evidence=sorted(r.id for r in valid),pending=sorted(r.id for r in rs if r not in valid))

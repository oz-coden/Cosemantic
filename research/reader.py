"""Controlled Japanese. All patterns consume a full sentence."""
import re
from dataclasses import dataclass,field
from core import Fact
N=r'([一-龥々ァ-ヶーA-Za-z0-9]+)'
T=r'(今|正午|朝|夕方|午後一時|夜|[0-9]+時)'
C=r'([0-9]+|[一二三四五六七八九十])'
def num(s):return int(s) if s.isdigit() else '〇一二三四五六七八九十'.index(s)
@dataclass
class Document:
    facts:list=field(default_factory=list)
    unread:list=field(default_factory=list)
    style:list=field(default_factory=list)
    unique:list=field(default_factory=list)
    links:list=field(default_factory=list)
    sources:list=field(default_factory=list)
    advice:list=field(default_factory=list)
    def sentence(self,s,i):
        def emit(sub,axis,*val,world='本文',time='基準',lines=None):
            self.facts.append(Fact(world,time,sub,axis,val,lines or (i,)))
            return True
        def m(p):return re.fullmatch(p,s)
        if 'ました' in s or s.endswith('です'):self.style.append([i,'敬体'])
        if s.endswith('てしまった'):self.style.append([i,'完了・感情の含み'])
        if b:=m(r'(?:同じ日の)?'+T+r'(?:に|、|には)(?:その)?'+N+r'は(開いていた|開いていなかった|閉まっていた)'):
            return emit(b[2],'開閉',b[3]=='開いていた',time=b[1])
        if b:=m(N+'は'+T+'に(開いていた|開いていなかった|閉まっていた)'):
            return emit(b[1],'開閉',b[3]=='開いていた',time=b[2])
        if b:=m(N+'は'+N+'が(出発|到着)したことを今も知らない'):
            emit(b[2],'認知',b[3],False,world=b[1],time='今')
            return emit(b[2],'出来事',b[3])
        if b:=m(N+'は(?:今|すでに)その(出発|到着)を知っている'):
            entities={f.subject for f in self.facts if f.axis=='出来事' and f.value==(b[2],)}
            if len(entities)!=1:return
            return emit(entities.pop(),'認知',b[2],True,world=b[1],time='今')
        if b:=m(N+'は(?:今|すでに)その'+N+'の(出発|到着)を知っている'):
            emit(b[2],'認知',b[3],True,world=b[1],time='今')
            return emit(b[2],'出来事',b[3])
        if b:=m(r'(?:今)?(その|隣の)?'+N+'には?'+N+'(しか入っていない|も入っている|が入っている)'):
            return emit(('隣の' if b[1]=='隣の' else '')+b[2],'内容',b[3],b[4].startswith('しか'))
        if b:=m('(?:今、?|今その)?'+N+'には(?:全部で)?'+C+'人(以上|以下)?いる'):
            n=num(b[2]);return emit(b[1],'人数',0 if b[3]=='以下' else n,None if b[3]=='以上' else n)
        if b:=m(N+'は(?:ちょうど)?'+C+'人(以上だ|を下回らない|だ)'):
            n=num(b[2]);return emit(b[1].removesuffix('数'),'人数',n,n if b[3]=='だ' else None)
        if b:=m(N+'は(昨日|今日)の時点で開催予定だった'):
            return emit(b[1],'計画',True,time=b[2])
        if b:=m('(昨日|今日)の同じ時点で、その'+N+'の開催予定はなかった'):
            return emit(b[2],'計画',False,time=b[1])
        if b:=m(N+'と'+N+'の間で'+N+'の受け渡しが一度だけあった'):
            self.unique.append(({b[1],b[2]},b[3],i))
            return emit(b[3],'唯一の授受',*sorted((b[1],b[2])))
        if len(self.unique)==1 and (b:=m('その受け渡しで(?:'+N+'を受け取ったのは'+N+'だ|'+N+'が'+N+'を受け取った)')):
            people,obj,line=self.unique[0];who=b[2]or b[3]
            if who in people and (b[1]or b[4])==obj:return emit(obj,'受取人',who,lines=(line,i))
        if b:=m('この'+N+'の'+N+'はすべて(白|黒|赤|青)い'):
            return emit(b[1]+'/'+b[2],'全称','属性/'+b[3],True)
        if b:=m(N+'はこの'+N+'の'+N+'だ'):
            return emit(b[1],'所属',b[2]+'/'+b[3])
        if b:=m(N+'は(白|黒|赤|青)(い|くない)'):
            return emit(b[1],'属性/'+b[2],b[3]=='い')
        if b:=m(N+'の隣に(白|黒|赤|青)い'+N+'がいる'):
            return emit(b[1],'隣接',b[2],b[3])
        if s=='同じ日の出来事だ':return emit('時間枠','日付','同日')
        if b:=m(N+'後に'+N+'し、'+N+'後に'+N+'した'):
            emit(b[1],'先行',b[2]);return emit(b[3],'先行',b[4])
        if b:=m('(?:その日の)?'+N+'は'+N+'より(早かった|遅かった)'):
            x,y=(b[1],b[2]) if b[3]=='早かった' else (b[2],b[1])
            return emit(x,'先行',y)
        if b:=m(N+'後に'+N+'した'):return emit(b[1],'先行',b[2])
        if b:=m(N+'したのは'+N+'の後だ'):return emit(b[2],'先行',b[1])
        if b:=m('(昨日、|今日、)?'+N+'[はが](赤い|青い|白い|黒い)?'+N+'を'+N+'に渡した'):
            s=(b[1] or '')+b[2]+'が'+b[5]+'に'+(b[3] or '')+b[4]+'を渡した'
        if b:=m('(昨日、|今日、)?'+N+'[はが]'+N+'(に|から)(赤い|青い|白い|黒い)?'+N+'を(渡した|受け取った)'):
            if (b[4]=='に')!=(b[7]=='渡した'):return
            a,c=(b[2],b[3]) if b[4]=='に' else (b[3],b[2])
            if a==c:return
            extra=(['時点='+b[1][:-1]] if b[1] else [])+(['色='+b[5]] if b[5] else [])
            if len(self.unique)==1:
                people,obj,line=self.unique[0]
                if {a,c}==people and obj==b[6]:emit(obj,'受取人',c,lines=(line,i))
            return emit(b[6],'出来事','授受','渡す人='+a,'受け手='+c,*extra)
        if b:=m(N+'[はが]'+N+'を'+N+'に置いた'):
            return emit(b[2],'出来事','置く','人='+b[1],'場所='+b[3])
        if b:=m(N+'に'+N+'を置いたのは'+N+'だ'):
            return emit(b[2],'出来事','置く','人='+b[3],'場所='+b[1])
        if b:=m(N+'[はが]'+N+'を買った'):return emit(b[2],'出来事','購入','人='+b[1])
        if b:=m('(?:結局、その)?'+N+'は中止された(らしい)?'):
            return emit(b[1],'出来事','中止',world='推定' if b[2] else '本文')
        if b:=m(N+'[はが](出発|到着)した'):return emit(b[1],'出来事',b[2])
        if b:=m('(?:'+N+'は)?'+N+'が(出発|到着)した(と思っている)?'):
            if bool(b[1])!=bool(b[4]):return
            return emit(b[2],'出来事',b[3],world='認識/'+b[1] if b[1] else '本文')
        if b:=m('(明日|今日)は休みだ(と聞いた)?'):
            return emit('日程','休み',True,world='伝聞' if b[2] else '本文',time=b[1])
        if b:=m(N+'を(発送する予定だった|発送した)'):
            return emit(b[1],'出来事','発送',world='予定' if '予定' in b[2] else '本文')
        if b:=m(N+'はこの'+N+'に(反対|賛成)だ'):return emit(b[2],'評価',b[3],world='意見/'+b[1])
        if b:=m(N+'が(短く|長く)なった'):return emit(b[1],'出来事',b[2]+'なる')
        if b:=m(N+'は(終了|開始)(した|しました)'):return emit(b[1],'出来事',b[2])
        if b:=m(N+'は'+N+'に落ち(?:た|てしまった)'):return emit(b[1],'出来事','不合格','試験='+b[2])
        if b:=m(N+'が行っ(?:た|てしまった)'):return emit(b[1],'出来事','行く')
        if b:=m(N+'は'+N+'(?:だ|です)'):return emit(b[1],'所属',b[2])

def parse(text):
    doc=Document()
    for i,s in enumerate(text.strip().rstrip('。').split('。'),1):
        if not doc.sentence(s.strip(),i):doc.unread.append(i)
    return doc

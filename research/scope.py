import re
def flags(s):
 rules={'future':r'予定|つもり|明日|来週|見込み|計画|ようと思',
        'past':r'昨日|以前|先週|昔|までだ|かつて|当時|だった|ていた',
        'report':r'聞い|聞く|とのこと|という話|伝聞|によると|と言|知らせ|と報じ|らしい',
        'mind':r'思[いうっ]|知ら|信じ|認識|勘違い|疑[いうっ]|予想|気がする|考えた',
        'uncertain':r'不明|かもしれ|はず|かどうか|たぶん|おそらく|なら|だろう|仮に|決して|ではなかった|分から|そうだ|[「」？?]'}
 return [k for k,v in rules.items()if re.search(v,s)]
def block(p,h):
 # Limit veto to unqualified questions about a current physical state.
 if not flags(p) or flags(h) or '。' in p.rstrip('。'):return False
 m=re.fullmatch(r'(?:今、)?([^がはをに、。]+)[はが](?:開いている|閉じている|閉まっている|[^、。]+に(?:ある|ない)|[^、。]+を持ってい(?:る|ない))。?',h)
 return bool(m and m[1] in p and not re.search('今は|現在は|実際は',p))
def spans(s,k):
 if flags(s):return
 if k=='unknown':return
 s=re.sub(r'^(今|いま|現在|その後)、','',s.rstrip('。'))
 # Role boundaries are derived from the predicted relation's particles.
 x=r'([^、。はがをに]+?)'
 forms={'holder':[(x+'[はが]'+x+'の手元',False),(x+'を持っているのは'+x+'だ$',False),(x+'[はが]'+x+'を持',True),(x+'の所持者は'+x+'だ$',False),(x+'[はが]'+x+'が持',False),(x+'の手元に'+x+'がある',True)],
 'location':[(x+'[はが]'+x+'に',False),(x+'があるのは'+x+'だ$',False),(x+'には?'+x+'が',True),(x+'の置き場所は'+x+'だ$',False)]}
 if k in forms:
  for r,rev in forms[k]:
   m=re.match(r,s)
   if m:return (k,*m.groups()[::-1 if rev else 1])
 elif k in ('open','closed','other'):
  m=re.match(x+'[はが]',s)
  if m:return k,m[1],''

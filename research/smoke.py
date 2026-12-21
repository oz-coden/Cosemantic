from run import *
def a(s):return analyze(dict(task='A',text=s))
def b(s,h):return analyze(dict(task='B',a=s,b=h))
q=a('正門と裏門がある。それは開いている。裏門は閉まっている。')
assert q['decision']=='保留' and {r['decision'] for r in q['readings']}=={'矛盾','両立'}
assert a('正門と裏門がある。'+'それは開いている。'*4)['decision']=='保留'
r=b('今日、妹は兄に赤い鍵を渡した。','妹は兄に鍵を渡した。')
assert [v['span']for v in r['anchors']]==[[1,0,2],[1,7,9]]
r=a('扉が開いているなら、ライトが点灯している。ライトが点灯しているなら、機械が作動している。扉が開いている。機械が停止している。')
assert r['conflicts'][0]['lines']==[1,2,3,4]
assert a('東門を除き、すべての門は施錠されている。東門は施錠されている。')['decision']=='両立'
assert a('昨日十時に玄関は施錠されていた。今日十時に玄関は解錠されていた。')['decision']=='両立'
assert a('兄は妹に本を渡さなかった。')['decision']=='保留'
print('smoke passed')

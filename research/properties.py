from core import *
from reader import Document
from itertools import product
def fact(v):return Fact('本文','今','人数集計','人数',v,(1,))
def inside(x,b):return b[0]<=x and (b[1]==None or x<=b[1])
bounds=[(a,b) for a in range(6)for b in [*range(a,6),None]]
# All endpoints <=5, so 6 represents the entire tail above the endpoints.
for a,b in product(bounds,repeat=2):
 x={n for n in range(7) if inside(n,a)};y={n for n in range(7)if inside(n,b)}
 assert fact(a).derives(fact(b))==(x<=y)
 assert bool(conflict(fact(a),fact(b)))==x.isdisjoint(y)
print(len(bounds)**2,'interval pairs')
a=Document([fact((3,None)),fact((0,3))])
b=Document([fact((3,3))])
assert compare(a,b)['kind']=='保存'

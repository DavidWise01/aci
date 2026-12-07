# SU(3) colour on the 27 monoline glyph slots: 27 = 3 (x) 3 (x) 3. Decompose with the quadratic Casimir; find the singlet.
import numpy as np, itertools, json
l=np.zeros((8,3,3),complex)
l[0][0,1]=l[0][1,0]=1; l[1][0,1]=-1j; l[1][1,0]=1j; l[2][0,0]=1; l[2][1,1]=-1
l[3][0,2]=l[3][2,0]=1; l[4][0,2]=-1j; l[4][2,0]=1j; l[5][1,2]=l[5][2,1]=1; l[6][1,2]=-1j; l[6][2,1]=1j
l[7]=np.diag([1,1,-2])/np.sqrt(3); T=l/2
# check the algebra: Tr(T_a T_b) = delta/2 and closure
G=np.array([[np.trace(T[a]@T[b]).real for b in range(8)] for a in range(8)]); assert np.allclose(G,np.eye(8)/2)
I=np.eye(3)
def on3(t):  # generator acting on 3 (x) 3 (x) 3
    return np.kron(np.kron(t,I),I)+np.kron(np.kron(I,t),I)+np.kron(np.kron(I,I),t)
Gen=[on3(t) for t in T]; C2=sum(g@g for g in Gen)
ev=np.round(np.linalg.eigvalsh(C2),9); vals,counts=np.unique(ev,return_counts=True)
names={0.0:"singlet 1",3.0:"octet 8",6.0:"decuplet 10"}
print("Casimir eigenvalues on the 27 slots:",{float(v):int(c) for v,c in zip(vals,counts)})
# singlet = joint null space of all 8 generators
A=np.vstack(Gen); u,s,vh=np.linalg.svd(A); null=vh[np.abs(s[-1:])<1e-9] if False else vh[np.sum(s>1e-9):]
print("invariant (colour-neutral) states:",null.shape[0])
v=null[0]; v=v/v[np.argmax(np.abs(v))]
slots=[(n,tuple(int(d) for d in np.base_repr(n,3).zfill(3)),round(float(v[n].real),6)) for n in range(27) if abs(v[n])>1e-9]
for n,d,c in slots: print(f"  slot {n:2d} colours {d}  amplitude {c:+.0f}")
# cross-check: amplitude equals the Levi-Civita sign
eps=lambda p: int(np.sign(np.prod([p[j]-p[i] for i in range(3) for j in range(i+1,3)])))
assert all(c==eps(d)*slots[0][2]*eps(slots[0][1]) for n,d,c in slots)
# the 3 (x) 3 and 3 (x) 3bar checks (mesons vs diquarks)
def on2(t,u): return np.kron(t,I)+np.kron(I,u)
nul=lambda G: 9-np.linalg.matrix_rank(np.vstack(G),tol=1e-9)
print("singlets in 3x3 (two quarks):",nul([on2(t,t) for t in T]),"· in 3x3bar (quark + antiquark):",nul([on2(t,-t.conj()) for t in T]))
json.dump({"casimir":{str(float(v)):int(c) for v,c in zip(vals,counts)},"singlet":[[n,list(d),c] for n,d,c in slots]},open("su3.json","w"))
# gluons: quark (x) antiquark = 9 colour pairs; Casimir should split 8 + 1
G2=[np.kron(t,I)+np.kron(I,-t.conj()) for t in T];C=sum(g@g for g in G2)
ev2=np.round(np.linalg.eigvalsh(C),9);v2,c2=np.unique(ev2,return_counts=True)
print("3 x 3bar (one ref edge = colour pair):",{float(v):int(c) for v,c in zip(v2,c2)})

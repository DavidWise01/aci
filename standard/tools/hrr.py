"""Holographic Reduced Representations (Plate 1995) for MACI conversations (R24).
A whole conversation is folded into ONE fixed-size vector: trace = sum_i P_i (*) (ROLE (*) role_i + FROM (*) from_i + REF (*) sum_j P_j),
where (*) is circular convolution. Queries unbind with circular correlation and clean up against the known vocabulary."""
import numpy as np, json
def vec(rng, d): return rng.normal(0, 1 / np.sqrt(d), d)
def unitary(rng, d):
    """A key whose Fourier coefficients all have magnitude 1: binding with it preserves length and its inverse is exact."""
    ph = rng.uniform(-np.pi, np.pi, d // 2 - 1); f = np.ones(d, complex)
    f[1:d//2] = np.exp(1j * ph); f[d//2+1:] = np.conj(np.exp(1j * ph))[::-1]; f[0] = 1; f[d//2] = 1
    return np.real(np.fft.ifft(f))
def bind(a, b): return np.real(np.fft.ifft(np.fft.fft(a) * np.fft.fft(b)))
def inv(a): return np.concatenate(([a[0]], a[:0:-1]))          # approximate inverse (involution)
def unbind(t, a): return bind(t, inv(a))
def cos(a, b): return float(a @ b / (np.linalg.norm(a) * np.linalg.norm(b) + 1e-12))
class Space:
    def __init__(self, d, roles, senders, maxlen, seed=0):
        r = np.random.default_rng(seed); self.d = d
        self.ROLE, self.FROM, self.REF = unitary(r, d), unitary(r, d), unitary(r, d)   # keys: unitary (v2 of this file)
        self.roles = {x: vec(r, d) for x in roles}; self.senders = {x: vec(r, d) for x in senders}
        self.P = [unitary(r, d) for _ in range(maxlen)]; self.ID = [vec(r, d) for _ in range(maxlen)]   # positions are keys; IDs are what a ref points to
    def encode(self, conv):
        idx = {m["id"]: i for i, m in enumerate(conv)}; t = np.zeros(self.d)
        for i, m in enumerate(conv):
            refs = sum((self.ID[idx[x]] for x in m.get("refs", []) if x in idx), np.zeros(self.d))
            t += bind(self.P[i], bind(self.ROLE, self.roles[m["role"]]) + bind(self.FROM, self.senders[m["from"]]) + bind(self.REF, refs))
        return t
    def cleanup(self, v, book):
        s = {k: cos(v, x) for k, x in book.items()}; k = max(s, key=s.get); return k, s[k]
    def role(self, t, i): return self.cleanup(unbind(unbind(t, self.P[i]), self.ROLE), self.roles)
    def sender(self, t, i): return self.cleanup(unbind(unbind(t, self.P[i]), self.FROM), self.senders)
    def refs(self, t, i, n): v = unbind(unbind(t, self.P[i]), self.REF); return [cos(v, self.ID[j]) for j in range(n)]

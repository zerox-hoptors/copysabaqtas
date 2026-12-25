"""Light copies for scenes with many riders. python far.py <src/assets/beasts>  ->  horse-far.bin …"""
import sys, numpy as np
from clay import simplify, normals, pack
from scipy.spatial import cKDTree
D = sys.argv[1]
for name, faces in dict(horse=2600, tack=1100, clothes=2400, person=1500).items():
    b = open(f'{D}/{name}.bin', 'rb').read(); _, n, f, bits = (int(q) for q in np.frombuffer(b, '<u4', 4)); box = np.frombuffer(b, '<f4', 6, 16); at = 40
    def take(d, k, c=n):
        global at
        r = np.frombuffer(b, d, c * k, at).reshape(k, c).T; at += r.nbytes; return r
    p = take('<u2', 3) / 65535 * (box[3:] - box[:3]) + box[:3]; nr = take('i1', 3) / 127; col = take('u1', 4) / 255; idx, w = take('u1', 4), take('u1', 4) / 255; at += at % 2; uv = take('<u2', 2) / 65535 if bits & 2 else None; at += at % 2; t = take('<u2', 3, f).astype(int)
    # Corners that share a place are joined first, or the seams would tear.
    key, one = np.unique(np.round(p, 4), axis=0, return_inverse=True); tt = one.ravel()[t]; tt = tt[(tt[:, 0] != tt[:, 1]) & (tt[:, 1] != tt[:, 2]) & (tt[:, 0] != tt[:, 2])]
    v, q = simplify(key, tt, faces); i = cKDTree(p).query(v)[1]; W = np.zeros((len(v), int(idx.max()) + 1)); np.add.at(W, (np.arange(len(v))[:, None], idx[i]), w[i])
    print(name, len(v), len(q), pack(f'{D}/{name}-far.bin', v, q, nr[i], col[i], W, None if uv is None else uv[i]))

"""
Réplicas exactas de las funciones de R que usa el motor Climate VaR.

El objetivo es que Python dé los MISMOS números que R (no solo parecidos):
  - Generador Mersenne-Twister con la semilla de set.seed() de R.
  - rnorm() por inversión, como R (dos uniformes por normal).
  - sample.int(n, n, replace = TRUE) con el método "Rejection" de R >= 3.6.
  - Sumas y promedios con acumulador de precisión extendida (long double), como R.
  - quantile(type = 7), approx(rule = 2) y seq(length.out) con las mismas fórmulas.
"""
import math

import numpy as np

# log() y exp() de la biblioteca de C del sistema (las mismas que usa R); las de numpy
# son versiones vectorizadas propias que pueden diferir en el último bit.
_c_log = np.frompyfunc(math.log, 1, 1)
_c_exp = np.frompyfunc(math.exp, 1, 1)


def c_log(x):
    return _c_log(np.asarray(x, dtype=np.float64)).astype(np.float64)


def c_exp(x):
    return _c_exp(np.asarray(x, dtype=np.float64)).astype(np.float64)

M32 = 0xFFFFFFFF
I2_32M1 = 2.328306437080797e-10  # 1 / (2^32 - 1), usado por fixup() de R
LD = np.longdouble


class RRandom:
    """Flujo de números aleatorios idéntico al de R (RNGkind: Mersenne-Twister, Inversion, Rejection)."""

    def __init__(self, seed: int = 123):
        self.set_seed(seed)

    def set_seed(self, seed: int):
        s = int(seed) & M32
        for _ in range(50):                       # "initial scrambling" de RNG_Init en R
            s = (69069 * s + 1) & M32
        claves = []
        for _ in range(625):                      # 1 + 624 enteros de estado
            s = (69069 * s + 1) & M32
            claves.append(s)
        self._bg = np.random.MT19937()
        # R fija dummy[0] = 624 (mti = N): el primer uso regenera el bloque completo, igual que numpy con pos = 624
        self._bg.state = {"bit_generator": "MT19937",
                          "state": {"key": np.array(claves[1:], dtype=np.uint32), "pos": 624}}
        self._buf = np.empty(0)
        self._pos = 0

    def _uniformes(self, k: int) -> np.ndarray:
        """unif_rand() de R, k veces seguidas."""
        disp = self._buf.size - self._pos
        if disp < k:
            nuevo = max(k - disp, 1 << 16)
            raw = self._bg.random_raw(nuevo).astype(np.float64) * 2.3283064365386963e-10
            raw = np.where(raw <= 0.0, 0.5 * I2_32M1, raw)
            raw = np.where((1.0 - raw) <= 0.0, 1.0 - 0.5 * I2_32M1, raw)
            self._buf = np.concatenate([self._buf[self._pos:], raw])
            self._pos = 0
        out = self._buf[self._pos:self._pos + k]
        self._pos += k
        return out

    def runif(self, k: int) -> np.ndarray:
        return self._uniformes(k).copy()

    def rnorm(self, k: int) -> np.ndarray:
        """norm_rand() por INVERSION: u = (int)(BIG*u1) + u2; qnorm(u / BIG)."""
        big = 134217728.0  # 2^27
        u = self._uniformes(2 * k).reshape(k, 2)
        x = np.floor(big * u[:, 0]) + u[:, 1]
        return qnorm(x / big)

    def sample_int(self, n: int, size: int) -> np.ndarray:
        """sample.int(n, size, replace = TRUE) de R (índices desde 1)."""
        if n <= 0:
            return np.zeros(size, dtype=np.int64)
        bits = int(math.ceil(math.log2(n)))
        por_intento = bits // 16 + 1             # rbits(): un uniforme por cada 16 bits
        mascara = (1 << bits) - 1
        out = np.empty(size, dtype=np.int64)
        lleno = 0
        while lleno < size:
            faltan = size - lleno
            # se piden de a lotes, pero se consumen solo los uniformes que R habría usado
            lote = int(faltan * 1.4) + 16
            u = self._buf_peek(lote * por_intento).reshape(lote, por_intento)
            v = np.zeros(lote, dtype=np.int64)
            for c in range(por_intento):
                v = 65536 * v + np.floor(u[:, c] * 65536).astype(np.int64)
            v &= mascara
            ok = np.flatnonzero(v < n)
            if ok.size >= faltan:
                usados = ok[faltan - 1] + 1
                out[lleno:] = v[ok[:faltan]] + 1
                self._pos += usados * por_intento
                lleno = size
            else:
                out[lleno:lleno + ok.size] = v[ok] + 1
                lleno += ok.size
                self._pos += lote * por_intento
        return out

    def _buf_peek(self, k: int) -> np.ndarray:
        """Mira los próximos k uniformes sin consumirlos."""
        self._uniformes(k)
        self._pos -= k
        return self._buf[self._pos:self._pos + k]


def qnorm(p):
    """qnorm() de R (algoritmo AS241 de Wichura, mismas constantes y mismo orden de operaciones)."""
    p = np.atleast_1d(np.asarray(p, dtype=np.float64))
    q = p - 0.5
    val = np.empty_like(p)
    c = np.abs(q) <= 0.425
    if c.any():
        qq = q[c]
        r = .180625 - qq * qq
        val[c] = (qq * (((((((r * 2509.0809287301226727 +
                     33430.575583588128105) * r + 67265.770927008700853) * r +
                   45921.953931549871457) * r + 13731.693765509461125) * r +
                 1971.5909503065514427) * r + 133.14166789178437745) * r +
               3.387132872796366608)
                  / (((((((r * 5226.495278852854 +
                   28729.085735721942674) * r + 39307.89580009271061) * r +
                 21213.794301586595867) * r + 5394.1960214247511077) * r +
               687.1870074920579083) * r + 42.313330701600911252) * r + 1.))
    t = ~c
    if t.any():
        qq = q[t]; pp = p[t]
        r = np.where(qq > 0, 1.0 - pp, pp)
        r = np.sqrt(-c_log(r))
        v = np.empty_like(r)
        a = r <= 5.0
        ra = r[a] - 1.6
        v[a] = ((((((((ra * 7.7454501427834140764e-4 +
                   .0227238449892691845833) * ra + .24178072517745061177) *
                 ra + 1.27045825245236838258) * ra +
                3.64784832476320460504) * ra + 5.7694972214606914055) *
              ra + 4.6303378461565452959) * ra +
             1.42343711074968357734)
                / (((((((ra *
                     1.05075007164441684324e-9 + 5.475938084995344946e-4) *
                    ra + .0151986665636164571966) * ra +
                   .14810397642748007459) * ra + .68976733498510000455) *
                 ra + 1.6763848301838038494) * ra +
                2.05319162663775882187) * ra + 1.))
        b = ~a
        rb = r[b] - 5.0
        v[b] = ((((((((rb * 2.01033439929228813265e-7 +
                   2.71155556874348757815e-5) * rb +
                  .0012426609473880784386) * rb + .026532189526576123093) *
                rb + .29656057182850489123) * rb +
               1.7848265399172913358) * rb + 5.4637849111641143699) *
             rb + 6.6579046435011037772)
                / (((((((rb *
                     2.04426310338993978564e-15 + 1.4215117583164458887e-7) *
                    rb + 1.8463183175100546818e-5) * rb +
                   7.868691311456132591e-4) * rb + .0148753612908506148525)
                 * rb + .13692988092273580531) * rb +
                .59983220655588793769) * rb + 1.))
        v = np.where(qq < 0.0, -v, v)
        val[t] = v
    val = np.where(p == 0, -np.inf, np.where(p == 1, np.inf, val))
    return 0.0 + 1.0 * val


_PA = (2.2352520354606839287, 161.02823106855587881, 1067.6894854603709582, 18154.981253343561249, 0.065682337918207449113)
_PB = (47.20258190468824187, 976.09855173777669322, 10260.932208618978205, 45507.789335026729956)
_PC = (0.39894151208813466764, 8.8831497943883759412, 93.506656132177855979, 597.27027639480026226,
       2494.5375852903726711, 6848.1904505362823326, 11602.651437647350124, 9842.7148383839780218,
       1.0765576773720192317e-8)
_PD = (22.266688044328115691, 235.38790178262499861, 1519.377599407554805, 6485.558298266760755,
       18615.571640885098091, 34900.952721145977266, 38912.003286093271411, 19685.429676859990727)
_PP = (0.21589853405795699, 0.1274011611602473639, 0.022235277870649807, 0.001421619193227893466,
       2.9112874951168792e-5, 0.02307344176494017303)
_PQ = (1.28426009614491121, 0.468238212480865118, 0.0659881378689285515, 0.00378239633202758244,
       7.29751555083966205e-5)
_SQRT32 = 5.656854249492380195206754896838
_1_SQRT_2PI = 0.398942280401432677939946059934


def pnorm(x):
    """pnorm() de R, cola inferior (algoritmo de Cody, como pnorm_both en R)."""
    x = np.atleast_1d(np.asarray(x, dtype=np.float64))
    cum = np.empty_like(x)
    y = np.abs(x)
    eps = np.finfo(float).eps * 0.5
    # tramo central
    c1 = y <= 0.67448975
    if c1.any():
        xx = x[c1]
        xsq = xx * xx
        xnum = _PA[4] * xsq
        xden = xsq.copy()
        for i in range(3):
            xnum = (xnum + _PA[i]) * xsq
            xden = (xden + _PB[i]) * xsq
        peq = np.abs(xx) <= eps
        xnum = np.where(peq, 0.0, xnum); xden = np.where(peq, 0.0, xden)
        temp = xx * (xnum + _PA[3]) / (xden + _PB[3])
        cum[c1] = 0.5 + temp

    def _del(X, temp):
        xsq = np.trunc(X * 16.0) / 16.0
        d = (X - xsq) * (X + xsq)
        cm = c_exp(-xsq * xsq * 0.5) * c_exp(-d * 0.5) * temp
        return cm, 1.0 - cm

    c2 = (~c1) & (y <= _SQRT32)
    if c2.any():
        yy = y[c2]
        xnum = _PC[8] * yy
        xden = yy.copy()
        for i in range(7):
            xnum = (xnum + _PC[i]) * yy
            xden = (xden + _PD[i]) * yy
        temp = (xnum + _PC[7]) / (xden + _PD[7])
        cm, ccm = _del(yy, temp)
        cum[c2] = np.where(x[c2] > 0, ccm, cm)
    c3 = (~c1) & (~c2) & (-37.5193 < x) & (x < 8.2924)
    if c3.any():
        xx = x[c3]; yy = y[c3]
        xsq = 1.0 / (xx * xx)
        xnum = _PP[5] * xsq
        xden = xsq.copy()
        for i in range(4):
            xnum = (xnum + _PP[i]) * xsq
            xden = (xden + _PQ[i]) * xsq
        temp = xsq * (xnum + _PP[4]) / (xden + _PQ[4])
        temp = (_1_SQRT_2PI - temp) / yy
        cm, ccm = _del(xx, temp)
        cum[c3] = np.where(xx > 0, ccm, cm)
    c4 = ~(c1 | c2 | c3)
    cum[c4] = np.where(x[c4] > 0, 1.0, 0.0)
    cum[np.isnan(x)] = np.nan
    return cum


# --- Sumas y promedios como R (acumulador long double) ---------------------------------------
def r_sum(x) -> float:
    x = np.asarray(x, dtype=np.float64).ravel()
    s = LD(0)
    for v in x.astype(LD):          # suma secuencial, como el bucle de R
        s += v
    return float(s)


def r_sum_fast(x) -> float:
    """Suma secuencial en long double (vectorizada con cumsum, mismo orden que R)."""
    x = np.asarray(x, dtype=np.float64).ravel()
    if x.size == 0:
        return 0.0
    return float(np.cumsum(x.astype(LD))[-1])


def r_mean(x) -> float:
    """mean() de R para doubles: suma en long double, divide y corrige con una segunda pasada."""
    x = np.asarray(x, dtype=np.float64).ravel()
    n = x.size
    if n == 0:
        return float("nan")
    xl = x.astype(LD)
    s = np.cumsum(xl)[-1] / LD(n)
    if np.isfinite(s):
        t = np.cumsum(xl - s)[-1]
        s = s + t / LD(n)
    return float(s)


def r_colmeans(m) -> np.ndarray:
    """colMeans() de R: suma en long double por columna y divide por n."""
    m = np.asarray(m, dtype=np.float64)
    if m.shape[0] == 0:
        return np.full(m.shape[1], np.nan)
    return (np.cumsum(m.astype(LD), axis=0)[-1] / LD(m.shape[0])).astype(np.float64)


def r_rowsums(m) -> np.ndarray:
    """rowSums() de R: acumula columna por columna en long double."""
    m = np.asarray(m, dtype=np.float64)
    if m.ndim == 1:
        return m.copy()
    return np.cumsum(m.astype(LD), axis=1)[:, -1].astype(np.float64)


# --- quantile(type = 7) --------------------------------------------------------------------------
def r_quantile7(x, probs):
    x = np.sort(np.asarray(x, dtype=np.float64))
    n = x.size
    probs = np.atleast_1d(np.asarray(probs, dtype=np.float64))
    index = 1 + max(n - 1, 0) * probs
    lo = np.floor(index).astype(np.int64)
    hi = np.ceil(index).astype(np.int64)
    qs = x[lo - 1].copy()
    xhi = x[hi - 1]
    i = (index > lo) & (xhi != qs)
    h = (index - lo)[i]
    qs[i] = (1 - h) * qs[i] + h * xhi[i]
    return qs


# --- approx(x, y, xout, rule = 2), con x ya ordenado y sin repetidos -----------------------------
def r_approx(x, y, xout):
    x = np.asarray(x, dtype=np.float64); y = np.asarray(y, dtype=np.float64)
    v = np.atleast_1d(np.asarray(xout, dtype=np.float64))
    out = np.empty_like(v)
    bajo = v < x[0]; alto = v > x[-1]
    out[bajo] = y[0]; out[alto] = y[-1]
    med = ~(bajo | alto) & ~np.isnan(v)
    vm = v[med]
    i = np.clip(np.searchsorted(x, vm, side="right") - 1, 0, x.size - 2)
    j = i + 1
    res = y[i] + (y[j] - y[i]) * ((vm - x[i]) / (x[j] - x[i]))
    res = np.where(vm == x[j], y[j], res)
    res = np.where(vm == x[i], y[i], res)
    out[med] = res
    out[np.isnan(v)] = np.nan
    return out


def r_approx_ties_mean(x, y, xout):
    """approx() con ordenamiento y promedio de x repetidos (ties = mean), como regularize.values()."""
    x = np.asarray(x, dtype=np.float64); y = np.asarray(y, dtype=np.float64)
    o = np.argsort(x, kind="stable")
    x, y = x[o], y[o]
    ux, inv = np.unique(x, return_inverse=True)
    if ux.size != x.size:
        y = np.array([r_mean(y[inv == k]) for k in range(ux.size)])
        x = ux
    return r_approx(x, y, xout)


def r_seq_len_out(desde, hasta, n):
    """seq(desde, hasta, length.out = n) de R."""
    if n == 1:
        return np.array([desde], dtype=np.float64)
    if n == 2:
        return np.array([desde, hasta], dtype=np.float64)
    n1 = n - 1
    paso = (hasta - desde) / n1
    return np.concatenate([[desde], desde + np.arange(1, n1) * paso, [hasta]]).astype(np.float64)


def r_num_str(x) -> str:
    """as.character() de R para un número (15 cifras significativas, fijo o científico como R)."""
    if isinstance(x, (bool, np.bool_)):
        return "TRUE" if x else "FALSE"
    if x is None or (isinstance(x, float) and math.isnan(x)):
        return "NA"
    if isinstance(x, (int, np.integer)):
        return str(int(x))
    x = float(x)
    if math.isinf(x):
        return "Inf" if x > 0 else "-Inf"
    if x == 0:
        return "0"
    # mínimo de cifras (<= 15) que representa el valor con 15 cifras significativas
    s15 = f"{x:.15g}"
    ref = float(s15)
    dig = 15
    for d in range(1, 16):
        if float(f"{x:.{d}g}") == ref:
            dig = d
            break
    mant, exp = f"{x:.{dig - 1}e}".split("e")
    if "." in mant:
        mant = mant.rstrip("0").rstrip(".")
    e = int(exp)
    sci = f"{mant}e{'+' if e >= 0 else '-'}{abs(e):02d}"
    # forma fija con las mismas cifras significativas
    decs = max(0, dig - 1 - e)
    fija = f"{x:.{decs}f}"
    if "." in fija:
        fija = fija.rstrip("0").rstrip(".")
    return fija if len(fija) <= len(sci) else sci

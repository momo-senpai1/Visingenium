/**
 * Transfer functions typed as formulas, the way they appear in textbooks and exams:
 *
 *   K_S*w_0^2/((jw)^2 + 2*D*w_0*jw + w_0^2) * (1 - T_A*jw)/(1 + T_A*jw)
 *   K_R(1 + T_v s)        4/(s(1+2s))        e^(-T_t s)/(1 + T s)
 *
 * The variable is s or jω (written jw, jω, j*w or jomega; jω is replaced by s). Every other
 * name is a parameter (K_S, T_A, w0 = ω₀, D, zeta …) whose value comes from `vars`. The
 * formula is parsed to a syntax tree once; from it come the LaTeX shown to the user, the list
 * of parameters, and the rational transfer function b(s)/a(s)·e^{−sT_t}.
 */

import { add, mul, scale, tf, trim, type Poly, type TF } from './poly';

export class TfExprError extends Error {
  constructor(
    /** English message (an i18n key) */
    readonly key: string,
    readonly vars: Record<string, string | number> = {},
  ) {
    super(key.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? '')));
  }
}

type Node =
  { t: 'num'; v: number } | { t: 'var'; name: string } | { t: 's'; jw: boolean } | { t: 'neg'; a: Node } | { t: 'op'; op: '+' | '-' | '*' | '/' | '^'; a: Node; b: Node } | { t: 'exp'; a: Node };

type Tok = { k: 'num'; v: number; p: number } | { k: 'id'; v: string; p: number } | { k: 'op'; v: string; p: number };

/** Greek letters as typed, mapped to their names (= LaTeX commands) */
const GREEK: Record<string, string> = {
  α: 'alpha',
  β: 'beta',
  γ: 'gamma',
  δ: 'delta',
  ε: 'epsilon',
  ζ: 'zeta',
  η: 'eta',
  θ: 'theta',
  κ: 'kappa',
  λ: 'lambda',
  μ: 'mu',
  ν: 'nu',
  ξ: 'xi',
  π: 'pi',
  ρ: 'rho',
  σ: 'sigma',
  τ: 'tau',
  φ: 'phi',
  χ: 'chi',
  ψ: 'psi',
  ω: 'omega',
  Ω: 'Omega',
  Δ: 'Delta',
  Φ: 'Phi',
};
const WORDS = [...new Set(Object.values(GREEK))].sort((a, b) => b.length - a.length);
const SUP: Record<string, string> = { '²': '2', '³': '3', '⁴': '4' };
const SUB: Record<string, string> = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4' };
const OPS: Record<string, string> = { '−': '-', '–': '-', '·': '*', '⋅': '*', '×': '*', ':': '/', '[': '(', ']': ')', '{': '(', '}': ')' };

function lex(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i]!;
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    // number, decimal point or decimal comma (0,5), exponent 1e-3
    const m = /^(\d+(?:[.,]\d+)?|[.,]\d+)(?:[eE][+-]?\d+)?/.exec(src.slice(i));
    if (m) {
      out.push({ k: 'num', v: Number(m[0].replace(',', '.')), p: i });
      i += m[0].length;
      continue;
    }
    if (SUP[c]) {
      out.push({ k: 'op', v: '^', p: i }, { k: 'num', v: Number(SUP[c]), p: i });
      i++;
      continue;
    }
    const op = OPS[c] ?? c;
    if ('+-*/^()'.includes(op)) {
      out.push({ k: 'op', v: op, p: i });
      i++;
      continue;
    }
    // identifier: one letter (or a spelled Greek name / exp) + optional subscript (w0, w_0, K_S, T_{A1}, ω₀)
    const p0 = i;
    const word = [...WORDS, 'exp'].find((w) => src.startsWith(w, i) && !/[A-Za-z]/.test(src[i + w.length] ?? ''));
    const base = word ?? GREEK[c] ?? (/[A-Za-z]/.test(c) ? c : null);
    if (!base) throw new TfExprError('Unexpected character “{c}” at position {p}.', { c, p: i + 1 });
    i += word ? word.length : 1;
    let sub = '';
    if (src[i] === '_') {
      i++;
      if (src[i] === '{' || src[i] === '(') {
        const close = src.indexOf(src[i] === '{' ? '}' : ')', i);
        if (close < 0) throw new TfExprError('Unclosed subscript at position {p}.', { p: i + 1 });
        sub = src.slice(i + 1, close).trim();
        // only letters and digits: the name goes into LaTeX
        if (!/^[A-Za-z0-9]+$/.test(sub)) throw new TfExprError('A subscript may only contain letters and digits (position {p}).', { p: i + 1 });
        i = close + 1;
      } else {
        const s = /^[A-Za-z0-9]+/.exec(src.slice(i));
        if (!s) throw new TfExprError('Subscript missing after “_” at position {p}.', { p: i });
        sub = s[0];
        i += sub.length;
      }
    } else {
      const d = /^\d+/.exec(src.slice(i));
      // digits right after a parameter letter are its index (w0, T1); after s they multiply (s2 is not s²)
      if (d && base !== 's' && base !== 'exp') {
        sub = d[0];
        i += sub.length;
      }
      while (SUB[src[i] ?? '']) sub += SUB[src[i++]!];
    }
    out.push({ k: 'id', v: sub ? `${base}_${sub}` : base, p: p0 });
  }
  return out;
}

const isOmega = (v: string) => v === 'w' || v === 'omega';

class Parser {
  i = 0;
  constructor(private readonly toks: Tok[]) {}
  peek = () => this.toks[this.i];
  isOp = (v: string) => {
    const t = this.peek();
    return t?.k === 'op' && t.v === v;
  };
  expect(v: string) {
    if (!this.isOp(v)) {
      const t = this.peek();
      throw t ? new TfExprError('Expected “{v}” at position {p}.', { v, p: t.p + 1 }) : new TfExprError('Expected “{v}” at the end.', { v });
    }
    this.i++;
  }
  parse(): Node {
    if (!this.toks.length) throw new TfExprError('The formula is empty.');
    const n = this.sum();
    const t = this.peek();
    if (t) throw new TfExprError('Unexpected “{v}” at position {p}.', { v: String(t.v), p: t.p + 1 });
    return n;
  }
  sum(): Node {
    let a = this.product();
    while (this.isOp('+') || this.isOp('-')) {
      const op = (this.toks[this.i++] as { v: '+' | '-' }).v;
      a = { t: 'op', op, a, b: this.product() };
    }
    return a;
  }
  product(): Node {
    let a = this.unary();
    while (this.isOp('*') || this.isOp('/')) {
      const op = (this.toks[this.i++] as { v: '*' | '/' }).v;
      a = { t: 'op', op, a, b: this.unary() };
    }
    return a;
  }
  unary(): Node {
    if (this.isOp('-')) {
      this.i++;
      return { t: 'neg', a: this.unary() };
    }
    if (this.isOp('+')) {
      this.i++;
      return this.unary();
    }
    return this.implicit();
  }
  /** juxtaposition binds tighter than * and /: 1/2s = 1/(2s), 1/Ts = 1/(T s) */
  implicit(): Node {
    let a = this.power();
    for (;;) {
      const t = this.peek();
      if (!t || !(t.k === 'num' || t.k === 'id' || (t.k === 'op' && t.v === '('))) return a;
      a = { t: 'op', op: '*', a, b: this.power() };
    }
  }
  power(): Node {
    const base = this.atom();
    if (!this.isOp('^')) return base;
    this.i++;
    // exponent: a signed atom or a parenthesised expression (s^-1, w_0^2, e^(-T s))
    const neg = this.isOp('-') ? (this.i++, true) : false;
    if (this.isOp('+')) this.i++;
    let e = this.power();
    if (neg) e = { t: 'neg', a: e };
    if (base.t === 'var' && base.name === 'e') return { t: 'exp', a: e };
    return { t: 'op', op: '^', a: base, b: e };
  }
  atom(): Node {
    const t = this.peek();
    if (!t) throw new TfExprError('The formula ends too early.');
    this.i++;
    if (t.k === 'num') return { t: 'num', v: t.v };
    if (t.k === 'op') {
      if (t.v === '(') {
        const n = this.sum();
        this.expect(')');
        return n;
      }
      throw new TfExprError('Unexpected “{v}” at position {p}.', { v: t.v, p: t.p + 1 });
    }
    const v = t.v;
    if (v === 's') return { t: 's', jw: false };
    if (v === 'pi') return { t: 'num', v: Math.PI };
    if (v === 'exp') {
      this.expect('(');
      const a = this.sum();
      this.expect(')');
      return { t: 'exp', a };
    }
    if (v === 'j') {
      // jω, j ω, j*ω
      const star = this.isOp('*') ? 1 : 0;
      const n = this.toks[this.i + star];
      if (n?.k === 'id' && isOmega(n.v)) {
        this.i += star + 1;
        return { t: 's', jw: true };
      }
      throw new TfExprError('“j” only as jω (written jw, jω or j*w).');
    }
    if (isOmega(v)) throw new TfExprError('ω on its own is not allowed: write jω (jw) for the frequency variable, or ω_0 / w0 for a parameter.');
    return { t: 'var', name: v };
  }
}

/** Parse a formula into its syntax tree (throws TfExprError). */
function parseTfExpr(src: string): Node {
  if (src.length > 500) throw new TfExprError('The formula is too long (at most 500 characters).');
  return new Parser(lex(src)).parse();
}

const walk = (n: Node, f: (m: Node) => void) => {
  f(n);
  if (n.t === 'neg' || n.t === 'exp') walk(n.a, f);
  else if (n.t === 'op') {
    walk(n.a, f);
    walk(n.b, f);
  }
};

/** Parameter names in order of appearance (without s, jω, e, π); throws TfExprError. */
export function exprParams(src: string): string[] {
  const out: string[] = [];
  walk(parseTfExpr(src), (m) => m.t === 'var' && m.name !== 'e' && !out.includes(m.name) && out.push(m.name));
  return out;
}

// ---------------------------------------------------------------------------
// evaluation: rational function in s with a dead time

interface Rat {
  num: Poly;
  den: Poly;
  delay: number;
}
const isConst = (r: Rat) => trim(r.num).length === 1 && trim(r.den).length === 1 && !r.delay;
const constOf = (r: Rat) => trim(r.num)[0]! / trim(r.den)[0]!;
const isZero = (p: Poly) => trim(p).every((v) => v === 0);
const K = (v: number): Rat => ({ num: [v], den: [1], delay: 0 });

/** cancel common factors s^k */
function tidy(r: Rat): Rat {
  let num = trim(r.num);
  let den = trim(r.den);
  while (num.length > 1 && den.length > 1 && num[0] === 0 && den[0] === 0) {
    num = num.slice(1);
    den = den.slice(1);
  }
  return { num, den, delay: r.delay };
}

function evaluate(n: Node, vars: Record<string, number>): Rat {
  switch (n.t) {
    case 'num':
      return K(n.v);
    case 'var': {
      if (n.name === 'e') return K(Math.E);
      const v = vars[n.name];
      return K(v !== undefined && Number.isFinite(v) ? v : 1);
    }
    case 's':
      return { num: [0, 1], den: [1], delay: 0 };
    case 'neg': {
      const a = evaluate(n.a, vars);
      return { ...a, num: scale(a.num, -1) };
    }
    case 'exp': {
      const a = evaluate(n.a, vars);
      if (isConst(a)) return K(Math.exp(constOf(a)));
      // e^{−T_t s}: the exponent must be a constant times s
      const num = trim(a.num);
      const den = trim(a.den);
      if (den.length === 1 && num.length === 2 && num[0] === 0 && !a.delay) {
        const k = num[1]! / den[0]!;
        if (k <= 0) return { num: [1], den: [1], delay: -k };
      }
      throw new TfExprError('e^(…) is only allowed as a dead time e^(−T_t·s) with T_t ≥ 0.');
    }
    case 'op': {
      const a = evaluate(n.a, vars);
      const b = evaluate(n.b, vars);
      switch (n.op) {
        case '+':
        case '-': {
          if (Math.abs(a.delay - b.delay) > 1e-12) throw new TfExprError('A dead time e^(−T_t·s) may only be a factor of the whole transfer function, not one of two summands.');
          const bn = n.op === '-' ? scale(b.num, -1) : b.num;
          return tidy({ num: add(mul(a.num, b.den), mul(bn, a.den)), den: mul(a.den, b.den), delay: a.delay });
        }
        case '*':
          return tidy({ num: mul(a.num, b.num), den: mul(a.den, b.den), delay: a.delay + b.delay });
        case '/':
          if (isZero(b.num)) throw new TfExprError('Division by zero.');
          return tidy({ num: mul(a.num, b.den), den: mul(a.den, b.num), delay: a.delay - b.delay });
        case '^': {
          if (!isConst(b)) throw new TfExprError('The exponent must be a number (s and jω are not allowed there).');
          const k = constOf(b);
          if (isConst(a)) return K(constOf(a) ** k);
          if (!Number.isInteger(k) || Math.abs(k) > 20) throw new TfExprError('Powers of s or jω need a whole-number exponent between −20 and 20.');
          let num: Poly = [1];
          let den: Poly = [1];
          for (let i = 0; i < Math.abs(k); i++) {
            num = mul(num, a.num);
            den = mul(den, a.den);
          }
          if (k < 0) {
            if (isZero(num)) throw new TfExprError('Division by zero.');
            [num, den] = [den, num];
          }
          return tidy({ num, den, delay: a.delay * k });
        }
      }
    }
  }
}

/** The transfer function of a formula with these parameter values (throws TfExprError). */
export function exprTF(src: string, vars: Record<string, number> = {}): TF {
  const r = evaluate(parseTfExpr(src), vars);
  if (r.delay < -1e-12) throw new TfExprError('A dead time must not be negative (no e^(+T s)).');
  if (isZero(r.den)) throw new TfExprError('Division by zero.');
  if (trim(r.num).length > 21 || trim(r.den).length > 21) throw new TfExprError('The polynomials are too large (order at most 20).');
  if (![...r.num, ...r.den].every(Number.isFinite)) throw new TfExprError('A coefficient is not a finite number (check the parameter values).');
  return tf(r.num, r.den, Math.max(0, r.delay));
}

/** Value of a constant formula such as 2/3, 0,25 or 1/(2*pi) (null when it is not a constant). */
export function constValue(src: string): number | null {
  try {
    if (exprParams(src).length) return null;
    const r = evaluate(parseTfExpr(src), {});
    if (!isConst(r)) return null;
    const v = constOf(r);
    return Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// LaTeX

/** LaTeX for a parameter name: w_0 → \omega_{0}, K_S → K_{S}, T_vR → T_{\mathrm{vR}}, zeta → \zeta */
export function paramTex(name: string): string {
  const [base = '', ...rest] = name.split('_');
  const sub = rest.join('_');
  const b = base === 'w' ? '\\omega' : WORDS.includes(base) ? `\\${base}` : base;
  return sub ? `${b}_{${sub.length > 1 ? `\\mathrm{${sub}}` : sub}}` : b;
}

const fmt = (v: number) => {
  if (Math.abs(v - Math.PI) < 1e-12) return '\\pi';
  const s = String(Number(v.toPrecision(6)));
  return s.includes('e') ? s.replace(/e([+-]?\d+)/, (_, e: string) => `\\cdot 10^{${Number(e)}}`) : s;
};

const prec = (n: Node): number => (n.t === 'op' ? { '+': 1, '-': 1, '*': 2, '/': 3, '^': 4 }[n.op] : n.t === 'neg' ? 1.5 : 5);
const paren = (s: string) => `\\left(${s}\\right)`;

function tex(n: Node): string {
  // a·b/c is read as a·(b/c): the fraction takes only the last factor (K·ω₀²/(…)·(1 − T jω)/(1 + T jω))
  if (n.t === 'op' && n.op === '/' && n.a.t === 'op' && n.a.op === '*') return tex({ t: 'op', op: '*', a: n.a.a, b: { t: 'op', op: '/', a: n.a.b, b: n.b } });
  switch (n.t) {
    case 'num':
      return fmt(n.v);
    case 'var':
      return n.name === 'e' ? 'e' : paramTex(n.name);
    case 's':
      return n.jw ? 'j\\omega' : 's';
    case 'neg': {
      const a = tex(n.a);
      return `-${prec(n.a) <= 1.5 ? paren(a) : a}`;
    }
    case 'exp':
      return `e^{${tex(n.a)}}`;
    case 'op': {
      const a = tex(n.a);
      const b = tex(n.b);
      switch (n.op) {
        case '+':
          return `${a} + ${b}`;
        case '-':
          return `${a} - ${prec(n.b) <= 1.5 ? paren(b) : b}`;
        case '/':
          return `\\frac{${a}}{${b}}`;
        case '^': {
          const needs = prec(n.a) < 5 || (n.a.t === 's' && n.a.jw) || (n.a.t === 'num' && n.a.v < 0);
          return `${needs ? paren(a) : a}^{${b}}`;
        }
        case '*': {
          const pa = prec(n.a) < 2 ? paren(a) : a;
          const pb = prec(n.b) < 2 ? paren(b) : b;
          // a dot before a number and around fractions, a thin space otherwise (2\,D\,\omega_0\,j\omega)
          const dot = /^[\d.]/.test(pb) || (n.a.t === 'op' && n.a.op === '/') || (n.b.t === 'op' && n.b.op === '/');
          return `${pa}${dot ? ' \\cdot ' : '\\,'}${pb}`;
        }
      }
    }
  }
}

/** LaTeX of the formula as typed, and whether it is written in jω (G(jω)) or s (G(s)); throws TfExprError. */
export function exprTex(src: string): { tex: string; usesJw: boolean } {
  const n = parseTfExpr(src);
  let usesJw = false;
  walk(n, (m) => m.t === 's' && m.jw && (usesJw = true));
  return { tex: tex(n), usesJw };
}

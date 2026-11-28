/* Gallery for Students: random variables, moments and characteristic functions. */
(function () {
  'use strict';
  var NAVY = '#17385c', INK = '#0b1f3a', GOLD = '#a6863f', RED = '#b23a48', GREEN = '#2e7d5b', BLUE = '#2b5ea7', MUTED = '#5b6672';
  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  function $(id) { return document.getElementById(id); }
  function setup(id, w, h) {
    var cv = $(id);
    if (!cv || !cv.getContext) { return null; }
    cv.width = Math.round(w * DPR); cv.height = Math.round(h * DPR);
    var ctx = cv.getContext('2d'); ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    return { cv: cv, ctx: ctx, w: w, h: h, pos: function (e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * w / r.width, (e.clientY - r.top) * h / r.height]; } };
  }
  function button(id, fn) { var b = $(id); if (b) { b.addEventListener('click', fn); } }
  function fm(x, d) { if (!isFinite(x)) { return '\\infty'; } var p = Math.pow(10, d === undefined ? 3 : d), r = Math.round(x * p) / p; if (r === 0) { r = 0; } return String(r); }
  function paper(ctx, W, H) { var g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#f4f7fb'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  function label(ctx, txt, x, y, col, font, align) { ctx.font = font || '11px sans-serif'; ctx.textAlign = align || 'left'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.strokeText(txt, x, y); ctx.fillStyle = col; ctx.fillText(txt, x, y); ctx.textAlign = 'left'; }
  function gauss() { var u = 1 - Math.random(), v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  var LG = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  function lgamma(z) { if (z < 0.5) { return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * z))) - lgamma(1 - z); } z -= 1; var x = LG[0]; for (var i = 1; i < 9; i++) { x += LG[i] / (z + i); } var t = z + 7.5; return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x); }
  function rgamma(k) { if (k < 1) { return rgamma(k + 1) * Math.pow(Math.random(), 1 / k); } var d = k - 1 / 3, c = 1 / Math.sqrt(9 * d); for (;;) { var x = gauss(), v = Math.pow(1 + c * x, 3); if (v <= 0) { continue; } var u = Math.random(); if (Math.log(u) < 0.5 * x * x + d - d * v + d * Math.log(v)) { return d * v; } } }
  function erf(x) { var s = x < 0 ? -1 : 1; x = Math.abs(x); var t = 1 / (1 + 0.3275911 * x), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return s * y; }

  /* ---------- the distributions ---------- */
  var DIST = {
    bern: { name: 'Bernoulli', d: true, P: [['p', 0.05, 0.95, 0.05, 0.3]],
      pmf: function (k, p) { return k === 0 ? 1 - p[0] : k === 1 ? p[0] : 0; }, sup: function () { return [0, 1]; },
      r: function (p) { return Math.random() < p[0] ? 1 : 0; }, mean: function (p) { return p[0]; }, vr: function (p) { return p[0] * (1 - p[0]); },
      tex: ['p(1)=p,\\; p(0)=1-p', 'p', 'p(1-p)', '1-p+pe^{it}'] },
    binom: { name: 'Binomial', d: true, P: [['n', 1, 40, 1, 12], ['p', 0.05, 0.95, 0.05, 0.35]],
      pmf: function (k, p) { var n = p[0]; return k < 0 || k > n ? 0 : Math.exp(lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1) + k * Math.log(p[1]) + (n - k) * Math.log(1 - p[1])); },
      sup: function (p) { return [0, p[0]]; }, r: function (p) { var s = 0; for (var i = 0; i < p[0]; i++) { if (Math.random() < p[1]) { s++; } } return s; },
      mean: function (p) { return p[0] * p[1]; }, vr: function (p) { return p[0] * p[1] * (1 - p[1]); },
      tex: ['\\binom{n}{k}p^k(1-p)^{n-k}', 'np', 'np(1-p)', '(1-p+pe^{it})^n'] },
    pois: { name: 'Poisson', d: true, P: [['λ', 0.2, 20, 0.2, 4]],
      pmf: function (k, p) { return Math.exp(-p[0] + k * Math.log(p[0]) - lgamma(k + 1)); }, sup: function (p) { return [0, Math.ceil(p[0] + 5 * Math.sqrt(p[0]) + 4)]; },
      r: function (p) { var L = Math.exp(-p[0]), k = 0, q = 1; do { k++; q *= Math.random(); } while (q > L); return k - 1; },
      mean: function (p) { return p[0]; }, vr: function (p) { return p[0]; }, tex: ['e^{-\\lambda}\\frac{\\lambda^k}{k!}', '\\lambda', '\\lambda', 'e^{\\lambda(e^{it}-1)}'] },
    geom: { name: 'Geometric', d: true, P: [['p', 0.05, 0.95, 0.05, 0.25]],
      pmf: function (k, p) { return k < 1 ? 0 : Math.pow(1 - p[0], k - 1) * p[0]; }, sup: function (p) { return [1, Math.ceil(Math.log(0.002) / Math.log(1 - p[0])) + 1]; },
      r: function (p) { return Math.ceil(Math.log(1 - Math.random()) / Math.log(1 - p[0])); }, mean: function (p) { return 1 / p[0]; }, vr: function (p) { return (1 - p[0]) / (p[0] * p[0]); },
      tex: ['(1-p)^{k-1}p,\\ k\\ge1', '1/p', '(1-p)/p^2', '\\frac{pe^{it}}{1-(1-p)e^{it}}'] },
    unif: { name: 'Uniform', d: false, P: [['a', -3, 2, 0.1, 0], ['b', -2, 5, 0.1, 2]],
      pdf: function (x, p) { var a = Math.min(p[0], p[1] - 0.1), b = p[1]; return x >= a && x <= b ? 1 / (b - a) : 0; }, sup: function (p) { var a = Math.min(p[0], p[1] - 0.1); return [a - 0.5, p[1] + 0.5]; },
      r: function (p) { var a = Math.min(p[0], p[1] - 0.1); return a + (p[1] - a) * Math.random(); }, mean: function (p) { return (Math.min(p[0], p[1] - 0.1) + p[1]) / 2; }, vr: function (p) { var a = Math.min(p[0], p[1] - 0.1); return Math.pow(p[1] - a, 2) / 12; },
      tex: ['\\frac{1}{b-a}\\mathbf 1_{[a,b]}(x)', '\\frac{a+b}{2}', '\\frac{(b-a)^2}{12}', '\\frac{e^{itb}-e^{ita}}{it(b-a)}'] },
    expo: { name: 'Exponential', d: false, P: [['λ', 0.2, 4, 0.1, 1]],
      pdf: function (x, p) { return x < 0 ? 0 : p[0] * Math.exp(-p[0] * x); }, sup: function (p) { return [-0.3 / p[0], 6 / p[0]]; },
      r: function (p) { return -Math.log(1 - Math.random()) / p[0]; }, mean: function (p) { return 1 / p[0]; }, vr: function (p) { return 1 / (p[0] * p[0]); },
      tex: ['\\lambda e^{-\\lambda x},\\ x\\ge0', '1/\\lambda', '1/\\lambda^2', '\\frac{\\lambda}{\\lambda-it}'] },
    norm: { name: 'Normal', d: false, P: [['μ', -3, 3, 0.1, 0], ['σ', 0.2, 3, 0.1, 1]],
      pdf: function (x, p) { return Math.exp(-0.5 * Math.pow((x - p[0]) / p[1], 2)) / (p[1] * Math.sqrt(2 * Math.PI)); }, sup: function (p) { return [p[0] - 4.2 * p[1], p[0] + 4.2 * p[1]]; },
      r: function (p) { return p[0] + p[1] * gauss(); }, mean: function (p) { return p[0]; }, vr: function (p) { return p[1] * p[1]; },
      tex: ['\\frac{1}{\\sigma\\sqrt{2\\pi}}e^{-(x-\\mu)^2/2\\sigma^2}', '\\mu', '\\sigma^2', 'e^{i\\mu t-\\sigma^2t^2/2}'] },
    gamma: { name: 'Gamma', d: false, P: [['k', 0.3, 10, 0.1, 2.5], ['θ', 0.2, 3, 0.1, 1]],
      pdf: function (x, p) { return x <= 0 ? 0 : Math.exp((p[0] - 1) * Math.log(x) - x / p[1] - lgamma(p[0]) - p[0] * Math.log(p[1])); }, sup: function (p) { return [-0.2, p[0] * p[1] + 6 * Math.sqrt(p[0]) * p[1] + 1]; },
      r: function (p) { return rgamma(p[0]) * p[1]; }, mean: function (p) { return p[0] * p[1]; }, vr: function (p) { return p[0] * p[1] * p[1]; },
      tex: ['\\frac{x^{k-1}e^{-x/\\theta}}{\\Gamma(k)\\theta^k}', 'k\\theta', 'k\\theta^2', '(1-i\\theta t)^{-k}'] },
    beta: { name: 'Beta', d: false, P: [['a', 0.3, 8, 0.1, 2], ['b', 0.3, 8, 0.1, 5]],
      pdf: function (x, p) { return x <= 0 || x >= 1 ? 0 : Math.exp((p[0] - 1) * Math.log(x) + (p[1] - 1) * Math.log(1 - x) + lgamma(p[0] + p[1]) - lgamma(p[0]) - lgamma(p[1])); }, sup: function () { return [-0.05, 1.05]; },
      r: function (p) { var x = rgamma(p[0]), y = rgamma(p[1]); return x / (x + y); }, mean: function (p) { return p[0] / (p[0] + p[1]); }, vr: function (p) { var s = p[0] + p[1]; return p[0] * p[1] / (s * s * (s + 1)); },
      tex: ['\\frac{x^{a-1}(1-x)^{b-1}}{B(a,b)}', '\\frac{a}{a+b}', '\\frac{ab}{(a+b)^2(a+b+1)}', '{}_1F_1(a;a+b;it)'] },
    chi2: { name: 'Chi-square', d: false, P: [['k', 1, 20, 1, 4]],
      pdf: function (x, p) { var k = p[0] / 2; return x <= 0 ? 0 : Math.exp((k - 1) * Math.log(x) - x / 2 - lgamma(k) - k * Math.LN2); }, sup: function (p) { return [-0.3, p[0] + 6 * Math.sqrt(2 * p[0]) + 1]; },
      r: function (p) { return 2 * rgamma(p[0] / 2); }, mean: function (p) { return p[0]; }, vr: function (p) { return 2 * p[0]; },
      tex: ['\\frac{x^{k/2-1}e^{-x/2}}{2^{k/2}\\Gamma(k/2)}', 'k', '2k', '(1-2it)^{-k/2}'] },
    stud: { name: 'Student t', d: false, P: [['ν', 1, 30, 1, 3]],
      pdf: function (x, p) { var v = p[0]; return Math.exp(lgamma((v + 1) / 2) - lgamma(v / 2) - 0.5 * Math.log(v * Math.PI) - (v + 1) / 2 * Math.log(1 + x * x / v)); }, sup: function () { return [-6, 6]; },
      r: function (p) { return gauss() / Math.sqrt(2 * rgamma(p[0] / 2) / p[0]); }, mean: function (p) { return p[0] > 1 ? 0 : NaN; }, vr: function (p) { return p[0] > 2 ? p[0] / (p[0] - 2) : p[0] > 1 ? Infinity : NaN; },
      tex: ['\\frac{\\Gamma(\\frac{\\nu+1}{2})}{\\sqrt{\\nu\\pi}\\,\\Gamma(\\frac\\nu2)}\\bigl(1+\\tfrac{x^2}{\\nu}\\bigr)^{-\\frac{\\nu+1}{2}}', '0\\ (\\nu>1)', '\\frac{\\nu}{\\nu-2}\\ (\\nu>2)', '\\frac{K_{\\nu/2}(\\sqrt\\nu|t|)(\\sqrt\\nu|t|)^{\\nu/2}}{\\Gamma(\\nu/2)2^{\\nu/2-1}}'] },
    cauchy: { name: 'Cauchy', d: false, P: [['x₀', -2, 2, 0.1, 0], ['γ', 0.2, 2, 0.1, 1]],
      pdf: function (x, p) { return 1 / (Math.PI * p[1] * (1 + Math.pow((x - p[0]) / p[1], 2))); }, sup: function (p) { return [p[0] - 8 * p[1], p[0] + 8 * p[1]]; },
      r: function (p) { return p[0] + p[1] * Math.tan(Math.PI * (Math.random() - 0.5)); }, mean: function () { return NaN; }, vr: function () { return NaN; },
      tex: ['\\frac{1}{\\pi\\gamma\\,(1+((x-x_0)/\\gamma)^2)}', '\\text{does not exist}', '\\text{does not exist}', 'e^{ix_0t-\\gamma|t|}'] },
    lnorm: { name: 'Lognormal', d: false, P: [['μ', -1, 1.5, 0.1, 0], ['σ', 0.1, 1.2, 0.05, 0.5]],
      pdf: function (x, p) { return x <= 0 ? 0 : Math.exp(-Math.pow(Math.log(x) - p[0], 2) / (2 * p[1] * p[1])) / (x * p[1] * Math.sqrt(2 * Math.PI)); }, sup: function (p) { return [-0.2, Math.exp(p[0] + 3 * p[1]) + 0.5]; },
      r: function (p) { return Math.exp(p[0] + p[1] * gauss()); }, mean: function (p) { return Math.exp(p[0] + p[1] * p[1] / 2); }, vr: function (p) { return (Math.exp(p[1] * p[1]) - 1) * Math.exp(2 * p[0] + p[1] * p[1]); },
      tex: ['\\frac{1}{x\\sigma\\sqrt{2\\pi}}e^{-(\\ln x-\\mu)^2/2\\sigma^2}', 'e^{\\mu+\\sigma^2/2}', '(e^{\\sigma^2}-1)e^{2\\mu+\\sigma^2}', '\\text{no closed form; all moments finite, not determined by them}'] },
    weib: { name: 'Weibull', d: false, P: [['k', 0.5, 5, 0.1, 1.8], ['λ', 0.3, 3, 0.1, 1]],
      pdf: function (x, p) { return x < 0 ? 0 : (p[0] / p[1]) * Math.pow(x / p[1], p[0] - 1) * Math.exp(-Math.pow(x / p[1], p[0])); }, sup: function (p) { return [-0.1, p[1] * Math.pow(7, 1 / p[0])]; },
      r: function (p) { return p[1] * Math.pow(-Math.log(1 - Math.random()), 1 / p[0]); }, mean: function (p) { return p[1] * Math.exp(lgamma(1 + 1 / p[0])); }, vr: function (p) { return p[1] * p[1] * (Math.exp(lgamma(1 + 2 / p[0])) - Math.exp(2 * lgamma(1 + 1 / p[0]))); },
      tex: ['\\frac k\\lambda\\bigl(\\frac x\\lambda\\bigr)^{k-1}e^{-(x/\\lambda)^k}', '\\lambda\\Gamma(1+1/k)', '\\lambda^2[\\Gamma(1+\\frac2k)-\\Gamma(1+\\frac1k)^2]', '\\sum_{n\\ge0}\\frac{(it)^n\\lambda^n}{n!}\\Gamma(1+n/k)\\ (k\\ge1)'] },
    lap: { name: 'Laplace', d: false, P: [['μ', -2, 2, 0.1, 0], ['b', 0.2, 2, 0.1, 1]],
      pdf: function (x, p) { return Math.exp(-Math.abs(x - p[0]) / p[1]) / (2 * p[1]); }, sup: function (p) { return [p[0] - 7 * p[1], p[0] + 7 * p[1]]; },
      r: function (p) { var u = Math.random() - 0.5; return p[0] - p[1] * Math.sign(u) * Math.log(1 - 2 * Math.abs(u)); }, mean: function (p) { return p[0]; }, vr: function (p) { return 2 * p[1] * p[1]; },
      tex: ['\\frac{1}{2b}e^{-|x-\\mu|/b}', '\\mu', '2b^2', '\\frac{e^{i\\mu t}}{1+b^2t^2}'] }
  };
  function dens(D, x, p) { return D.d ? D.pmf(x, p) : D.pdf(x, p); }
  function numMoments(D, p) {
    var s = D.sup(p), m1 = 0, m2 = 0, m3 = 0, m4 = 0, tot = 0, k, x, w;
    if (D === DIST.cauchy) { return null; }
    if (D.d) { for (k = s[0]; k <= s[1] + 40; k++) { w = D.pmf(k, p); if (!(w > 0)) { continue; } tot += w; m1 += w * k; } m1 /= tot; for (k = s[0]; k <= s[1] + 40; k++) { w = D.pmf(k, p); if (!(w > 0)) { continue; } x = k - m1; m2 += w * x * x; m3 += w * x * x * x; m4 += w * x * x * x * x; } }
    else {
      var lo = D === DIST.stud ? -400 : s[0] - 2 * (s[1] - s[0]), hi = D === DIST.stud ? 400 : s[1] + 3 * (s[1] - s[0]), n = 40000, h = (hi - lo) / n;
      for (k = 0; k <= n; k++) { x = lo + k * h; w = D.pdf(x, p) * h; if (!(w > 0)) { continue; } tot += w; m1 += w * x; } m1 /= tot;
      for (k = 0; k <= n; k++) { x = lo + k * h; w = D.pdf(x, p) * h; if (!(w > 0)) { continue; } var y = x - m1; m2 += w * y * y; m3 += w * y * y * y; m4 += w * y * y * y * y; }
    }
    m2 /= tot; m3 /= tot; m4 /= tot;
    return { mean: m1, vr: m2, skew: m3 / Math.pow(m2, 1.5), kurt: m4 / (m2 * m2) - 3 };
  }
  function cf(D, t, p) {
    if (D === DIST.cauchy) { return [Math.exp(-p[1] * Math.abs(t)) * Math.cos(p[0] * t), Math.exp(-p[1] * Math.abs(t)) * Math.sin(p[0] * t)]; }
    var s = D.sup(p), re = 0, im = 0, tot = 0, k, x, w;
    if (D.d) { for (k = s[0]; k <= s[1] + 40; k++) { w = D.pmf(k, p); if (!(w > 0)) { continue; } re += w * Math.cos(t * k); im += w * Math.sin(t * k); tot += w; } }
    else {
      var lo = D === DIST.stud ? -200 : s[0] - (s[1] - s[0]), hi = D === DIST.stud ? 200 : s[1] + 2 * (s[1] - s[0]), n = 6000, h = (hi - lo) / n;
      for (k = 0; k <= n; k++) { x = lo + k * h; w = D.pdf(x, p) * h; if (!(w > 0)) { continue; } re += w * Math.cos(t * x); im += w * Math.sin(t * x); tot += w; }
    }
    return [re / tot, im / tot];
  }
  function fill(sel, keys) { keys.forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = DIST[k].name + (DIST[k].d ? ' (discrete)' : ''); sel.appendChild(o); }); }
  function params(box, D, onchange) {
    box.innerHTML = '';
    var vals = D.P.map(function (q) { return q[4]; });
    D.P.forEach(function (q, i) {
      var l = document.createElement('label'); l.innerHTML = q[0] + ' <input type="range" min="' + q[1] + '" max="' + q[2] + '" step="' + q[3] + '" value="' + q[4] + '" /> <span>' + q[4] + '</span>';
      var inp = l.querySelector('input'), sp = l.querySelector('span');
      inp.addEventListener('input', function () { vals[i] = +inp.value; sp.textContent = inp.value; onchange(); });
      box.appendChild(l);
    });
    return vals;
  }

  /* ================= Gallery of random variables ================= */
  (function () {
    var S = setup('rv-canvas', 640, 270);
    if (!S) { return; }
    var ctx = S.ctx, sel = $('rv-dist'), box = $('rv-params'), tex = $('rv-tex'), key = 'norm', p, samples = [];
    fill(sel, Object.keys(DIST)); sel.value = key;
    function draw() {
      var D = DIST[key], s = D.sup(p), W = 640, H = 270, lo = s[0], hi = s[1];
      if (D.d) { lo = s[0] - 0.7; hi = s[1] + 0.7; }
      paper(ctx, W, H);
      var X0 = 24, Wd = 290, Y0 = H - 30, Hh = H - 58, k, top = 0, x;
      function X(v) { return X0 + (v - lo) / (hi - lo) * Wd; }
      if (D.d) { for (k = s[0]; k <= s[1]; k++) { top = Math.max(top, D.pmf(k, p)); } } else { for (k = 0; k <= 400; k++) { x = lo + (hi - lo) * k / 400; top = Math.max(top, D.pdf(x, p)); } }
      top = Math.min(top, 6) * 1.12 || 1;
      // sample histogram
      if (samples.length) {
        var bins = D.d ? null : 40, cnt = {}, bw = (hi - lo) / 40;
        samples.forEach(function (v) { var b = D.d ? v : Math.floor((v - lo) / bw); cnt[b] = (cnt[b] || 0) + 1; });
        Object.keys(cnt).forEach(function (b) {
          var c = cnt[b] / samples.length, hgt, xl, w;
          if (D.d) { hgt = c / top * Hh; xl = X(+b - 0.35); w = X(+b + 0.35) - xl; } else { hgt = c / bw / top * Hh; xl = X(lo + (+b) * bw); w = X(lo + (+b + 1) * bw) - xl; }
          if (xl < X0 - 1 || xl > X0 + Wd) { return; }
          ctx.fillStyle = 'rgba(43,94,167,0.25)'; ctx.fillRect(xl + 0.5, Y0 - Math.min(hgt, Hh + 10), w - 1, Math.min(hgt, Hh + 10));
        });
      }
      var m = D.mean(p), v = D.vr(p);
      if (isFinite(m) && isFinite(v)) { ctx.fillStyle = 'rgba(166,134,63,0.10)'; ctx.fillRect(X(m - Math.sqrt(v)), 18, X(m + Math.sqrt(v)) - X(m - Math.sqrt(v)), Y0 - 18); }
      if (D.d) {
        for (k = s[0]; k <= s[1]; k++) { var hp = D.pmf(k, p) / top * Hh; ctx.strokeStyle = NAVY; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(X(k), Y0); ctx.lineTo(X(k), Y0 - hp); ctx.stroke(); ctx.beginPath(); ctx.arc(X(k), Y0 - hp, 3.8, 0, 2 * Math.PI); ctx.fillStyle = NAVY; ctx.fill(); }
      } else {
        ctx.beginPath(); for (k = 0; k <= 500; k++) { x = lo + (hi - lo) * k / 500; ctx[k ? 'lineTo' : 'moveTo'](X(x), Y0 - Math.min(D.pdf(x, p), top) / top * Hh); }
        ctx.lineTo(X(hi), Y0); ctx.lineTo(X(lo), Y0); ctx.closePath(); var g = ctx.createLinearGradient(0, 18, 0, Y0); g.addColorStop(0, 'rgba(23,56,92,0.30)'); g.addColorStop(1, 'rgba(23,56,92,0.04)'); ctx.fillStyle = g; ctx.fill();
        ctx.beginPath(); for (k = 0; k <= 500; k++) { x = lo + (hi - lo) * k / 500; ctx[k ? 'lineTo' : 'moveTo'](X(x), Y0 - Math.min(D.pdf(x, p), top) / top * Hh); } ctx.strokeStyle = NAVY; ctx.lineWidth = 2.4; ctx.stroke();
      }
      if (isFinite(m)) { ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(X(m), 16); ctx.lineTo(X(m), Y0); ctx.stroke(); ctx.setLineDash([]); label(ctx, 'E X', X(m) + 4, 26, GOLD, 'bold 11px sans-serif'); }
      ctx.strokeStyle = '#aab7c6'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X0 + Wd, Y0); ctx.stroke();
      label(ctx, D.d ? 'probability mass function p(k)' : 'density f(x)', X0, 12, INK, 'bold 11px sans-serif');
      ctx.fillStyle = MUTED; ctx.font = '10px sans-serif'; ctx.fillText(fm(lo, 1), X0 - 4, Y0 + 13); ctx.fillText(fm(hi, 1), X0 + Wd - 14, Y0 + 13);
      // CDF
      var C0 = 344, Cw = 280;
      function XC(v2) { return C0 + (v2 - lo) / (hi - lo) * Cw; }
      ctx.strokeStyle = '#e8edf3'; [0, 0.5, 1].forEach(function (u) { ctx.beginPath(); ctx.moveTo(C0, Y0 - u * Hh); ctx.lineTo(C0 + Cw, Y0 - u * Hh); ctx.stroke(); });
      ctx.beginPath(); var F = 0;
      if (D.d) {
        var px = XC(lo); ctx.moveTo(px, Y0);
        for (k = s[0]; k <= s[1]; k++) { ctx.lineTo(XC(k), Y0 - F * Hh); F += D.pmf(k, p); ctx.lineTo(XC(k), Y0 - F * Hh); }
        ctx.lineTo(XC(hi), Y0 - F * Hh);
      } else {
        var n2 = 1500, h2 = (hi - lo) / n2, pre = 0;
        if (key === 'norm') { pre = 0; }
        for (k = 0; k <= n2; k++) { x = lo + k * h2; F += D.pdf(x, p) * h2; var Fx = key === 'cauchy' ? 0.5 + Math.atan((x - p[0]) / p[1]) / Math.PI : key === 'norm' ? 0.5 * (1 + erf((x - p[0]) / (p[1] * Math.SQRT2))) : Math.min(1, F); ctx[k ? 'lineTo' : 'moveTo'](XC(x), Y0 - Fx * Hh); }
      }
      ctx.strokeStyle = RED; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.strokeStyle = '#aab7c6'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(C0, Y0); ctx.lineTo(C0 + Cw, Y0); ctx.stroke();
      label(ctx, 'distribution function F(x) = P(X ≤ x)', C0, 12, INK, 'bold 11px sans-serif');
      ctx.fillStyle = MUTED; ctx.fillText('1', C0 - 10, Y0 - Hh + 3); ctx.fillText('0', C0 - 10, Y0 + 3);
      var M = numMoments(D, p), t = D.tex;
      tex.innerHTML = '<div class="rv-row">\\(' + (D.d ? 'p(k)=' : 'f(x)=') + t[0] + '\\)</div>' +
        '<div class="rv-row">\\(\\mathbb E X=' + t[1] + '\\qquad \\operatorname{Var}X=' + t[2] + '\\)</div>' +
        '<div class="rv-row">\\(\\varphi_X(t)=\\mathbb E\\,e^{itX}=' + t[3] + '\\)</div>' +
        '<div class="rv-row rv-num">' + (M ? 'mean ' + fm(M.mean) + ' &middot; variance ' + fm(M.vr) + ' &middot; skewness ' + fm(M.skew, 2) + ' &middot; excess kurtosis ' + fm(M.kurt, 2) : 'no mean, no variance: the tails are too heavy') +
        (samples.length ? ' &middot; ' + samples.length + ' draws (blue)' : '') + '</div>' +
        '<div class="rv-row rv-num">' + (D.d ? 'A discrete variable: \\(F\\) jumps by \\(p(k)\\) at each value.' : 'Absolutely continuous: \\(F(x)=\\int_{-\\infty}^x f(u)\\,du\\) and \\(f=F\'\\) almost everywhere; every single point has probability 0.') + '</div>';
    }
    function change() { samples = []; draw(); }
    sel.addEventListener('change', function () { key = sel.value; p = params(box, DIST[key], change); change(); });
    button('rv-sample', function () { var D = DIST[key]; for (var i = 0; i < 2000; i++) { samples.push(D.r(p)); } draw(); });
    p = params(box, DIST[key], change); draw();
  })();

  /* ================= Moments and Chebyshev ================= */
  (function () {
    var S = setup('cheb-canvas', 300, 230);
    if (!S) { return; }
    var ctx = S.ctx, sel = $('cheb-dist'), kIn = $('cheb-k'), read = $('cheb-read');
    var OPT = { norm: [0, 1], expo: [1], unif: [0, 2], lap: [0, 1], stud: [5] }, key = 'norm';
    Object.keys(OPT).forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = DIST[k].name + (k === 'stud' ? ' (ν = 5)' : ''); sel.appendChild(o); });
    function draw() {
      var D = DIST[key], p = OPT[key], k = +kIn.value, m = D.mean(p), sd = Math.sqrt(D.vr(p)), W = 300, H = 230, lo = m - 5 * sd, hi = m + 5 * sd, X0 = 14, Wd = 272, Y0 = 190, Hh = 160, top = 0, i, x;
      $('cheb-kv').textContent = k.toFixed(2);
      paper(ctx, W, H);
      for (i = 0; i <= 400; i++) { x = lo + (hi - lo) * i / 400; top = Math.max(top, D.pdf(x, p)); } top *= 1.1;
      function X(v) { return X0 + (v - lo) / (hi - lo) * Wd; }
      function Y(v) { return Y0 - v / top * Hh; }
      var tail = 0, n = 6000, h = (hi - lo + 40 * sd) / n;
      for (i = 0; i <= n; i++) { x = lo - 20 * sd + i * h; if (Math.abs(x - m) >= k * sd) { tail += D.pdf(x, p) * h; } }
      [[lo, m - k * sd], [m + k * sd, hi]].forEach(function (r) { ctx.beginPath(); ctx.moveTo(X(r[0]), Y0); for (var j = 0; j <= 100; j++) { var xx = r[0] + (r[1] - r[0]) * j / 100; ctx.lineTo(X(xx), Y(D.pdf(xx, p))); } ctx.lineTo(X(r[1]), Y0); ctx.closePath(); ctx.fillStyle = 'rgba(178,58,72,0.45)'; ctx.fill(); });
      ctx.beginPath(); for (i = 0; i <= 400; i++) { x = lo + (hi - lo) * i / 400; ctx[i ? 'lineTo' : 'moveTo'](X(x), Y(D.pdf(x, p))); } ctx.strokeStyle = NAVY; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.strokeStyle = '#aab7c6'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X0 + Wd, Y0); ctx.stroke();
      [m - k * sd, m + k * sd].forEach(function (c) { ctx.strokeStyle = RED; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(X(c), 20); ctx.lineTo(X(c), Y0); ctx.stroke(); ctx.setLineDash([]); });
      // bars
      var bx = 14, by = 208; ctx.fillStyle = '#e8edf3'; ctx.fillRect(bx, by, 272, 8); ctx.fillStyle = RED; ctx.fillRect(bx, by, 272 * Math.min(1, tail), 8);
      ctx.fillStyle = GOLD; ctx.fillRect(bx + 272 * Math.min(1, 1 / (k * k)) - 1.5, by - 3, 3, 14);
      read.innerHTML = 'Chebyshev: \\(\\mathbb P(|X-\\mu|\\ge k\\sigma)\\le 1/k^2\\), from Markov&rsquo;s inequality applied to \\((X-\\mu)^2\\). Here the red tails have probability <strong>' + fm(tail, 4) + '</strong> and the bound (gold mark) is \\(' + fm(Math.min(1, 1 / (k * k)), 4) + '\\): it holds for every distribution with a variance, so it is crude for any single one.';
    }
    sel.addEventListener('change', function () { key = sel.value; draw(); }); kIn.addEventListener('input', draw);
    draw();
  })();

  /* ================= The characteristic function ================= */
  (function () {
    var S = setup('cf-canvas', 640, 300);
    if (!S) { return; }
    var ctx = S.ctx, sel = $('cf-dist'), tIn = $('cf-t'), read = $('cf-read'), key = 'norm', xs = [], anim = 0;
    var OPT = { norm: [0.5, 1], expo: [1], unif: [0, 2], pois: [3], binom: [10, 0.3], cauchy: [0, 1], gamma: [2.5, 1], lap: [0, 1] };
    Object.keys(OPT).forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = DIST[k].name; sel.appendChild(o); });
    var curve = [];
    function prep() { var D = DIST[key], p = OPT[key]; xs = []; for (var i = 0; i < 260; i++) { xs.push(D.r(p)); } curve = []; for (var j = 0; j <= 240; j++) { var t = -8 + 16 * j / 240; curve.push([t, cf(D, t, p)]); } draw(); }
    function draw() {
      var D = DIST[key], p = OPT[key], t = +tIn.value, W = 640, H = 300, C = [150, 150], R = 118;
      $('cf-tv').textContent = t.toFixed(2);
      paper(ctx, W, H);
      ctx.strokeStyle = '#e3e9f0'; ctx.beginPath(); ctx.moveTo(C[0] - R - 16, C[1]); ctx.lineTo(C[0] + R + 16, C[1]); ctx.moveTo(C[0], C[1] - R - 16); ctx.lineTo(C[0], C[1] + R + 16); ctx.stroke();
      ctx.beginPath(); ctx.arc(C[0], C[1], R, 0, 2 * Math.PI); ctx.strokeStyle = '#b9c6d6'; ctx.lineWidth = 1.5; ctx.stroke();
      label(ctx, 'Re', C[0] + R + 4, C[1] - 4, MUTED); label(ctx, 'Im', C[0] + 4, C[1] - R - 6, MUTED);
      var sr = 0, si = 0;
      xs.forEach(function (x) { var a = t * x, px = C[0] + R * Math.cos(a), py = C[1] - R * Math.sin(a); sr += Math.cos(a); si += Math.sin(a); ctx.beginPath(); ctx.arc(px, py, 2.6, 0, 2 * Math.PI); ctx.fillStyle = 'rgba(43,94,167,0.35)'; ctx.fill(); });
      sr /= xs.length; si /= xs.length;
      // trace of phi(s), s from 0 to t
      ctx.beginPath(); var n = 120;
      for (var j = 0; j <= n; j++) { var s = t * j / n, f = cf(D, s, p); ctx[j ? 'lineTo' : 'moveTo'](C[0] + R * f[0], C[1] - R * f[1]); }
      ctx.strokeStyle = 'rgba(166,134,63,0.8)'; ctx.lineWidth = 2; ctx.stroke();
      var ph = cf(D, t, p);
      ctx.strokeStyle = NAVY; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(C[0], C[1]); ctx.lineTo(C[0] + R * ph[0], C[1] - R * ph[1]); ctx.stroke();
      ctx.beginPath(); ctx.arc(C[0] + R * ph[0], C[1] - R * ph[1], 5, 0, 2 * Math.PI); ctx.fillStyle = NAVY; ctx.fill();
      ctx.beginPath(); ctx.arc(C[0] + R * sr, C[1] - R * si, 5, 0, 2 * Math.PI); ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.stroke();
      label(ctx, 'φ(t)', C[0] + R * ph[0] + 7, C[1] - R * ph[1] - 6, NAVY, 'bold 12px sans-serif');
      // right panel: Re, Im, |phi|
      var X0 = 330, Wd = 290, Y0 = 150, Hh = 115;
      function X(v) { return X0 + (v + 8) / 16 * Wd; }
      function Y(v) { return Y0 - v * Hh; }
      ctx.strokeStyle = '#e8edf3'; [-1, 0, 1].forEach(function (v) { ctx.beginPath(); ctx.moveTo(X0, Y(v)); ctx.lineTo(X0 + Wd, Y(v)); ctx.stroke(); });
      [[0, NAVY, 2.4, []], [1, RED, 2, []], [2, GOLD, 1.6, [5, 4]]].forEach(function (c) {
        ctx.beginPath(); curve.forEach(function (q, i) { var v = c[0] === 0 ? q[1][0] : c[0] === 1 ? q[1][1] : Math.hypot(q[1][0], q[1][1]); ctx[i ? 'lineTo' : 'moveTo'](X(q[0]), Y(v)); });
        ctx.strokeStyle = c[1]; ctx.lineWidth = c[2]; ctx.setLineDash(c[3]); ctx.stroke(); ctx.setLineDash([]);
      });
      ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(t), 25); ctx.lineTo(X(t), 275); ctx.stroke();
      ctx.fillStyle = MUTED; ctx.font = '10px sans-serif'; [-8, -4, 0, 4, 8].forEach(function (v) { ctx.fillText(String(v), X(v) - 4, 290); }); ctx.fillText('1', X0 - 10, Y(1) + 3); ctx.fillText('−1', X0 - 14, Y(-1) + 3);
      label(ctx, 'Re φ', X0 + 4, 20, NAVY, 'bold 11px sans-serif'); label(ctx, 'Im φ', X0 + 50, 20, RED, 'bold 11px sans-serif'); label(ctx, '|φ|', X0 + 96, 20, GOLD, 'bold 11px sans-serif');
      read.innerHTML = '\\(\\varphi_X(t)=\\mathbb E\\,e^{itX}=' + D.tex[3] + '\\). Each blue dot is \\(e^{itX_k}\\) for one draw \\(X_k\\), a point on the unit circle; their average (red ring) estimates \\(\\varphi(t)\\) (navy). ' +
        'Always \\(\\varphi(0)=1\\) and \\(|\\varphi(t)|\\le1\\); \\(\\varphi\'(0)=i\\,\\mathbb E X\\) when the mean exists; the characteristic function determines the distribution, and \\(\\varphi_{X+Y}=\\varphi_X\\varphi_Y\\) for independent \\(X,Y\\), which is how the central limit theorem is proved. ' +
        (key === 'cauchy' ? 'For Cauchy, \\(\\varphi\\) has a corner at 0: no mean.' : D.d ? 'For an integer-valued variable \\(\\varphi\\) is \\(2\\pi\\)-periodic.' : 'For a density, \\(\\varphi(t)\\to0\\) as \\(|t|\\to\\infty\\) (Riemann&ndash;Lebesgue).');
    }
    sel.addEventListener('change', function () { key = sel.value; prep(); });
    tIn.addEventListener('input', draw);
    button('cf-play', function () { cancelAnimationFrame(anim); tIn.value = 0; (function st() { tIn.value = Math.min(8, +tIn.value + 0.04); draw(); if (+tIn.value < 8) { anim = requestAnimationFrame(st); } })(); });
    button('cf-new', prep);
    prep();
  })();

  /* ================= Inverse transform sampling ================= */
  (function () {
    var S = setup('inv-canvas', 300, 260);
    if (!S) { return; }
    var ctx = S.ctx, sel = $('inv-dist'), read = $('inv-read'), key = 'expo', us = [];
    var INV = {
      expo: [function (u) { return -Math.log(1 - u); }, 0, 5, 'F^{-1}(u)=-\\log(1-u)', 'Exponential(1)'],
      norm: [function (u) { var lo = -6, hi = 6; for (var i = 0; i < 50; i++) { var m = (lo + hi) / 2; if (0.5 * (1 + erf(m / Math.SQRT2)) < u) { lo = m; } else { hi = m; } } return (lo + hi) / 2; }, -3.5, 3.5, 'F^{-1}=\\Phi^{-1}', 'Normal(0,1)'],
      cauchy: [function (u) { return Math.tan(Math.PI * (u - 0.5)); }, -6, 6, 'F^{-1}(u)=\\tan(\\pi(u-\\tfrac12))', 'Cauchy'],
      weib: [function (u) { return Math.pow(-Math.log(1 - u), 1 / 2); }, 0, 3, 'F^{-1}(u)=(-\\log(1-u))^{1/2}', 'Weibull(2,1)']
    };
    Object.keys(INV).forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = INV[k][4]; sel.appendChild(o); });
    sel.value = key;
    function draw() {
      var I = INV[key], f = I[0], lo = I[1], hi = I[2], W = 300, H = 260, X0 = 30, Wd = 255, Y0 = 170, Hh = 150, i;
      function X(v) { return X0 + (v - lo) / (hi - lo) * Wd; }
      function Y(u) { return Y0 - u * Hh; }
      paper(ctx, W, H);
      ctx.beginPath(); var first = true; for (i = 1; i < 400; i++) { var u = i / 400, x = f(u); if (x < lo || x > hi) { first = true; continue; } ctx[first ? 'moveTo' : 'lineTo'](X(x), Y(u)); first = false; } ctx.strokeStyle = RED; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.strokeStyle = '#aab7c6'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X0 + Wd, Y0); ctx.moveTo(X0, Y0); ctx.lineTo(X0, Y0 - Hh); ctx.stroke();
      us.slice(-25).forEach(function (u) { var x = f(u); if (x < lo || x > hi) { return; } ctx.strokeStyle = 'rgba(166,134,63,0.55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X0, Y(u)); ctx.lineTo(X(x), Y(u)); ctx.lineTo(X(x), Y0); ctx.stroke(); ctx.beginPath(); ctx.arc(X0, Y(u), 2.5, 0, 2 * Math.PI); ctx.fillStyle = GOLD; ctx.fill(); });
      var bins = 30, c = new Array(bins).fill(0); us.forEach(function (u) { var x = f(u), k = Math.floor((x - lo) / (hi - lo) * bins); if (k >= 0 && k < bins) { c[k]++; } });
      var mx = Math.max(1, Math.max.apply(null, c)), bw = Wd / bins;
      c.forEach(function (v, k) { var h = v / mx * 62; ctx.fillStyle = 'rgba(43,94,167,0.6)'; ctx.fillRect(X0 + k * bw + 0.5, H - 8 - h, bw - 1, h); });
      label(ctx, 'U ~ Uniform(0,1)', X0 + 4, 14, GOLD, 'bold 11px sans-serif'); label(ctx, 'F', X0 + Wd - 12, Y(0.97), RED, 'bold 12px sans-serif');
      read.innerHTML = 'If \\(U\\) is uniform on \\((0,1)\\) then \\(X=F^{-1}(U)\\) has distribution function \\(F\\), because \\(\\mathbb P(F^{-1}(U)\\le x)=\\mathbb P(U\\le F(x))=F(x)\\). Here \\(' + I[3] + '\\); ' + us.length + ' draws, histogram below.';
    }
    sel.addEventListener('change', function () { key = sel.value; us = []; draw(); });
    button('inv-10', function () { for (var i = 0; i < 10; i++) { us.push(Math.random()); } draw(); });
    button('inv-1000', function () { for (var i = 0; i < 1000; i++) { us.push(Math.random()); } draw(); });
    for (var i = 0; i < 300; i++) { us.push(Math.random()); }
    draw();
  })();

  /* ================= The density of a sum ================= */
  (function () {
    var S = setup('conv-canvas', 300, 240);
    if (!S) { return; }
    var ctx = S.ctx, nIn = $('conv-n'), read = $('conv-read'), kind = 'unif';
    var BASE = { unif: [function (x) { return x >= 0 && x <= 1 ? 1 : 0; }, 0.5, 1 / 12], expo: [function (x) { return x >= 0 ? Math.exp(-x) : 0; }, 1, 1], bimod: [function (x) { return x >= 0 && x <= 1 ? (x < 0.2 || x > 0.8 ? 2.5 : 0) : 0; }, 0.5, 0.2 * 2.5 * 2 * (0.5 * 0.5 + 0.5 * 0.2 * 0.5 + 0.2 * 0.2 / 3) - 0.25 + 0.25 * 0] };
    function draw() {
      var n = +nIn.value, b = BASE[kind], h = 0.01, L = Math.ceil((kind === 'expo' ? 12 : 1.05) / h), f = [], k, j;
      $('conv-nv').textContent = n;
      for (k = 0; k < L; k++) { f.push(b[0]((k + 0.5) * h)); }
      var mu1 = 0, m2 = 0, z = 0; f.forEach(function (v, i) { var x = (i + 0.5) * h; z += v * h; mu1 += x * v * h; m2 += x * x * v * h; }); mu1 /= z; var var1 = m2 / z - mu1 * mu1;
      var g = f.slice();
      for (var r = 1; r < n; r++) { var out = new Array(g.length + f.length - 1).fill(0); for (k = 0; k < g.length; k++) { if (!g[k]) { continue; } for (j = 0; j < f.length; j++) { out[k + j] += g[k] * f[j] * h; } } g = out; }
      var mu = n * mu1, sd = Math.sqrt(n * var1), W = 300, H = 240, X0 = 14, Wd = 272, Y0 = 200, Hh = 168;
      function X(zv) { return X0 + (zv + 4) / 8 * Wd; }
      paper(ctx, W, H);
      var top = 0.55; g.forEach(function (v) { top = Math.max(top, v * sd); }); top = Math.min(top, 3) * 1.08;
      ctx.beginPath(); var first = true;
      g.forEach(function (v, i) { var x = (i + (n % 2 ? 0.5 : 0) + 0.5 * (n - 1)) * h, zv = (x - mu) / sd; if (zv < -4 || zv > 4) { return; } ctx[first ? 'moveTo' : 'lineTo'](X(zv), Y0 - Math.min(v * sd, top) / top * Hh); first = false; });
      ctx.strokeStyle = NAVY; ctx.lineWidth = 2.6; ctx.stroke();
      ctx.beginPath(); for (k = 0; k <= 200; k++) { var zz = -4 + 8 * k / 200; ctx[k ? 'lineTo' : 'moveTo'](X(zz), Y0 - Math.exp(-zz * zz / 2) / Math.sqrt(2 * Math.PI) / top * Hh); } ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = '#aab7c6'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X0 + Wd, Y0); ctx.stroke();
      ctx.fillStyle = MUTED; ctx.font = '10px sans-serif'; [-3, 0, 3].forEach(function (v) { ctx.fillText(String(v), X(v) - 3, Y0 + 13); });
      read.innerHTML = 'The density of \\(S_n=X_1+\\dots+X_n\\) is the \\(n\\)-fold convolution \\(f^{*n}\\), with \\((f*g)(x)=\\int f(x-y)g(y)\\,dy\\). Standardized, \\((S_n-n\\mu)/(\\sigma\\sqrt n)\\) (navy) approaches \\(\\frac{1}{\\sqrt{2\\pi}}e^{-z^2/2}\\) (gold) with \\(n=' + n + '\\).';
    }
    nIn.addEventListener('input', draw);
    document.querySelectorAll('input[name="conv-kind"]').forEach(function (el) { el.addEventListener('change', function () { kind = el.value; draw(); }); });
    draw();
  })();

  /* ================= The bivariate normal ================= */
  (function () {
    var S = setup('biv-canvas', 300, 300);
    if (!S) { return; }
    var ctx = S.ctx, rIn = $('biv-r'), read = $('biv-read'), x0 = 1, pts = [];
    for (var i = 0; i < 400; i++) { pts.push([gauss(), gauss()]); }
    function draw() {
      var r = +rIn.value, W = 300, C = [160, 140], s = 38;
      $('biv-rv').textContent = r.toFixed(2);
      paper(ctx, W, W);
      function P(x, y) { return [C[0] + x * s, C[1] - y * s]; }
      ctx.strokeStyle = '#e8edf3'; for (var g = -3; g <= 3; g++) { var a = P(g, -3.4), b = P(g, 3.4), c = P(-3.4, g), d = P(3.4, g); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.moveTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.stroke(); }
      [2.5, 2, 1.5, 1, 0.5].forEach(function (lev, k) {
        ctx.beginPath(); for (var j = 0; j <= 100; j++) { var th = 2 * Math.PI * j / 100, u = lev * Math.cos(th), v = lev * Math.sin(th), x = u, y = r * u + Math.sqrt(1 - r * r) * v, q = P(x, y); ctx[j ? 'lineTo' : 'moveTo'](q[0], q[1]); }
        ctx.fillStyle = 'rgba(23,56,92,' + (0.05 + 0.04 * k) + ')'; ctx.fill(); ctx.strokeStyle = 'rgba(23,56,92,0.35)'; ctx.lineWidth = 1; ctx.stroke();
      });
      pts.forEach(function (q) { var x = q[0], y = r * q[0] + Math.sqrt(1 - r * r) * q[1], p = P(x, y); ctx.beginPath(); ctx.arc(p[0], p[1], 1.7, 0, 2 * Math.PI); ctx.fillStyle = 'rgba(43,94,167,0.55)'; ctx.fill(); });
      // regression line and conditional density at x0
      var a1 = P(-3.4, -3.4 * r), a2 = P(3.4, 3.4 * r); ctx.strokeStyle = GOLD; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(a1[0], a1[1]); ctx.lineTo(a2[0], a2[1]); ctx.stroke();
      var cs = Math.sqrt(1 - r * r), base = P(x0, 0);
      ctx.strokeStyle = RED; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(base[0], 12); ctx.lineTo(base[0], 270); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); for (var j2 = 0; j2 <= 120; j2++) { var yy = -3.4 + 6.8 * j2 / 120, dd = Math.exp(-0.5 * Math.pow((yy - r * x0) / cs, 2)) / (cs * Math.sqrt(2 * Math.PI)), q2 = P(x0, yy); ctx[j2 ? 'lineTo' : 'moveTo'](q2[0] + dd * 40, q2[1]); }
      ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.stroke();
      // marginal
      ctx.beginPath(); for (var j3 = 0; j3 <= 120; j3++) { var xx = -3.4 + 6.8 * j3 / 120, q3 = P(xx, -3.4); ctx[j3 ? 'lineTo' : 'moveTo'](q3[0], 292 - Math.exp(-xx * xx / 2) / Math.sqrt(2 * Math.PI) * 40); } ctx.strokeStyle = NAVY; ctx.lineWidth = 1.6; ctx.stroke();
      label(ctx, 'E[Y | X = x] = ρx', 16, 16, GOLD, 'bold 11px sans-serif');
      read.innerHTML = '\\(f(x,y)=\\frac{1}{2\\pi\\sqrt{1-\\rho^2}}\\exp\\Bigl(-\\frac{x^2-2\\rho xy+y^2}{2(1-\\rho^2)}\\Bigr)\\). Both marginals are standard normal (navy, bottom) whatever \\(\\rho\\); given \\(X=' + x0.toFixed(2) + '\\), \\(Y\\sim N(\\rho x,1-\\rho^2)\\) (red). With \\(\\rho=0\\) the variables are independent: for the normal, uncorrelated means independent. Click to move \\(x\\).';
    }
    S.cv.addEventListener('click', function (e) { var p = S.pos(e); x0 = Math.max(-3, Math.min(3, (p[0] - 160) / 38)); draw(); });
    rIn.addEventListener('input', draw);
    draw();
  })();
})();

/* ---------- electrical schematic: circuit diagrams on A3-style sheets, IEC 60617 symbols, IEC 81346 tags ----------
   One neutral list of drawing operations is built from the board, then drawn as SVG on screen and as vector lines in the PDF.
   Sheet space is 1120 x 790 units (A3 proportions). Each protective device is a vertical branch from the L, N and PE rails:
   protective device -> terminals -> cable -> load, with a tag on every device. */
const SCH = {W: 1120, H: 790, X0: 205, PITCH: 124, SLOTS: 7, YB: 240, YT: 340, YW: 395, YL: 470};
const schNum = n => String(n);
function schLoadClass(t){
  return ({lighting: 'lamp', sockets: 'sock', outdoor: 'sock', heater: 'res', cooker: 'res', waterheater: 'res', trace: 'res',
    motor: 'mot', hvac: 'mot', ac: 'mot', fan: 'mot', pump: 'mot', winch: 'mot', fridge: 'mot', laundry: 'mot', pool: 'mot'})[t] || 'box';
}
function schPen(ops){
  const P = {
    l: (x1, y1, x2, y2, o = {}) => ops.push({k: 'l', x1, y1, x2, y2, w: o.w || 1.1, d: o.d || '', c: o.c || '#111'}),
    r: (x, y, w, h, o = {}) => ops.push({k: 'r', x, y, w, h, lw: o.w || 1.1, d: o.d || '', c: o.c || '#111', f: o.f || ''}),
    c: (x, y, r, o = {}) => ops.push({k: 'c', x, y, r, lw: o.w || 1.1, c: o.c || '#111', f: o.f === undefined ? '#fff' : o.f}),
    e: (x, y, rx, ry, o = {}) => ops.push({k: 'e', x, y, rx, ry, lw: o.w || 1.0, c: o.c || '#111'}),
    t: (x, y, s, o = {}) => ops.push({k: 't', x, y, s: String(s == null ? '' : s), sz: o.sz || 8, b: !!o.b, a: o.a || 's', c: o.c || '#111'}),
    i: (src, x, y, w, h) => ops.push({k: 'i', src, x, y, w, h})
  };
  P.dot = (x, y) => P.c(x, y, 2.2, {f: '#111'});
  /* circuit breaker / isolator, vertical, top lead at (x,y), 36 units tall */
  P.brk = (x, y, kind) => {
    P.l(x, y, x, y + 10); P.l(x, y + 26, x, y + 36);
    P.c(x, y + 10, 1.7, {w: 1});
    P.l(x, y + 26, x + 6.5, y + 12.5, {w: 1.6});
    const bx = x + 6.5, by = y + 12.5;
    if (kind === 'iso'){ P.l(bx - 2.7, by - 1.3, bx + 2.7, by + 1.3, {w: 1.6}); return; }
    P.l(bx - 3, by - 3, bx + 3, by + 3, {w: 1.1}); P.l(bx + 3, by - 3, bx - 3, by + 3, {w: 1.1});
    if (kind !== 'cb'){
      const mx = x + 3.2, my = y + 19.3, dx = .435, dy = -.9, nx = .9, ny = .435, a = 3, b = 2.2;
      const q = (s, u) => [mx + dx * a * s + nx * b * u, my + dy * a * s + ny * b * u];
      const pts = [q(1, 1), q(1, -1), q(-1, -1), q(-1, 1)];
      for (let i = 0; i < 4; i++) P.l(pts[i][0], pts[i][1], pts[(i + 1) % 4][0], pts[(i + 1) % 4][1], {w: .9});
      P.l(x - 3, y + 32, x + 3, y + 32, {w: 1.8});
    }
  };
  P.earth = (x, y) => { P.l(x, y, x, y + 5); P.l(x - 6, y + 5, x + 6, y + 5, {w: 1.3}); P.l(x - 4, y + 8, x + 4, y + 8, {w: 1.3}); P.l(x - 2, y + 11, x + 2, y + 11, {w: 1.3}); };
  /* load symbols centred on (x,y) */
  P.sym = (cls, x, y, ph3, m) => {
    if (cls === 'lamp'){ P.c(x, y, 9); P.l(x - 6.4, y - 6.4, x + 6.4, y + 6.4); P.l(x + 6.4, y - 6.4, x - 6.4, y + 6.4); }
    else if (cls === 'res'){ P.r(x - 11, y - 5, 22, 10); }
    else if (cls === 'mot'){ P.c(x, y, 12); P.t(x, y + 1, 'M', {sz: 11, b: 1, a: 'm'}); P.t(x, y + 9, ph3 ? '3~' : '1~', {sz: 6.5, a: 'm'}); }
    else if (cls === 'sock'){
      const pts = []; for (let a = 180; a <= 360; a += 30) pts.push([x + 8 * Math.cos(a * Math.PI / 180), y + 4 + 8 * Math.sin(a * Math.PI / 180)]);
      for (let i = 0; i < pts.length - 1; i++) P.l(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      P.l(x - 8, y + 4, x + 8, y + 4); P.l(x, y + 4, x, y + 12);
    }
    else if (cls === 'mod'){ P.r(x - 17, y - 9, 34, 18); P.t(x, y + 3, clip(m || '', 10), {sz: 6.5, b: 1, a: 'm'}); }
    else { P.r(x - 13, y - 8, 26, 16); P.t(x, y + 3, 'LOAD', {sz: 6.5, a: 'm'}); }
  };
  return P;
}
function schemBuild(){
  const rows = diagRows(), three = S.phases === 3, dc = isDC(S), dp = dpOf(S);
  const rails = three ? ['L1', 'L2', 'L3', 'N', 'PE'] : ['L1', 'N', 'PE'];
  const RY = {}; rails.forEach((p, i) => { RY[p] = 150 + i * 14; });
  const railLab = p => p === 'PE' ? 'PE' : busLab(p);
  /* place entries on sheets */
  const sheets = [[]]; let used = 0;
  const modIdx = {}; S.modules.forEach((m, i) => { modIdx[m.id] = i + 1; });
  const entries = rows.map(o => {
    if (o.t === 'f') return {o, w: 1};
    const r = R.c[o.c.id]; return {o, w: (o.t === 'c' && r.thr) ? 2 : 1};
  });
  entries.forEach(e => { if (used + e.w > SCH.SLOTS){ sheets.push([]); used = 0; } sheets[sheets.length - 1].push(e); used += e.w; });
  const cnt = {F: 0, W: 0, X: 0, E: 0, XD: 0, M: 0, R: 0, U: 0};
  const sys = SYSTEMS.find(x => x.id === S.sysId);
  const out = [];
  sheets.forEach((list, si) => {
    const ops = [], P = schPen(ops), N = sheets.length;
    const first = si === 0;
    /* frame, zone grid */
    P.r(10, 10, 1110, 780, {w: 1.6}); P.r(28, 28, 1074, 612, {w: 1});
    for (let i = 0; i < 8; i++){
      const x0 = 28 + i * 1074 / 8, xm = x0 + 1074 / 16;
      if (i) { P.l(x0, 10, x0, 28, {w: .8}); P.l(x0, 640, x0, 658, {w: .8}); }
      P.t(xm, 23, i + 1, {sz: 8, a: 'm'}); P.t(xm, 653, i + 1, {sz: 8, a: 'm'});
    }
    for (let j = 0; j < 6; j++){
      const y0 = 28 + j * 612 / 6, ym = y0 + 612 / 12 + 3;
      if (j){ P.l(10, y0, 28, y0, {w: .8}); P.l(1102, y0, 1120, y0, {w: .8}); }
      P.t(19, ym, 'ABCDEF'[j], {sz: 8, a: 'm'}); P.t(1111, ym, 'ABCDEF'[j], {sz: 8, a: 'm'});
    }
    P.l(10, 658, 1120, 658, {w: 1.4});
    /* rails */
    const rx0 = first ? 50 : 84, rx1 = SCH.X0 + SCH.PITCH * SCH.SLOTS + 6;
    rails.forEach((p, i) => {
      const y = RY[p], x0 = first ? 50 + i * 14 : rx0;
      if (p === 'PE') P.l(x0, y, rx1, y, {w: 1.1, d: 'dd'}); else P.l(x0, y, rx1, y, {w: p === 'N' ? 1.1 : 1.4});
      P.t(rx1 + 5, y + 3, railLab(p), {sz: 8, b: 1});
      if (!first) P.t(34, y + 3, railLab(p), {sz: 8, b: 1});
    });
    if (si < N - 1) P.t(rx1, RY.PE + 18, 'to sheet ' + (si + 2), {sz: 7, a: 'e', c: '#555'});
    if (!first) P.t(34, RY.PE + 18, 'from sheet ' + si, {sz: 7, c: '#555'});
    /* supply and incomer on sheet 1 */
    if (first){
      const xs = rails.map((p, i) => 50 + i * 14), live = rails.filter(p => p !== 'PE');
      P.t(34, 46, 'Supply ' + (sys ? sys.label : ''), {sz: 8.5, b: 1});
      live.forEach((p, i) => { P.l(xs[i], 62, xs[i], 90); P.brk(xs[i], 90, 'iso'); P.l(xs[i], 126, xs[i], RY[p]); });
      P.l(xs[xs.length - 1], 62, xs[xs.length - 1], RY.PE, {d: 'dd'});
      P.e((xs[0] + xs[xs.length - 1]) / 2, 74, (xs[xs.length - 1] - xs[0]) / 2 + 9, 5.5);
      P.t(xs[xs.length - 1] + 18, 72, '-W0', {sz: 8, b: 1});
      P.t(xs[xs.length - 1] + 18, 82, `${three ? 5 : 3}G${R.inc.cab.size} ${S.incCable === 'pvc' ? 'PVC' : 'XLPE'} · ${S.incLen} m`, {sz: 7});
      P.t(xs[xs.length - 1] + 22, 104, '-Q0', {sz: 8, b: 1});
      P.t(xs[xs.length - 1] + 22, 114, `${R.inc.In || '-'} A ${isLV(S) ? (dp ? '2P' : '1P') + (dc ? ' DC' : '') : (three ? '3P+N' : '1P+N')}`, {sz: 7});
      P.t(xs[xs.length - 1] + 22, 124, 'main isolator', {sz: 6.5, c: '#555'});
      const info = [[`Incomer ${R.inc.In || '-'} A, max phase ${fmt(R.inc.Imax, 1)} A`], [`Connected ${fmt(R.power.conn / 1000, 2)} kW`], [`Demand ${fmt(R.power.dem / 1000, 2)} kW`], [`Fault level Ik ${S.ik} kA`], [STD[S.std].n]];
      info.forEach((l, i) => P.t(34, 250 + i * 11, l[0], {sz: 7, c: '#333'}));
      if (S.spd){
        P.dot(150, RY.L1); P.l(150, RY.L1, 150, 396); P.r(144, 396, 12, 22); P.l(142, 418, 158, 398, {w: 1}); P.l(150, 418, 150, 424); P.earth(150, 424);
        P.t(160, 408, '-F0', {sz: 8, b: 1}); P.t(160, 418, 'SPD type 2', {sz: 7});
      }
    }
    /* circuit columns */
    let slot = 0;
    list.forEach(({o, w}) => {
      const cx = SCH.X0 + SCH.PITCH * (slot + w / 2); slot += w;
      const isF = o.t === 'f', isZ = o.t === 'z';
      const c = isF ? null : o.c, m = isF ? o.m : null;
      const r = isF ? R.m[m.id] : R.c[c.id];
      const thr = !isF && !isZ && r.thr, ph = r.ph || 'L1';
      const lives = thr ? [['L1', cx - 28], ['L2', cx - 14], ['L3', cx]] : [[ph, cx - 14]];
      const nx = thr ? cx + 14 : cx, px = thr ? cx + 28 : cx + 14, lx = lives[0][1];
      const rcd = !isF && !isZ && c.prot === 'RCBO';
      const swN = !isZ && (rcd || dp);
      const ref = isF ? m.id : c.ref, name = isF ? (m.name || m.model) : c.name;
      const len = isF ? m.len : c.len, size = r.cab.size;
      const cabTy = isF ? 'pvc' : c.cable;
      /* header box */
      const hw = SCH.PITCH * w - 10, hx = cx - hw / 2;
      P.r(hx, 56, hw, 62, {w: .9, d: 'dd'});
      P.t(hx + 5, 69, ref, {sz: 9, b: 1});
      const nm = String(name || ''); const l1 = nm.length > 24 ? nm.slice(0, 24) : nm, l2 = nm.length > 24 ? clip(nm.slice(24), 24) : '';
      P.t(hx + 5, 82, l1, {sz: 7.5}); if (l2) P.t(hx + 5, 92, l2, {sz: 7.5});
      P.t(hx + 5, 110, isF ? `${busLab(ph)} · module feed · ${fmt(r.Ib, 1)} A` : `${thr ? 'L1L2L3' : busLab(ph)} · ${c.P} W · ${fmt(r.Ib, 1)} A`, {sz: 6.8, c: '#555'});
      /* conductors from rails */
      const yB = SCH.YB, yT = SCH.YT;
      lives.forEach(([p, x]) => { P.dot(x, RY[p]); P.l(x, RY[p], x, isZ ? yB + 4 : yB); });
      P.dot(nx, RY.N); P.l(nx, RY.N, nx, swN ? yB : yT - 3.4);
      P.dot(px, RY.PE); P.l(px, RY.PE, px, yT - 3.4, {d: 'dd'});
      /* protective device */
      if (!isZ){
        cnt.F++;
        lives.forEach(([p, x]) => P.brk(x, yB, 'mcb'));
        if (swN) P.brk(nx, yB, 'mcb');
        const bx = lx - 9;
        P.t(bx, yB + 15, '-F' + cnt.F, {sz: 8, b: 1, a: 'e'});
        const rate = isF ? `${r.In} A` : `${r.curve === 'Std' ? '' : r.curve}${r.In} A`;
        P.t(bx, yB + 25, rate, {sz: 7, a: 'e'});
        P.t(bx, yB + 35, isF ? 'MCB' : (rcd ? 'RCBO ' + String(r.rcdMA || '30 mA').replace(' mA', 'mA') : c.prot), {sz: 6.8, a: 'e', c: '#444'});
        if (swN) P.l(lx + 3.2, yB + 19.3, nx + 3.2, yB + 19.3, {w: .9, d: 'd'});
        if (rcd){ P.e((lx + nx) / 2, yB + 52, (nx - lx) / 2 + 7, 4.5); P.t(px + 10, yB + 55, 'RCD', {sz: 6.5, c: '#444'}); }
      } else {
        /* Lutron / module output channel */
        const mi = modIdx[o.m.id];
        P.r(lx - 10, yB + 4, 20, 30, {w: 1}); P.l(lx, yB, lx, yB + 4);
        P.l(lx, yB + 34, lx, yT - 3.4);
        P.t(lx, yB + 22, 'Z' + c.zone, {sz: 7.5, b: 1, a: 'm'});
        P.t(lx + 8, yB + 12, 'F', {sz: 5.5, a: 'e', c: '#555'}); P.t(lx + 8, yB + 31, String(c.zone), {sz: 5.5, a: 'e', c: '#555'});
        P.t(lx - 14, yB + 16, '-A' + mi, {sz: 8, b: 1, a: 'e'});
        P.t(lx - 14, yB + 26, clip(o.m.model, 14), {sz: 6.5, a: 'e', c: '#444'});
        P.t(lx - 14, yB + 35, 'channel', {sz: 6.5, a: 'e', c: '#555'});
      }
      /* terminals */
      const tx = isZ ? [[lx, 'L'], [nx, 'N'], [px, 'PE']] : lives.map(([p, x]) => [x, p]).concat([[nx, 'N'], [px, 'PE']]);
      P.t(lx - 12, yT + 3, '-X1', {sz: 7, a: 'e'});
      tx.forEach(([x]) => {
        cnt.X++;
        P.c(x, yT, 3.4); P.t(x, yT + 13, cnt.X, {sz: 6.3, a: 'm'});
      });
      /* conductors below terminals to the load */
      const yW = SCH.YW, yL = SCH.YL;
      lives.forEach(([p, x]) => P.l(x, yT + 3.4, x, yL));
      P.l(nx, yT + 3.4, nx, yL); P.l(px, yT + 3.4, px, yL, {d: 'dd'});
      /* cable */
      cnt.W++;
      const rr = (px + lx) / 2;
      P.e(rr, yW, (px - lx) / 2 + 9, 5.5);
      P.t(px + 14, yW - 2, '-W' + cnt.W, {sz: 8, b: 1});
      P.t(px + 14, yW + 8, `${thr ? 5 : 3}G${size} ${cabTy === 'xlpe' ? 'XLPE' : 'PVC'}`, {sz: 6.8});
      P.t(px + 14, yW + 17, `${len} m`, {sz: 6.8, c: '#444'});
      /* load */
      let cls, tag;
      if (isF){ cls = 'mod'; tag = '-A' + modIdx[m.id]; }
      else { cls = schLoadClass(c.type); const k = ({lamp: 'E', sock: 'XD', mot: 'M', res: 'R', box: 'U'})[cls]; cnt[k]++; tag = '-' + k + cnt[k]; }
      const area = isF ? (m.area || '') : (c.area || '');
      const bw = SCH.PITCH * w - 8;
      P.r(cx - bw / 2, 440, bw, 168, {w: .8, d: 'dd'});
      if (area) P.t(cx - bw / 2 + 4, 451, '+' + clip(area, 18), {sz: 6.8, c: '#555'});
      const bl = lx - 8, br = px + 8;
      P.r(bl, yL, br - bl, 66, {w: 1.2});
      const labs = thr ? ['L1', 'L2', 'L3', 'N', 'PE'] : ['L', 'N', 'PE'];
      const lxs = thr ? [lx, lx + 14, lx + 28, nx, px] : [lx, nx, px];
      labs.forEach((s, i) => P.t(lxs[i], yL + 11, s, {sz: 6, a: 'm'}));
      P.sym(cls, cx, yL + 40, thr, isF ? m.model : '');
      P.l(cx, yL + 66, cx, yL + 72); P.earth(cx, yL + 72);
      P.t(cx, 566, tag, {sz: 8.5, b: 1, a: 'm'});
      P.t(cx, 577, clip(isF ? 'module feed' : T(TYPES[c.type].l), 20), {sz: 6.8, a: 'm', c: '#333'});
      P.t(cx, 588, isF ? `${fmt(r.Ib, 1)} A` : `${c.P} W · ${fmt(r.Ib, 1)} A`, {sz: 6.8, a: 'm', c: '#555'});
    });
    /* notes */
    const cores = dc ? 'RD positive, BK negative, GNYE earth' : (three ? 'BN L1, BK L2, GY L3, BU neutral, GNYE earth' : 'BN line, BU neutral, GNYE earth');
    P.t(34, 622, `Symbols to IEC 60617 · device tags to IEC 81346 (-F protective device, -X terminal, -W cable, -E lamp, -XD socket, -M motor, -R heater, -A module) · ${STD[S.std].n} · ${sys ? sys.label : ''}`, {sz: 6.5, c: '#444'});
    P.t(34, 633, `Cable cores: ${cores} · terminal numbers run on from sheet to sheet`, {sz: 6.5, c: '#444'});
    /* title block */
    P.l(215, 658, 215, 790, {w: .9}); P.l(520, 658, 520, 790, {w: .9}); P.l(860, 658, 860, 790, {w: .9});
    const co = S.company || 'DBoard Designer';
    if (S.logo && S.logoW){ const lh = Math.min(44, 44), lw = Math.min(150, lh * S.logoW / S.logoH); P.i(S.logo, 20, 668, lw, lw * S.logoH / S.logoW > 48 ? 48 : lw * S.logoH / S.logoW); }
    P.t(20, 734, co, {sz: 10, b: 1});
    String(S.companyInfo || '').split('\n').slice(0, 3).forEach((l, i) => P.t(20, 747 + i * 10, clip(l, 40), {sz: 6.8, c: '#444'}));
    P.t(226, 672, 'Project', {sz: 6.5, c: '#666'});
    P.t(226, 689, clip(S.jobName || S.name, 38), {sz: 11, b: 1});
    [S.customer, S.location].filter(Boolean).forEach((l, i) => P.t(226, 705 + i * 11, clip(l, 50), {sz: 7.5, c: '#333'}));
    P.t(226, 748, 'Board', {sz: 6.5, c: '#666'}); P.t(226, 761, clip(S.name, 44), {sz: 8.5, b: 1});
    const refs = list.map(e => e.o.t === 'f' ? e.o.m.id : e.o.c.ref);
    P.t(531, 672, 'Drawing', {sz: 6.5, c: '#666'});
    P.t(531, 692, 'Circuit diagram · ' + (refs.length > 1 ? refs[0] + ' to ' + refs[refs.length - 1] : (refs[0] || 'board')), {sz: 11, b: 1});
    P.t(531, 708, 'Supply, protective devices, terminals, cables and loads', {sz: 7.5, c: '#444'});
    P.t(531, 770, 'Symbols to IEC 60617 · device tags to IEC 81346 · read with the circuit schedule', {sz: 6.8, c: '#555'});
    P.t(870, 672, 'Number', {sz: 6.5, c: '#666'}); P.t(870, 688, (S.jobRef ? S.jobRef + '-' : '') + 'SCH-' + (si + 1), {sz: 10, b: 1});
    P.t(870, 706, 'Revision', {sz: 6.5, c: '#666'}); P.t(870, 720, new Date().toLocaleDateString(), {sz: 8.5, b: 1});
    P.t(870, 738, 'Status', {sz: 6.5, c: '#666'}); P.t(870, 752, clip(S.status ? T(S.status) : 'Draft', 16), {sz: 8.5, b: 1});
    P.t(1010, 672, 'Sheet', {sz: 6.5, c: '#666'}); P.t(1010, 700, `${si + 1} / ${N}`, {sz: 18, b: 1});
    P.t(1010, 738, 'Scale', {sz: 6.5, c: '#666'}); P.t(1010, 752, 'None · A3', {sz: 8.5, b: 1});
    P.l(1000, 658, 1000, 790, {w: .6});
    out.push({ops});
  });
  return out;
}
const schEsc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const schDash = d => d === 'd' ? ' stroke-dasharray="4 3"' : d === 'dd' ? ' stroke-dasharray="9 3 2 3"' : '';
function schemSvg(ops){
  let s = `<svg viewBox="0 0 ${SCH.W} ${SCH.H}" xmlns="http://www.w3.org/2000/svg" style="width:100%;min-width:900px;height:auto;display:block;background:#fff" font-family="Helvetica, Arial, sans-serif" role="img" aria-label="Electrical schematic"><rect width="${SCH.W}" height="${SCH.H}" fill="#fff"/>`;
  ops.forEach(o => {
    if (o.k === 'l') s += `<line x1="${o.x1}" y1="${o.y1}" x2="${o.x2}" y2="${o.y2}" stroke="${o.c}" stroke-width="${o.w}"${schDash(o.d)}/>`;
    else if (o.k === 'r') s += `<rect x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}" fill="${o.f || 'none'}" stroke="${o.c}" stroke-width="${o.lw}"${schDash(o.d)}/>`;
    else if (o.k === 'c') s += `<circle cx="${o.x}" cy="${o.y}" r="${o.r}" fill="${o.f || 'none'}" stroke="${o.c}" stroke-width="${o.lw}"/>`;
    else if (o.k === 'e') s += `<ellipse cx="${o.x}" cy="${o.y}" rx="${o.rx}" ry="${o.ry}" fill="none" stroke="${o.c}" stroke-width="${o.lw}"/>`;
    else if (o.k === 't') s += `<text x="${o.x}" y="${o.y}" font-size="${o.sz}"${o.b ? ' font-weight="700"' : ''} text-anchor="${o.a === 'm' ? 'middle' : o.a === 'e' ? 'end' : 'start'}" fill="${o.c}">${schEsc(o.s)}</text>`;
    else if (o.k === 'i') s += `<image href="${o.src}" x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}" preserveAspectRatio="xMinYMid meet"/>`;
  });
  return s + '</svg>';
}
function schemPdf(doc, ops){
  const k = 0.2625, ox = (297 - SCH.W * k) / 2, oy = (210 - SCH.H * k) / 2;
  const X = v => ox + v * k, Y = v => oy + v * k;
  const rgb = h => { h = String(h || '#111').replace('#', ''); if (h.length === 3) h = h.split('').map(a => a + a).join(''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; };
  const dash = d => doc.setLineDashPattern(d === 'd' ? [4 * k, 3 * k] : d === 'dd' ? [9 * k, 3 * k, 2 * k, 3 * k] : [], 0);
  const safe = t => String(t).replace(/[−–—]/g, '-').replace(/[Δ∆]/g, 'D').replace(/[^\x20-\x7e\u00a0-\u00ff]/g, '');
  ops.forEach(o => {
    if (o.k === 'l'){ doc.setDrawColor(...rgb(o.c)); doc.setLineWidth(o.w * k); dash(o.d); doc.line(X(o.x1), Y(o.y1), X(o.x2), Y(o.y2)); dash(''); }
    else if (o.k === 'r'){ doc.setDrawColor(...rgb(o.c)); doc.setLineWidth(o.lw * k); dash(o.d); if (o.f){ doc.setFillColor(...rgb(o.f)); doc.rect(X(o.x), Y(o.y), o.w * k, o.h * k, 'FD'); } else doc.rect(X(o.x), Y(o.y), o.w * k, o.h * k); dash(''); }
    else if (o.k === 'c'){ doc.setDrawColor(...rgb(o.c)); doc.setLineWidth(o.lw * k); if (o.f){ doc.setFillColor(...rgb(o.f)); doc.circle(X(o.x), Y(o.y), o.r * k, 'FD'); } else doc.circle(X(o.x), Y(o.y), o.r * k); }
    else if (o.k === 'e'){ doc.setDrawColor(...rgb(o.c)); doc.setLineWidth(o.lw * k); doc.ellipse(X(o.x), Y(o.y), o.rx * k, o.ry * k); }
    else if (o.k === 't'){ doc.setFont('helvetica', o.b ? 'bold' : 'normal'); doc.setFontSize(o.sz * k * 2.8346); doc.setTextColor(...rgb(o.c)); doc.text(safe(o.s), X(o.x), Y(o.y), {align: o.a === 'm' ? 'center' : o.a === 'e' ? 'right' : 'left'}); }
    else if (o.k === 'i'){ try { doc.addImage(o.src, 'PNG', X(o.x), Y(o.y), o.w * k, o.h * k); } catch (e) {} }
  });
  doc.setTextColor(0); doc.setDrawColor(0); doc.setLineWidth(.2);
}
function renderSchematic(){
  let sh = [];
  try { sh = schemBuild(); } catch (e) { console.warn('schematic', e); return '<div class="card"><h2>Schematic</h2><p class="muted">The schematic could not be drawn for this board.</p></div>'; }
  if (!sh.length || !S.circuits.length) return `<div class="card"><h2>${T('Electrical schematic')}</h2><p class="muted">${T('Add circuits to the board to see the schematic.')}</p></div>`;
  return `<div class="card"><h2>${T('Electrical schematic')}</h2><p class="note" style="margin:6px 0 10px">${T('Circuit diagrams on A3-style sheets. Each protective device drops from the L, N and PE rails through its terminals and cable to the load, with IEC 60617 symbols and IEC 81346 device tags. Seven circuits fit on a sheet and the rails continue from sheet to sheet.')}</p></div>` +
    sh.map((s, i) => `<div class="card"><div class="scroll">${schemSvg(s.ops)}</div></div>`).join('');
}

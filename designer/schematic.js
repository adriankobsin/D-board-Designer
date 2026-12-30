/* ---------- electrical schematic: circuit diagrams on A3-style sheets, IEC 60617 symbols, IEC 81346 tags ----------
   One neutral list of drawing operations is built from the board, then drawn as SVG on screen and as vector lines in the PDF.
   Sheet space is 1120 x 790 units (A3 proportions). Each protective device is a vertical branch from the L, N and PE rails:
   protective device -> terminals -> cable -> load, with a tag on every device. */
const SCH = {W: 1130, H: 790, X0: 205, PITCH: 124, SLOTS: 7, YB: 232, YT: 326, YW: 374, YL: 428};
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
function schFrame(P){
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
  let dch = []; try { dch = schDaliChunks(); } catch (e) { dch = []; }
  const NT = sheets.length + dch.length + 1;
  const feedSheet = {}; sheets.forEach((l, i) => l.forEach(e => { if (e.o.t === 'f') feedSheet[e.o.m.id] = i + 1; }));
  sheets.forEach((list, si) => {
    const ops = [], P = schPen(ops), N = NT; const links = {};
    const first = si === 0;
    schFrame(P);
    /* rails */
    const rx0 = first ? 50 : 84, rx1 = SCH.X0 + SCH.PITCH * SCH.SLOTS + 6;
    rails.forEach((p, i) => {
      const y = RY[p], x0 = first ? 50 + i * 14 : rx0;
      if (p === 'PE') P.l(x0, y, rx1, y, {w: 1.1, d: 'dd'}); else P.l(x0, y, rx1, y, {w: p === 'N' ? 1.1 : 1.4});
      P.t(rx1 + 5, y + 3, railLab(p), {sz: 8, b: 1});
      if (!first) P.t(34, y + 3, railLab(p), {sz: 8, b: 1});
    });
    if (si < sheets.length - 1) P.t(rx1, RY.PE + 18, 'to sheet ' + (si + 2), {sz: 7, a: 'e', c: '#555'});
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
    let slot = 0; const cells = [];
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
      P.r(hx, 56, hw, 62, {w: .9, d: 'dd', f: '#f3f6fa'});
      P.t(hx + 5, 69, ref, {sz: 9, b: 1});
      const nm = String(name || ''); const l1 = nm.length > 24 ? nm.slice(0, 24) : nm, l2 = nm.length > 24 ? clip(nm.slice(24), 24) : '';
      P.t(hx + 5, 82, l1, {sz: 7.5}); if (l2) P.t(hx + 5, 92, l2, {sz: 7.5});
      P.t(hx + 5, 110, isF ? `${busLab(ph)} · module feed · ${fmt(r.Ib, 1)} A` : `${thr ? 'L1L2L3' : busLab(ph)} · ${c.P} W · ${fmt(r.Ib, 1)} A`, {sz: 6.8, c: '#555'});
      /* conductors from rails */
      const yB = SCH.YB, yT = SCH.YT;
      lives.forEach(([p, x]) => { if (isZ) return; P.dot(x, RY[p]); P.l(x, RY[p], x, yB); });
      P.dot(nx, RY.N); P.l(nx, RY.N, nx, swN ? yB : yT - 3.4);
      P.dot(px, RY.PE); P.l(px, RY.PE, px, yT - 3.4, {d: 'dd'});
      /* protective device */
      if (!isZ){
        cnt.F++;
        if (isF){ links[m.id] = links[m.id] || {fx: null, zx: []}; links[m.id].fx = lx; P.dot(lx, 278); }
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
        /* Lutron / module output channel, fed from the module's output bus */
        const mi = modIdx[o.m.id], zy = 288;
        links[o.m.id] = links[o.m.id] || {fx: null, zx: []}; links[o.m.id].zx.push(lx);
        P.l(lx, 278, lx, zy); P.r(lx - 10, zy, 20, 30, {w: 1.1, f: '#fff'});
        P.l(lx, zy + 30, lx, yT - 3.4);
        P.t(lx, zy + 19, 'Z' + c.zone, {sz: 7.5, b: 1, a: 'm'});
        P.t(lx + 8, zy + 8, 'F', {sz: 5.5, a: 'e', c: '#555'}); P.t(lx + 8, zy + 27, String(c.zone), {sz: 5.5, a: 'e', c: '#555'});
        P.t(lx - 14, zy + 10, '-A' + mi, {sz: 8, b: 1, a: 'e'});
        P.t(lx - 14, zy + 20, clip(o.m.model, 14), {sz: 6.5, a: 'e', c: '#444'});
        P.t(lx - 14, zy + 29, 'channel', {sz: 6.5, a: 'e', c: '#555'});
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
      P.r(cx - bw / 2, 408, bw, 140, {w: .8, d: 'dd', f: '#fafbfc'});
      if (area) P.t(cx - bw / 2 + 4, 419, '+' + clip(area, 18), {sz: 7.2, c: '#555'});
      const bl = lx - 22, br = px + 22;
      P.r(bl, yL, br - bl, 58, {w: 1.3, f: '#fff'});
      const labs = thr ? ['L1', 'L2', 'L3', 'N', 'PE'] : ['L', 'N', 'PE'];
      const lxs = thr ? [lx, lx + 14, lx + 28, nx, px] : [lx, nx, px];
      labs.forEach((s2, i) => P.t(lxs[i] - 3, yL + 9, s2, {sz: 5.8, a: 'e', c: '#444'}));
      const ext = ({lamp: [9, 9], res: [5, 5], mot: [12, 12], sock: [4, 12], mod: [9, 9], box: [8, 8]})[cls];
      if (!thr){
        const yS = yL + 30;
        P.sym(cls, lx, yS, false, isF ? m.model : '');
        P.l(lx, yL, lx, yS - ext[0]);
        const yb = yS + ext[1], yn = yb + 8;
        P.l(lx, yb, lx, yn); P.l(lx, yn, nx, yn); P.l(nx, yL, nx, yn); P.dot(nx, yn);
      } else {
        const yS = yL + 36;
        P.sym(cls, cx, yS, true, '');
        [lx, lx + 14, lx + 28].forEach((x, i) => { const tx2 = cx - 8 + i * 8; P.l(x, yL, x, yL + 12); P.l(x, yL + 12, tx2, yS - ext[0]); });
        P.l(nx, yL, nx, yL + 30); P.dot(nx, yL + 30);
      }
      P.l(px, yL, px, yL + 58, {d: 'dd'}); P.earth(px, yL + 58);
      P.t(cx, 518, tag, {sz: 9, b: 1, a: 'm'});
      P.t(cx, 529, clip(isF ? 'Module feed' : T(TYPES[c.type].l), 20), {sz: 7.2, a: 'm', c: '#333'});
      P.t(cx, 540, isF ? `${fmt(r.Ib, 1)} A` : `${c.P} W · ${fmt(r.Ib, 1)} A`, {sz: 7.2, a: 'm', c: '#555'});
      Object.keys(links).forEach(id => {
      const lk = links[id], xs = lk.zx.concat(lk.fx != null ? [lk.fx] : []); if (!xs.length) return;
      const x0 = lk.fx != null ? Math.min(...xs) : SCH.X0 - 10, x1 = Math.max(...xs), mi = modIdx[id];
      P.l(x0, 278, x1, 278, {w: 1.3});
      lk.zx.forEach(x => P.dot(x, 278));
      P.t(x0 + 10, 270, `-A${mi} output bus` + (lk.fx != null ? ' (after its breaker)' : ' (from sheet ' + (feedSheet[id] || '?') + ')'), {sz: 6.5, c: '#444'});
    });
    /* schedule band data */
      const iz = r.cab && r.cab.Iz ? fmt(r.cab.Iz, 0) + ' A' : '-', vd = isF ? (r.cab && r.cab.vd != null ? fmt(r.cab.vd, 1) : '-') : fmt(r.vdTot, 1);
      const prot = isF ? `MCB ${r.In} A` : isZ ? `via ${o.m.id} ${R.m[o.m.id].In || '-'} A` : `${c.prot} ${r.curve === 'Std' ? '' : r.curve}${r.In} A${rcd ? ' ' + String(r.rcdMA || '30 mA').replace(' mA', 'mA') : ''}`;
      const st = statusOf(isF ? m.id : c.ref);
      let ctl = '-'; try { ctl = isZ ? o.m.id + ' zone ' + c.zone : (!isF && c.ctl) ? clip(ctlLabel(c), 17) : isF ? 'Direct' : 'Direct'; } catch (e) {}
      cells.push({cx, w, v: [thr ? 'L1 L2 L3' : busLab(ph), isF ? '-' : c.P + ' W', fmt(r.Ib, 1) + ' A', clip(prot, 17), `${thr ? 5 : 3}G${size} ${cabTy === 'xlpe' ? 'XLPE' : 'PVC'}`, len + ' m', iz, vd + ' %', ctl, stLabel[st]], st});
    });
    /* schedule band: one column per circuit, row labels at the left */
    { const rowsL = ['Phase', 'Load', 'Design current Ib', 'Protection', 'Cable', 'Length', 'Cable rating Iz', 'Voltage drop', 'Controlled by', 'Status'];
      const y0 = 556, rh = 8.2, x0 = 34, x1 = SCH.X0 + SCH.PITCH * SCH.SLOTS;
      P.r(x0, y0, x1 - x0, rh * rowsL.length, {w: 1});
      rowsL.forEach((l, i) => { if (i % 2 === 0) P.r(x0, y0 + i * rh, x1 - x0, rh, {w: .01, c: '#f0f3f6', f: '#f0f3f6'}); if (i) P.l(x0, y0 + i * rh, x1, y0 + i * rh, {w: .4, c: '#9aa4ae'}); P.t(x0 + 4, y0 + i * rh + 6.1, l, {sz: 6.8, b: 1, c: '#333'}); });
      P.l(SCH.X0 - 4, y0, SCH.X0 - 4, y0 + rh * rowsL.length, {w: .8});
      for (let i = 0; i <= SCH.SLOTS; i++) P.l(SCH.X0 + i * SCH.PITCH, y0, SCH.X0 + i * SCH.PITCH, y0 + rh * rowsL.length, {w: .5, c: '#9aa4ae'});
      cells.forEach(cl => cl.v.forEach((v, i) => P.t(cl.cx, y0 + i * rh + 6.1,v, {sz: 6.8, a: 'm', b: i === 9, c: i === 9 ? (cl.st === 'ok' ? '#2c7a4b' : cl.st === 'warn' ? '#9a6a12' : '#b3261e') : '#222'})));
    }
    const refs = list.map(e => e.o.t === 'f' ? e.o.m.id : e.o.c.ref);
    const dwg = 'Circuit diagram · ' + (refs.length > 1 ? refs[0] + ' to ' + refs[refs.length - 1] : (refs[0] || 'board'));
    schTitle(P, si, N, dwg, 'Supply, protective devices, terminals, cables and loads');
    out.push({ops, label: refs.length > 1 ? refs[0] + ' to ' + refs[refs.length - 1] : (refs[0] || 'board')});

  });
  dch.forEach((ch, i) => out.push(schDaliSheet(sheets.length + i, NT, ch)));
  out.push(schemLegend(NT - 1, NT, {sheets: out.map(x => x.title || ('Circuit diagram ' + x.label))}));
  return out;
}

function schemLegend(si, N, titleCore){
  const ops = [], P = schPen(ops);
  P.r(10, 10, 1110, 780, {w: 1.6}); P.r(28, 28, 1074, 612, {w: 1});
  P.l(10, 658, 1120, 658, {w: 1.4});
  const sys = SYSTEMS.find(x => x.id === S.sysId);
  P.t(40, 52, 'Legend: symbols, tags and line styles', {sz: 14, b: 1});
  P.t(40, 67, 'Symbols to IEC 60617 · device tags to IEC 81346 · conductor colours to IEC 60446', {sz: 8, c: '#444'});
  const colA = 48, colB = 360, y0 = 96, pitch = 58;
  const item = (x, y, title, desc, draw) => { draw(x + 20, y); P.t(x + 62, y + 12, title, {sz: 8.5, b: 1}); doc2(P, x + 62, y + 24, desc); };
  const doc2 = (P, x, y, t) => { const w = 34, words = String(t).split(' '); let line = '', yy = y; words.forEach(wd => { if ((line + ' ' + wd).length > w){ P.t(x, yy, line, {sz: 7, c: '#444'}); yy += 9; line = wd; } else line = (line ? line + ' ' : '') + wd; }); if (line) P.t(x, yy, line, {sz: 7, c: '#444'}); };
  const A = [
    ['Miniature circuit breaker, -F', 'Breaker cross with thermal (rectangle) and magnetic (bar) release. Pole on each switched conductor.', (x, y) => P.brk(x, y, 'mcb')],
    ['RCBO', 'MCB with residual-current ring and a dashed link across the poles. Rating in mA beside it.', (x, y) => { P.brk(x - 7, y, 'mcb'); P.brk(x + 7, y, 'mcb'); P.l(x - 3.8, y + 19.3, x + 10.2, y + 19.3, {w: .9, d: 'd'}); P.e(x, y + 44, 14, 4.5); }],
    ['Main isolator, -Q0', 'Switch-disconnector with the isolator bar. Used for the incomer.', (x, y) => P.brk(x, y, 'iso')],
    ['Module output channel, -A', 'Lutron or similar module. One box per channel, fed from the phase rail.', (x, y) => { P.l(x, y, x, y + 4); P.r(x - 10, y + 4, 20, 30); P.t(x, y + 22, 'Z1', {sz: 7.5, b: 1, a: 'm'}); P.l(x, y + 34, x, y + 40); }],
    ['Terminal, -X', 'Numbered terminal on the DIN rail. Numbers run on from sheet to sheet.', (x, y) => { P.l(x, y + 4, x, y + 16); P.c(x, y + 20, 3.4); P.l(x, y + 24, x, y + 36); }],
    ['Cable, -W', 'Ellipse around the cores. Cores x section, type and length are shown beside it.', (x, y) => { P.l(x - 6, y + 4, x - 6, y + 36); P.l(x + 6, y + 4, x + 6, y + 36); P.e(x, y + 20, 14, 5.5); }],
    ['Protective earth', 'Earth symbol. PE conductor is the dash-dot line.', (x, y) => P.earth(x, y + 10)]
  ];
  const B = [
    ['Lamp, -E', 'Circle with a cross. Lighting circuits.', (x, y) => P.sym('lamp', x, y + 20)],
    ['Socket outlet, -XD', 'Socket symbol in a terminal box with L, N and PE.', (x, y) => P.sym('sock', x, y + 18)],
    ['Motor, -M', 'M in a circle, 1~ or 3~. Pumps, fans, HVAC, winches.', (x, y) => P.sym('mot', x, y + 20, false)],
    ['Heater / resistive load, -R', 'Rectangle. Heaters, cookers, water heaters, trace heating.', (x, y) => P.sym('res', x, y + 20)],
    ['Other load, -U', 'Generic equipment box, such as AV and galley appliances.', (x, y) => P.sym('box', x, y + 20)],
    ['Surge protective device, -F0', 'Box with the varistor slash, connected to earth.', (x, y) => { P.r(x - 6, y + 4, 12, 22); P.l(x - 8, y + 26, x + 8, y + 6, {w: 1}); P.l(x, y + 26, x, y + 30); P.earth(x, y + 30); }],
    ['Incomer and supply', 'Supply cable -W0 with cores into -Q0, then to the L, N and PE rails.', (x, y) => { P.l(x - 7, y + 4, x - 7, y + 14); P.l(x + 7, y + 4, x + 7, y + 14); P.e(x, y + 9, 15, 5); P.l(x - 7, y + 14, x - 7, y + 24); P.l(x + 7, y + 14, x + 7, y + 24); }]
  ];
  A.forEach((it, i) => item(colA, y0 + i * pitch, it[0], it[1], it[2]));
  B.forEach((it, i) => item(colB, y0 + i * pitch, it[0], it[1], it[2]));
  /* lines and tags */
  const cx = 690; P.t(cx, 106, 'Line styles', {sz: 10, b: 1});
  const L = [['Solid, heavy', 'Live conductor from a phase rail or busbar', {w: 1.5}], ['Solid', 'Neutral and load conductors', {w: 1.1}], ['Dash-dot', 'Protective earth (PE) conductor and rail', {d: 'dd'}], ['Short dash', 'Mechanical link: poles of one device, RCD trip', {d: 'd', w: .9}]];
  L.forEach((l, i) => { P.l(cx, 124 + i * 18, cx + 44, 124 + i * 18, l[2]); P.t(cx + 54, 127 + i * 18, l[0] + ': ' + l[1], {sz: 7.2}); });
  P.r(cx, 196, 44, 14, {w: .9, d: 'dd', f: '#f3f6fa'}); P.t(cx + 54, 207, 'Dash-dot box: circuit and what it feeds', {sz: 7.2});
  P.r(cx, 218, 44, 14, {w: .8, d: 'dd', f: '#fafbfc'}); P.t(cx + 54, 229, 'Dashed box: area the load serves (+area)', {sz: 7.2});
  P.t(cx, 262, 'Device tags (IEC 81346)', {sz: 10, b: 1});
  [['-F', 'Protective device (breaker, RCBO, SPD)'], ['-Q', 'Isolator or switch-disconnector'], ['-X1', 'Terminal block (numbered)'], ['-W', 'Cable'], ['-E', 'Lamp or lighting load'], ['-XD', 'Socket outlet'], ['-M', 'Motor'], ['-R', 'Resistive heater'], ['-A', 'Module (Lutron channel box or feed)'], ['-U', 'Other equipment']].forEach((t, i) => { P.t(cx, 280 + i * 12, t[0], {sz: 7.5, b: 1}); P.t(cx + 40, 280 + i * 12, t[1], {sz: 7.2}); });
  P.t(cx, 424, 'Conductor colours', {sz: 10, b: 1});
  const dcm = isDC(S), th = S.phases === 3;
  (dcm ? [['RD', 'Positive'], ['BK', 'Negative'], ['GNYE', 'Protective earth']] : th ? [['BN', 'L1'], ['BK', 'L2'], ['GY', 'L3'], ['BU', 'Neutral'], ['GNYE', 'Protective earth']] : [['BN', 'Line'], ['BU', 'Neutral'], ['GNYE', 'Protective earth']]).forEach((t, i) => { P.t(cx, 442 + i * 12, t[0], {sz: 7.5, b: 1}); P.t(cx + 40, 442 + i * 12, t[1], {sz: 7.2}); });
  /* design data and sheet index */
  P.r(40, 520, 640, 108, {w: .9, f: '#f7f9fb'});
  P.t(48, 536, 'Design data', {sz: 10, b: 1});
  const dd = [['Standard', STD[S.std].n], ['Supply', sys ? sys.label : ''], ['Fault level', S.ik + ' kA'], ['Main isolator', (R.inc.In || '-') + ' A'], ['Incomer cable', `${R.inc.cab.size} mm2 ${S.incCable === 'pvc' ? 'PVC' : 'XLPE'}, ${S.incLen} m`], ['Connected load', fmt(R.power.conn / 1000, 2) + ' kW'], ['Demand', fmt(R.power.dem / 1000, 2) + ' kW'], ['Max phase current', fmt(R.inc.Imax, 1) + ' A']];
  dd.forEach((d, i) => { const x = 48 + (i % 2) * 320, y = 554 + Math.floor(i / 2) * 15; P.t(x, y, d[0], {sz: 7.2, c: '#555'}); P.t(x + 100, y, d[1], {sz: 7.5, b: 1}); });
  P.t(700, 536, 'Sheet index', {sz: 10, b: 1});
  const sl = titleCore.sheets.concat(['Legend']); sl.forEach((l, i) => P.t(700 + Math.floor(i / 6) * 200, 554 + (i % 6) * 12, `Sheet ${i + 1}: ${clip(l, 30)}`, {sz: 7.2}));
  schTitle(P, si, N, 'Legend: symbols, tags and line styles', 'Symbols, device tags and conductor colours used on this drawing set');
  return {ops};
}
function schTitle(P, si, N, drawing, sub){
  P.l(215, 658, 215, 790, {w: .9}); P.l(520, 658, 520, 790, {w: .9}); P.l(860, 658, 860, 790, {w: .9});
  const co = S.company || 'DBoard Designer';
  if (S.logo && S.logoW){ const lw = Math.min(150, 44 * S.logoW / S.logoH); P.i(S.logo, 20, 668, lw, Math.min(48, lw * S.logoH / S.logoW)); }
  P.t(20, 734, co, {sz: 10, b: 1});
  String(S.companyInfo || '').split('\n').slice(0, 3).forEach((l, i) => P.t(20, 747 + i * 10, clip(l, 40), {sz: 6.8, c: '#444'}));
  P.t(226, 672, 'Project', {sz: 6.5, c: '#666'}); P.t(226, 689, clip(S.jobName || S.name, 38), {sz: 11, b: 1});
  [S.customer, S.location].filter(Boolean).forEach((l, i) => P.t(226, 705 + i * 11, clip(l, 50), {sz: 7.5, c: '#333'}));
  P.t(226, 748, 'Board', {sz: 6.5, c: '#666'}); P.t(226, 761, clip(S.name, 44), {sz: 8.5, b: 1});
  P.t(531, 672, 'Drawing', {sz: 6.5, c: '#666'}); P.t(531, 692, drawing, {sz: 11, b: 1}); P.t(531, 708, sub, {sz: 7.5, c: '#444'});
  P.t(531, 770, 'Symbols to IEC 60617 · device tags to IEC 81346 · legend on the last sheet', {sz: 6.8, c: '#555'});
  P.t(870, 672, 'Number', {sz: 6.5, c: '#666'}); P.t(870, 688, (S.jobRef ? S.jobRef + '-' : '') + 'SCH-' + (si + 1), {sz: 10, b: 1});
  P.t(870, 706, 'Revision', {sz: 6.5, c: '#666'}); P.t(870, 720, new Date().toLocaleDateString(), {sz: 8.5, b: 1});
  P.t(870, 738, 'Status', {sz: 6.5, c: '#666'}); P.t(870, 752, clip(S.status ? T(S.status) : 'Draft', 16), {sz: 8.5, b: 1});
  P.t(1010, 672, 'Sheet', {sz: 6.5, c: '#666'}); P.t(1010, 700, `${si + 1} / ${N}`, {sz: 18, b: 1});
  P.t(1010, 738, 'Scale', {sz: 6.5, c: '#666'}); P.t(1010, 752, 'None · A3', {sz: 8.5, b: 1});
  P.l(1000, 658, 1000, 790, {w: .6});
}

/* ---------- DALI network sheets, same drawing style ---------- */
function schDaliChunks(){
  if (typeof dAnalyse !== 'function' || !dS().units.length) return [];
  const A = dAnalyse(), out = [];
  A.lines.filter(l => l.members.length).forEach(l => {
    const us = l.members.slice(), per = 24, parts = Math.max(1, Math.ceil(us.length / per));
    for (let p = 0; p < parts; p++) out.push({l, units: us.slice(p * per, (p + 1) * per), p, parts, A});
  });
  return out;
}
function schDaliSheet(si, N, ch){
  const ops = [], P = schPen(ops), l = ch.l, A = ch.A;
  schFrame(P);
  const mu = l.u, mc = l.c, tagOf = u => '-' + u.id;
  const dline = (x, y, o) => P.l(x, y, x, o);
  /* master / gateway */
  P.r(40, 56, 170, 78, {w: 1.3, f: '#f3f6fa'});
  P.t(48, 70, tagOf(mu), {sz: 10, b: 1}); P.t(48, 82, clip(mc.b + ' ' + mc.m, 30), {sz: 7.5}); P.t(48, 93, clip(l.label, 30), {sz: 7.2, c: '#444'});
  P.t(48, 104, (mu.label || mu.area) ? clip(mu.label || mu.area, 30) : '', {sz: 7, c: '#555'});
  P.t(54, 127, 'DA+', {sz: 6.5}); P.t(80, 127, 'DA-', {sz: 6.5});
  const xp = 60, xn = 74;
  /* bus power supply linked to this line */
  let px0 = 250;
  l.psus.slice(0, 1).forEach(u => {
    const c = dCat(u.model);
    P.r(px0, 56, 150, 78, {w: 1.3, f: '#f3f6fa'});
    P.t(px0 + 8, 70, tagOf(u), {sz: 10, b: 1}); P.t(px0 + 8, 82, clip(c.b + ' ' + c.m, 26), {sz: 7.5}); P.t(px0 + 8, 93, 'DALI bus power supply', {sz: 7.2, c: '#444'});
    P.t(px0 + 8, 104, (c.sup || '-') + ' mA guaranteed', {sz: 7, c: '#555'});
    P.l(px0 + 40, 134, px0 + 40, 150); P.l(px0 + 54, 134, px0 + 54, 150);
    P.l(px0 + 40, 150, px0 + 40, 262); P.l(px0 + 54, 150, px0 + 54, 270);
    P.t(px0 + 36, 127, '+', {sz: 7, a: 'e'}); P.t(px0 + 58, 127, '-', {sz: 7});
  });
  /* terminals, cable, feeders */
  P.l(xp, 134, xp, 160); P.l(xn, 134, xn, 160);
  P.c(xp, 164, 3.4); P.c(xn, 164, 3.4); P.t(xp - 8, 167, '-X1', {sz: 7, a: 'e'});
  P.t(xp, 178, '1', {sz: 6.3, a: 'm'}); P.t(xn, 178, '2', {sz: 6.3, a: 'm'});
  P.l(xp, 168, xp, 270); P.l(xn, 168, xn, 278);
  P.e((xp + xn) / 2, 204, 21, 5.5); P.t(xn + 24, 202, '-W1', {sz: 8, b: 1}); P.t(xn + 24, 212, '2x1.5 mm2 mains rated', {sz: 6.8}); P.t(xn + 24, 221, 'DALI is not SELV', {sz: 6.8, c: '#444'});
  /* rows of units */
  const rows = Math.ceil(ch.units.length / 8) || 1, ra0 = 290, rp = 104;
  P.r(36, 264, 1058, 24 + rows * rp - 4, {w: .9, d: 'dd'});
  P.t(44, 276, '+' + (ch.units.find(u => u.area) ? clip(ch.units.find(u => u.area).area, 30) + ' · ' : '') + 'DALI-2 devices, one line, fewer than ' + l.max + ' addresses', {sz: 7.2, c: '#444'});
  for (let r = 0; r < rows; r++){
    const ya = ra0 + r * rp, last = r === rows - 1;
    P.l(xp, ya, 1074, ya, {w: 1.3}); P.l(xn, ya + 14, 1074, ya + 14, {w: 1.3});
    P.dot(xp, ya); P.dot(xn, ya + 14);
    if (!last){ P.l(xp, ya, xp, ya + rp); P.l(xn, ya + 14, xn, ya + 14 + rp); }
    P.t(1078, ya + 3, 'DA+', {sz: 7, b: 1}); P.t(1078, ya + 17, 'DA-', {sz: 7, b: 1});
  }
  ch.units.forEach((u, i) => {
    const c = dCat(u.model), r = Math.floor(i / 8), k = i % 8, ya = ra0 + r * rp, x = 140 + k * 116;
    P.l(x - 7, ya, x - 7, ya + 30); P.l(x + 7, ya + 14, x + 7, ya + 30); P.dot(x - 7, ya); P.dot(x + 7, ya + 14);
    P.r(x - 48, ya + 30, 96, 46, {w: 1.1, f: '#fff'});
    P.t(x - 7, ya + 39, 'DA', {sz: 5.5, a: 'm', c: '#555'}); P.t(x + 7, ya + 39, 'DA', {sz: 5.5, a: 'm', c: '#555'});
    P.t(x - 44, ya + 50, tagOf(u) + (l.assign[u.id] ? ' · ' + dAddr(l, u) : ''), {sz: 7.8, b: 1});
    P.t(x - 44, ya + 60, clip(c.m, 19), {sz: 6.6, c: '#333'});
    P.t(x - 44, ya + 70, clip(u.area || u.label || DKIND[c.k], 20), {sz: 6.3, c: '#555'});
    if (c.k === 'driver'){ P.l(x, ya + 76, x, ya + 80); P.c(x, ya + 86, 6.5); P.l(x - 4.6, ya + 81.4, x + 4.6, ya + 90.6, {w: .9}); P.l(x + 4.6, ya + 81.4, x - 4.6, ya + 90.6, {w: .9}); }
  });
  /* line data */
  const st = l.sup && l.mA > l.sup ? 'Overloaded' : l.sup ? 'OK' : 'No supply';
  P.t(640, 74, `Line data: ${l.label}` + (ch.parts > 1 ? ` (part ${ch.p + 1} of ${ch.parts})` : ''), {sz: 9.5, b: 1});
  [['Addresses used', `${l.addr} of ${l.max}`], ['Bus current', `${fmt(l.mA, 1)} mA`], ['Bus supply', l.sup ? `${l.sup} mA (${l.supBy})` : 'none linked'], ['Devices on line', String(l.members.length)], ['Check', st]].forEach((d, i) => { P.t(640, 92 + i * 12, d[0], {sz: 7.2, c: '#555'}); P.t(750, 92 + i * 12, d[1], {sz: 7.5, b: 1}); });
  P.t(640, 160, 'Units are tagged with their schedule reference and DALI short address (A00 to A63).', {sz: 6.8, c: '#555'});
  P.t(640, 170, 'DA+ and DA- carry no polarity. Keep the DALI pair apart from mains in screened trunking where possible.', {sz: 6.8, c: '#555'});
  const title = `DALI network · ${l.label}` + (ch.parts > 1 ? ` · part ${ch.p + 1}/${ch.parts}` : '');
  schTitle(P, si, N, title, 'DALI-2 bus: master, bus supply, drivers and luminaires');
  return {ops, label: l.label, title: 'DALI network ' + l.label};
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

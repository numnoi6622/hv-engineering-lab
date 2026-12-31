/**
 * ENGEE 121 Dashboard Suite Controller
 * Renders all 6 dashboards + custom zero-dependency Canvas charts + CSV/PDF export.
 */
window.HVDash = window.HVDash || {};

(function () {
  const D = window.HVDash.DATA;
  const CQI_KEY = 'rmutl_engee121_cqi_v1';

  function fitCanvas(id, hPx = 220) {
    const c = document.getElementById(id);
    if (!c) return null;
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(c.getBoundingClientRect().width || 420, 280);
    const h = hPx;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    const ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#07131e';
    ctx.fillRect(0, 0, w, h);
    return { ctx, w, h };
  }

  function stats(th, exp) {
    const n = exp.length;
    const mean = exp.reduce((a, b) => a + b, 0) / n;
    const variance = exp.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / Math.max(1, n - 1);
    const sd = Math.sqrt(variance);
    const cv = mean ? (sd / mean) * 100 : 0;
    const mae = exp.reduce((a, b, i) => a + Math.abs(b - th[i]), 0) / n;
    const rmse = Math.sqrt(exp.reduce((a, b, i) => a + Math.pow(b - th[i], 2), 0) / n);
    const ssTot = exp.reduce((a, b) => a + Math.pow(b - mean, 2), 0);
    const ssRes = exp.reduce((a, b, i) => a + Math.pow(b - th[i], 2), 0);
    const r2 = ssTot > 0 ? 1 - ssRes / ssTot : 1;
    return { mean, sd, cv, mae, rmse, r2 };
  }

  function drawBarChart(id, labels, values, color, maxVal = 100, suffix = '') {
    const fc = fitCanvas(id);
    if (!fc) return;
    const { ctx, w, h } = fc;
    const pad = { top: 20, right: 16, bottom: 34, left: 42 };
    const pw = w - pad.left - pad.right, ph = h - pad.top - pad.bottom;
    ctx.strokeStyle = '#143347'; ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = pad.top + (i / 4) * ph;
      ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(pad.left + pw, y); ctx.stroke();
      ctx.fillStyle = '#93c5fd'; ctx.font = '10px monospace'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(String(Math.round(maxVal * (1 - i / 4))), pad.left - 6, y);
    }
    const slot = pw / labels.length;
    const bw = Math.min(34, slot * 0.62);
    labels.forEach((lbl, i) => {
      const v = values[i];
      const bh = Math.max(0, Math.min(1, v / maxVal) * ph);
      const bx = pad.left + i * slot + (slot - bw) / 2;
      const by = pad.top + ph - bh;
      ctx.fillStyle = Array.isArray(color) ? color[i % color.length] : color;
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = '#f8fafc'; ctx.font = '700 9.5px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillText(`${v}${suffix}`, bx + bw / 2, by - 2);
      ctx.fillStyle = '#94a3b8'; ctx.font = '10px sans-serif'; ctx.textBaseline = 'top';
      ctx.fillText(lbl, bx + bw / 2, pad.top + ph + 6);
    });
  }

  function drawStackedBar(id, labels, seriesArr) {
    const fc = fitCanvas(id);
    if (!fc) return;
    const { ctx, w, h } = fc;
    const pad = { top: 22, right: 16, bottom: 34, left: 40 };
    const pw = w - pad.left - pad.right, ph = h - pad.top - pad.bottom;
    const totals = labels.map((_, i) => seriesArr.reduce((a, s) => a + s.vals[i], 0));
    const maxV = Math.max(1, ...totals);
    const slot = pw / labels.length;
    const bw = Math.min(36, slot * 0.6);
    labels.forEach((lbl, i) => {
      let yCur = pad.top + ph;
      seriesArr.forEach((s) => {
        const bh = (s.vals[i] / maxV) * ph;
        yCur -= bh;
        ctx.fillStyle = s.color;
        ctx.fillRect(pad.left + i * slot + (slot - bw) / 2, yCur, bw, bh);
      });
      ctx.fillStyle = '#94a3b8'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText(lbl, pad.left + i * slot + slot / 2, pad.top + ph + 6);
    });
    let lx = pad.left;
    seriesArr.forEach((s) => {
      ctx.fillStyle = s.color; ctx.fillRect(lx, 6, 10, 8);
      ctx.fillStyle = '#cbd5e1'; ctx.font = '10px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText(s.name, lx + 13, 5);
      lx += ctx.measureText(s.name).width + 26;
    });
  }

  function drawGroupedBar(id, labels, s1, s2) {
    const fc = fitCanvas(id);
    if (!fc) return;
    const { ctx, w, h } = fc;
    const pad = { top: 24, right: 16, bottom: 34, left: 40 };
    const pw = w - pad.left - pad.right, ph = h - pad.top - pad.bottom;
    const slot = pw / labels.length;
    const bw = Math.min(18, slot * 0.34);
    labels.forEach((lbl, i) => {
      const cx = pad.left + i * slot + slot / 2;
      const h1 = (s1.vals[i] / 100) * ph;
      const h2 = (s2.vals[i] / 100) * ph;
      ctx.fillStyle = s1.color; ctx.fillRect(cx - bw - 1, pad.top + ph - h1, bw, h1);
      ctx.fillStyle = s2.color; ctx.fillRect(cx + 1, pad.top + ph - h2, bw, h2);
      ctx.fillStyle = '#94a3b8'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText(lbl, cx, pad.top + ph + 6);
    });
    ctx.fillStyle = s1.color; ctx.fillRect(pad.left, 6, 10, 8); ctx.fillStyle = '#cbd5e1'; ctx.font = '10px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(s1.name, pad.left + 13, 5);
    ctx.fillStyle = s2.color; ctx.fillRect(pad.left + 90, 6, 10, 8); ctx.fillStyle = '#cbd5e1'; ctx.fillText(s2.name, pad.left + 103, 5);
  }

  function drawHorizontalCLO(id, items) {
    const fc = fitCanvas(id, 185);
    if (!fc) return;
    const { ctx, w, h } = fc;
    const pad = { top: 18, right: 44, bottom: 26, left: 195 };
    const pw = w - pad.left - pad.right, ph = h - pad.top - pad.bottom;
    const tx = pad.left + 0.7 * pw;
    ctx.setLineDash([4, 4]); ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(tx, pad.top); ctx.lineTo(tx, pad.top + ph); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#fde68a'; ctx.font = '700 10px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText('เกณฑ์ 70%', tx, pad.top - 2);

    const rowH = ph / items.length;
    items.forEach((it, i) => {
      const y = pad.top + i * rowH + rowH * 0.22;
      const bh = rowH * 0.56;
      ctx.fillStyle = '#1e293b'; ctx.fillRect(pad.left, y, pw, bh);
      ctx.fillStyle = it.score >= it.target ? '#22c55e' : '#ef4444';
      ctx.fillRect(pad.left, y, (it.score / 100) * pw, bh);
      ctx.fillStyle = '#e2e8f0'; ctx.font = '600 11px sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(it.name.slice(0, 26), pad.left - 10, y + bh / 2);
      ctx.fillStyle = '#f8fafc'; ctx.font = '700 11px monospace'; ctx.textAlign = 'left';
      ctx.fillText(`${it.score}%`, pad.left + (it.score / 100) * pw + 6, y + bh / 2);
    });
  }

  function draw3Source(id, s) {
    const fc = fitCanvas(id, 260);
    if (!fc) return;
    const { ctx, w, h } = fc;
    const pad = { top: 30, right: 24, bottom: 42, left: 56 };
    const pw = w - pad.left - pad.right, ph = h - pad.top - pad.bottom;
    const allY = [...s.th, ...s.sim, ...s.exp];
    const yMax = Math.max(...allY) * 1.15;
    const xMin = Math.min(...s.x), xMax = Math.max(...s.x);
    const toX = (xv) => pad.left + ((xv - xMin) / Math.max(1e-6, xMax - xMin)) * pw;
    const toY = (yv) => pad.top + ph - (yv / yMax) * ph;

    ctx.strokeStyle = '#143347';
    for (let i = 0; i <= 4; i++) {
      const y = pad.top + (i / 4) * ph;
      ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(pad.left + pw, y); ctx.stroke();
      ctx.fillStyle = '#93c5fd'; ctx.font = '10px monospace'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText((yMax * (1 - i / 4)).toFixed(1), pad.left - 6, y);
    }
    ctx.fillStyle = '#93c5fd'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    s.x.forEach((xv) => ctx.fillText(String(xv), toX(xv), pad.top + ph + 6));

    // Theory line (blue)
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.4; ctx.beginPath();
    s.x.forEach((xv, i) => (i === 0 ? ctx.moveTo(toX(xv), toY(s.th[i])) : ctx.lineTo(toX(xv), toY(s.th[i]))));
    ctx.stroke();

    // Simulation line (orange)
    ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 2.2; ctx.setLineDash([5, 3]); ctx.beginPath();
    s.x.forEach((xv, i) => (i === 0 ? ctx.moveTo(toX(xv), toY(s.sim[i])) : ctx.lineTo(toX(xv), toY(s.sim[i]))));
    ctx.stroke(); ctx.setLineDash([]);

    // Experiment dots (green)
    s.x.forEach((xv, i) => {
      ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.arc(toX(xv), toY(s.exp[i]), 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.stroke();
    });

    // Legend
    ctx.font = '700 10.5px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = '#38bdf8'; ctx.fillText('━━ ทฤษฎี (Theory)', pad.left, 8);
    ctx.fillStyle = '#fb923c'; ctx.fillText('╌╌ Simulation', pad.left + 125, 8);
    ctx.fillStyle = '#22c55e'; ctx.fillText('● ทดลองจริง (Exp)', pad.left + 235, 8);
    ctx.fillStyle = '#cbd5e1'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText(s.xLabel, pad.left + pw / 2, h - 4);
  }

  function renderStudent() {
    const rows = D.studentSample;
    const body = document.getElementById('sd_labsBody');
    if (body) {
      body.innerHTML = rows.map((r) => {
        const meta = D.labs.find((l) => l.id === r.id);
        const cls = r.status === 'approved' || r.status === 'pass' ? 'pill-green' : r.status === 'revise' ? 'pill-orange' : r.status === 'doing' ? 'pill-blue' : r.status === 'wait' ? 'pill-purple' : 'pill-gray';
        return `<tr>
          <td><strong>${meta.code}</strong> ${meta.name}</td>
          <td style="font-family:var(--font-mono);">${r.prog}%</td>
          <td style="font-family:var(--font-mono);font-weight:700;">${r.score !== null ? r.score : '—'}</td>
          <td><span class="pill ${cls}">${r.label}</span></td>
          <td><a class="d-btn d-btn-outline" style="padding:3px 9px;font-size:11.5px;" href="index.html?lab=${r.id}">เปิดทำต่อ →</a></td>
        </tr>`;
      }).join('');
    }
    drawHorizontalCLO('sd_cloCanvas', D.clos);
    const cloBody = document.getElementById('sd_cloBody');
    if (cloBody) {
      cloBody.innerHTML = D.clos.map((c) => `
        <tr style="cursor:pointer;" onclick="window.HVDash.showModal('${c.name}','คะแนน ${c.score}% (เกณฑ์ ${c.target}%)<br><br><strong>ใบงานที่เกี่ยวข้อง:</strong> ${c.labs}<br><br><strong>ข้อแนะนำ:</strong> ${c.weak}')">
          <td><strong>${c.name}</strong></td>
          <td style="font-family:var(--font-mono);font-weight:700;">${c.score}%</td>
          <td style="font-family:var(--font-mono);">${c.target}%</td>
          <td><span class="pill ${c.score >= c.target ? 'pill-green' : 'pill-red'}">${c.score >= c.target ? '🟢 ผ่าน' : '🔴 ต้องพัฒนา'}</span></td>
        </tr>
      `).join('');
    }
  }

  function renderInstructor() {
    drawStackedBar('id_progressCanvas', ['L0', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8'], [
      { name: 'ผ่าน', vals: [36, 34, 33, 28, 30, 29, 25, 24, 27], color: '#22c55e' },
      { name: 'รอตรวจ', vals: [2, 3, 4, 5, 6, 7, 8, 9, 8], color: '#a855f7' },
      { name: 'ยังไม่เริ่ม', vals: [2, 3, 3, 7, 4, 4, 7, 7, 5], color: '#475569' },
    ]);
    drawBarChart('id_avgScoreCanvas', ['L0', 'L1', 'L2', 'L3', 'L4', 'L5', 'L8', 'L11', 'L12'], [96, 84, 86, 71, 82, 85, 83, 80, 89], '#38bdf8', 100, '%');
    drawGroupedBar('id_prePostCanvas', ['L1', 'L2', 'L3', 'L4', 'L5', 'L8'],
      { name: 'Pre-test', vals: [48, 52, 44, 49, 51, 46], color: '#64748b' },
      { name: 'Post-test', vals: [84, 86, 71, 82, 85, 83], color: '#fbbf24' }
    );
    drawBarChart('id_histCanvas', ['<60', '60-69', '70-79', '80-89', '90+'], [2, 5, 10, 15, 8], '#a78bfa', 18);
    drawHorizontalCLO('id_cloCanvas', [
      { name: 'CLO1 ฉนวนและสนามไฟฟ้า', score: 90, target: 70 },
      { name: 'CLO2 ทักษะการทดสอบ', score: 85, target: 70 },
      { name: 'CLO3 ประเมินความเสี่ยง', score: 84, target: 70 },
    ]);
    drawBarChart('id_paretoCanvas', ['ลืมกราวด์', 'หน่วยผิด', 'อ่านสโคป', 'ลืม k_d', 'สูตร T1'], [14, 11, 8, 5, 3], '#f87171', 16);

    const hmBody = document.getElementById('id_heatmapBody');
    if (hmBody) {
      const labs = ['lab0', 'lab1', 'lab2', 'lab3', 'lab4', 'lab5'];
      hmBody.innerHTML = D.cohortHeatmap.map((row) => `
        <tr>
          <td><strong>${row.student}</strong></td>
          ${labs.map((l) => {
            const v = row.scores[l];
            let cls = 'hm-none', txt = '⚪ —';
            if (v === 'wait') { cls = 'hm-wait'; txt = '🟣 รอตรวจ'; }
            else if (typeof v === 'number') {
              if (l === 'lab0' && v < 100) { cls = 'hm-retry'; txt = `🟠 ${v}`; }
              else if (v >= 80) { cls = 'hm-good'; txt = `🟢 ${v}`; }
              else if (v >= 70) { cls = 'hm-min'; txt = `🟡 ${v}`; }
              else if (v >= 60) { cls = 'hm-retry'; txt = `🟠 ${v}`; }
              else { cls = 'hm-fail'; txt = `🔴 ${v}`; }
            }
            return `<td><div class="heatmap-cell ${cls}" onclick="window.HVDash.showModal('${row.student} — ${l.toUpperCase()}','ผลประเมิน: <b>${txt}</b><br>${l === 'lab0' && v < 100 ? 'ต้องทำ Safety Quiz ให้ครบ 8/8 และให้ผู้ควบคุมยืนยันก่อนเข้าห้องปฏิบัติการ' : 'คลิกดูรายละเอียดหลักฐานในระบบ Moodle / Google Sheet'}')">${txt}</div></td>`;
          }).join('')}
        </tr>
      `).join('');
    }
  }

  function renderSafety() {
    const live = D.readLiveLab0();
    const quizScore = live.quizAnswers ? Object.keys(live.quizAnswers).length : 8;
    const riskCount = Array.isArray(live.riskChecks) ? live.riskChecks.length : 8;
    const set = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
    set('sf_quiz', `${quizScore}/8`);
    set('sf_risk', `${riskCount}/8`);
    set('sf_sup', live.supervisorApproved ? 'ยืนยันแล้ว ✓' : 'รอผู้ควบคุมยืนยัน');
    set('sf_time', live.approvedAt ? new Date(live.approvedAt).toLocaleString('th-TH') : 'รอบทดลองปัจจุบัน (ตัวอย่าง)');
  }

  function renderAnalytics() {
    const sel = document.getElementById('an_labSel');
    const key = (sel && sel.value) || 'lab8';
    const s = D.engineeringSeries[key] || D.engineeringSeries.lab8;
    draw3Source('an_canvas', s);
    const st = stats(s.th, s.exp);
    const set = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
    set('an_mean', st.mean.toFixed(2));
    set('an_sd', st.sd.toFixed(2));
    set('an_cv', `${st.cv.toFixed(1)}%`);
    set('an_mae', st.mae.toFixed(2));
    set('an_rmse', st.rmse.toFixed(2));
    set('an_r2', st.r2.toFixed(4));

    const tb = document.getElementById('an_labsSummaryBody');
    if (tb) {
      tb.innerHTML = D.labs.map((l) => `<tr><td><strong>${l.code}</strong></td><td>${l.name}</td><td>${l.metric}</td></tr>`).join('');
    }
  }

  function renderLab4Dash() {
    draw3Source('l4d_canvas', D.engineeringSeries.lab4);
  }

  function renderOBE() {
    const tb = document.getElementById('obe_cloBody');
    if (tb) {
      tb.innerHTML = D.obeClos.map((r) => {
        const att = ((r.pass / r.assessed) * 100).toFixed(2);
        const cov = ((r.assessed / r.enrolled) * 100).toFixed(2);
        return `<tr>
          <td><strong>${r.clo}</strong></td><td>${r.enrolled}</td><td>${r.assessed}</td><td>${r.pass}</td><td>${r.fail}</td>
          <td style="font-family:var(--font-mono);font-weight:700;color:#166534;">${att}%</td>
          <td style="font-family:var(--font-mono);">${cov}%</td>
        </tr>`;
      }).join('');
    }
    const mapTb = document.getElementById('obe_mapBody');
    if (mapTb) {
      mapTb.innerHTML = D.obeClos.map((r) => `
        <tr><td><strong>${r.clo}</strong></td>
          <td style="text-align:center;">${r.plo.PLO1 || '—'}</td>
          <td style="text-align:center;">${r.plo.PLO2 || '—'}</td>
          <td style="text-align:center;">${r.plo.PLO3 || '—'}</td>
          <td style="text-align:center;">${r.plo.PLO4 || '—'}</td>
          <td style="text-align:center;">${r.plo.PLO6 || '—'}</td>
        </tr>`).join('');
    }
    let cqi = D.cqiDefault;
    try { const raw = localStorage.getItem(CQI_KEY); if (raw) cqi = JSON.parse(raw); } catch (_) {}
    const cqiTb = document.getElementById('obe_cqiBody');
    if (cqiTb) {
      cqiTb.innerHTML = cqi.map((r, i) => `
        <tr>
          <td><strong>${r.clo}</strong></td>
          <td><input class="d-input" style="width:100%;" value="${r.issue}" data-ci="${i}" data-ck="issue"></td>
          <td><input class="d-input" style="width:100%;" value="${r.action}" data-ci="${i}" data-ck="action"></td>
          <td><input class="d-input" style="width:100%;" value="${r.result}" data-ci="${i}" data-ck="result"></td>
        </tr>`).join('');
      cqiTb.querySelectorAll('input').forEach((inp) => {
        inp.addEventListener('input', (e) => {
          cqi[Number(e.target.dataset.ci)][e.target.dataset.ck] = e.target.value;
          try { localStorage.setItem(CQI_KEY, JSON.stringify(cqi)); } catch (_) {}
        });
      });
    }
    const repGrid = document.getElementById('obe_reportsGrid');
    if (repGrid) {
      repGrid.innerHTML = D.reports.map((rep) => `
        <div class="report-card">
          <div><strong>${rep.id}: ${rep.name}</strong><small>รูปแบบ: ${rep.fmt}</small></div>
          <button type="button" class="d-btn d-btn-outline" onclick="window.HVDash.exportReport('${rep.id}','${rep.kind}')">
            ${rep.kind === 'pdf' ? '🖨 PDF' : '⬇ CSV'}
          </button>
        </div>`).join('');
    }
  }

  function exportReport(id, kind) {
    if (kind === 'pdf') { window.print(); return; }
    let csv = '\uFEFFReport,' + id + '\n';
    if (id === 'R09') {
      csv += 'CLO,Enrolled,Assessed,Pass,Fail,Attainment(%),Coverage(%)\n';
      D.obeClos.forEach((r) => { csv += `${r.clo},${r.enrolled},${r.assessed},${r.pass},${r.fail},${((r.pass/r.assessed)*100).toFixed(2)},${((r.assessed/r.enrolled)*100).toFixed(2)}\n`; });
    } else {
      csv += 'LAB,Name,Progress(%),Score,Status\n';
      D.studentSample.forEach((r) => { const m = D.labs.find((l) => l.id === r.id); csv += `${m.code},"${m.name}",${r.prog},${r.score ?? ''},"${r.label}"\n`; });
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = `ENGEE121_${id}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function showModal(title, html) {
    const bg = document.getElementById('dashModalBg');
    document.getElementById('dashModalTitle').textContent = title;
    document.getElementById('dashModalBody').innerHTML = html;
    bg.classList.add('open');
  }

  function switchTab(tabId) {
    document.querySelectorAll('.dash-tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabId));
    document.querySelectorAll('.dash-panel').forEach((p) => p.classList.toggle('active', p.id === `panel_${tabId}`));
    if (tabId === 'student') setTimeout(renderStudent, 20);
    if (tabId === 'instructor') setTimeout(renderInstructor, 20);
    if (tabId === 'safety') renderSafety();
    if (tabId === 'analytics') setTimeout(renderAnalytics, 20);
    if (tabId === 'lab4') setTimeout(renderLab4Dash, 20);
    if (tabId === 'obe') renderOBE();
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.dash-tab').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));
    const anSel = document.getElementById('an_labSel');
    if (anSel) anSel.addEventListener('change', renderAnalytics);
    document.getElementById('dashModalClose')?.addEventListener('click', () => document.getElementById('dashModalBg').classList.remove('open'));
    document.getElementById('dashModalBg')?.addEventListener('click', (e) => { if (e.target.id === 'dashModalBg') e.target.classList.remove('open'); });
    switchTab('student');
  });

  window.HVDash.showModal = showModal;
  window.HVDash.exportReport = exportReport;
})();

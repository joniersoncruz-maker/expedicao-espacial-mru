(function () {
  window.MRUGame = window.MRUGame || {};

  class SpaceLab {
    constructor(world, onWatch3D, onExperimentRun) {
      this.world = world;
      this.onWatch3D = onWatch3D;
      this.onExperimentRun = onExperimentRun;

      this.running = false;
      this.time = 0;
      this.maxTime = 12;

      this.s0a = 0;
      this.va = 4;
      this.sa = 0;

      this.compare = true;
      this.s0b = 0;
      this.vb = 10;
      this.sb = 0;

      this.records = [];
      this.nextRecordSec = 0;
      this.history = [];

      this._bindDOM();
      this.reset();
    }

    _bindDOM() {
      this.elS0A = document.getElementById('lab-s0a');
      this.elS0AVal = document.getElementById('lab-s0a-val');
      this.elS0B = document.getElementById('lab-s0b');
      this.elS0BVal = document.getElementById('lab-s0b-val');
      this.elCompare = document.getElementById('lab-compare-toggle');
      this.elBControls = document.getElementById('lab-b-controls');
      this.elStatB = document.getElementById('lab-stat-b');

      this.elEqA = document.getElementById('lab-eq-a');
      this.elEqB = document.getElementById('lab-eq-b');
      this.elTimer = document.getElementById('lab-timer');
      this.elDistA = document.getElementById('lab-dist-a');
      this.elDistB = document.getElementById('lab-dist-b');
      this.elMeetingBadge = document.getElementById('lab-meeting-badge');
      this.elTbody = document.getElementById('lab-data-tbody');

      this.trackCanvas = document.getElementById('lab-track-canvas');
      this.trackCtx = this.trackCanvas.getContext('2d');
      this.graphCanvas = document.getElementById('lab-graph-canvas');
      this.graphCtx = this.graphCanvas.getContext('2d');

      // Sliders
      this.elS0A.addEventListener('input', () => {
        this.s0a = Number(this.elS0A.value);
        this.elS0AVal.textContent = `${this.s0a} m`;
        this.reset();
      });

      this.elS0B.addEventListener('input', () => {
        this.s0b = Number(this.elS0B.value);
        this.elS0BVal.textContent = `${this.s0b} m`;
        this.reset();
      });

      // Compare toggle
      this.elCompare.addEventListener('change', () => {
        this.compare = this.elCompare.checked;
        this.elBControls.style.opacity = this.compare ? '1' : '0.35';
        this.elBControls.style.pointerEvents = this.compare ? 'auto' : 'none';
        this.elStatB.style.opacity = this.compare ? '1' : '0.35';
        this.reset();
      });

      // Speed buttons A
      document.querySelectorAll('#lab-va-btns .lab-v-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('#lab-va-btns .lab-v-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          this.va = Number(btn.dataset.v);
          this.reset();
        });
      });

      // Speed buttons B
      document.querySelectorAll('#lab-vb-btns .lab-v-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('#lab-vb-btns .lab-v-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          this.vb = Number(btn.dataset.v);
          this.reset();
        });
      });

      // Action buttons
      document.getElementById('btn-lab-start').addEventListener('click', () => this.start());
      document.getElementById('btn-lab-stop').addEventListener('click', () => this.stop());
      document.getElementById('btn-lab-reset').addEventListener('click', () => this.reset());
      document.getElementById('btn-lab-watch-3d').addEventListener('click', () => {
        this.start();
        if (this.onWatch3D) this.onWatch3D();
      });
    }

    loadPreset(preset) {
      if (!preset) return;
      this.s0a = preset.s0a !== undefined ? preset.s0a : 0;
      this.va = preset.va !== undefined ? preset.va : 4;
      this.compare = preset.compare !== undefined ? preset.compare : true;
      this.s0b = preset.s0b !== undefined ? preset.s0b : 0;
      this.vb = preset.vb !== undefined ? preset.vb : 10;

      this.elS0A.value = this.s0a;
      this.elS0AVal.textContent = `${this.s0a} m`;
      this.elS0B.value = this.s0b;
      this.elS0BVal.textContent = `${this.s0b} m`;
      this.elCompare.checked = this.compare;
      this.elBControls.style.opacity = this.compare ? '1' : '0.35';
      this.elBControls.style.pointerEvents = this.compare ? 'auto' : 'none';
      this.elStatB.style.opacity = this.compare ? '1' : '0.35';

      document.querySelectorAll('#lab-va-btns .lab-v-btn').forEach(b => {
        b.classList.toggle('active', Number(b.dataset.v) === this.va);
      });
      document.querySelectorAll('#lab-vb-btns .lab-v-btn').forEach(b => {
        b.classList.toggle('active', Number(b.dataset.v) === this.vb);
      });

      this.reset();
    }

    _updateEquations() {
      const signA = this.va >= 0 ? '+' : '−';
      this.elEqA.innerHTML = `S<sub>A</sub>(t) = ${this.s0a} ${signA} ${Math.abs(this.va)} · t`;

      const signB = this.vb >= 0 ? '+' : '−';
      this.elEqB.innerHTML = `S<sub>B</sub>(t) = ${this.s0b} ${signB} ${Math.abs(this.vb)} · t`;

      // Calculate theoretical meeting point
      const meet = this.getMeetingPoint();
      if (this.compare && meet && meet.t > 0 && meet.t <= this.maxTime && meet.s >= 0 && meet.s <= 60) {
        this.elMeetingBadge.textContent = `⭐ Encontro previsto: t = ${meet.t.toFixed(1)} s, S = ${meet.s.toFixed(1)} m`;
        this.elMeetingBadge.classList.remove('hidden');
      } else {
        this.elMeetingBadge.classList.add('hidden');
      }
    }

    getMeetingPoint() {
      if (!this.compare) return null;
      const dv = this.va - this.vb;
      if (Math.abs(dv) < 0.001) return null;
      const t = (this.s0b - this.s0a) / dv;
      const s = this.s0a + this.va * t;
      return { t, s };
    }

    start() {
      if (this.time >= this.maxTime || this.sa > 60 || (this.compare && (this.sb > 60 || this.sb < 0))) {
        this.reset();
      }
      if (!this.running && this.onExperimentRun) {
        this.onExperimentRun();
      }
      this.running = true;
      window.MRUGame.sound.playImpulse();
    }

    stop() {
      if (this.running) {
        this.running = false;
        window.MRUGame.sound.playStopForce();
      }
    }

    reset() {
      this.running = false;
      this.time = 0;
      this.sa = this.s0a;
      this.sb = this.s0b;
      this.records = [];
      this.history = [{ t: 0, sa: this.sa, sb: this.sb }];
      this.nextRecordSec = 0;

      this._recordRow(0);
      this.nextRecordSec = 1;

      this._updateEquations();
      this._updateReadouts();
      this._renderTrack();
      this._renderGraph();
      if (this.world) {
        this.world.updateLabAgents3D(this.sa, this.va, this.sb, this.vb, this.compare);
      }
    }

    _recordRow(sec) {
      const sa = this.s0a + this.va * sec;
      const sb = this.s0b + this.vb * sec;
      const prev = this.records.length > 0 ? this.records[this.records.length - 1] : null;
      const dsa = prev ? sa - prev.sa : 0;
      const dsb = prev ? sb - prev.sb : 0;
      this.records.push({ t: sec, sa, dsa, sb, dsb });
      this._renderTable();
    }

    _renderTable() {
      if (!this.records.length) return;
      let html = '';
      for (const r of this.records) {
        html += `<tr>
          <td><strong>${r.t} s</strong></td>
          <td style="color:#38f3ff">${r.sa.toFixed(1)} m</td>
          <td>${r.t === 0 ? '—' : (r.dsa >= 0 ? '+' : '') + r.dsa.toFixed(1) + ' m'}</td>
          <td style="color:#f45bff">${this.compare ? r.sb.toFixed(1) + ' m' : '—'}</td>
          <td>${this.compare && r.t > 0 ? (r.dsb >= 0 ? '+' : '') + r.dsb.toFixed(1) + ' m' : '—'}</td>
        </tr>`;
      }
      this.elTbody.innerHTML = html;
      const scroll = this.elTbody.closest('.table-scroll');
      if (scroll) scroll.scrollTop = scroll.scrollHeight;
    }

    _updateReadouts() {
      this.elTimer.textContent = `${this.time.toFixed(2)} s`;
      this.elDistA.textContent = `${Math.abs(this.sa - this.s0a).toFixed(1)} m (S=${this.sa.toFixed(1)}m)`;
      this.elDistB.textContent = this.compare
        ? `${Math.abs(this.sb - this.s0b).toFixed(1)} m (S=${this.sb.toFixed(1)}m)`
        : 'Desativada';
    }

    update(dt) {
      if (!this.running) return;

      this.time += dt;
      this.sa = this.s0a + this.va * this.time;
      this.sb = this.s0b + this.vb * this.time;

      // Record exact integer second samples (proving equal distances in equal times!)
      while (this.time >= this.nextRecordSec && this.nextRecordSec <= this.maxTime) {
        this._recordRow(this.nextRecordSec);
        window.MRUGame.sound.playSensor(this.nextRecordSec % 6);
        this.nextRecordSec += 1;
      }

      this.history.push({ t: this.time, sa: this.sa, sb: this.sb });

      // Auto-stop at track boundary (External Force Barrier at 60 m or 0 m) or maxTime
      const aOut = this.sa >= 60 || this.sa < 0;
      const bOut = this.compare && (this.sb > 60 || this.sb < 0);
      if (this.time >= this.maxTime || (aOut && (!this.compare || bOut))) {
        this.running = false;
        window.MRUGame.sound.playStopForce();
      }

      this._updateReadouts();
      this._renderTrack();
      this._renderGraph();

      if (this.world) {
        this.world.updateLabAgents3D(this.sa, this.va, this.sb, this.vb, this.compare);
      }
    }

    _renderTrack() {
      const ctx = this.trackCtx;
      const w = this.trackCanvas.width;
      const h = this.trackCanvas.height;
      ctx.clearRect(0, 0, w, h);

      const padL = 26;
      const padR = 26;
      const trackW = w - padL - padR;

      // Track background
      ctx.fillStyle = '#07122b';
      ctx.fillRect(0, 0, w, h);

      // Ruler ticks 0 m to 60 m
      ctx.strokeStyle = 'rgba(56, 243, 255, 0.25)';
      ctx.lineWidth = 1;
      ctx.font = 'bold 11px "Segoe UI", sans-serif';
      ctx.fillStyle = '#9eb3d6';
      ctx.textAlign = 'center';

      for (let m = 0; m <= 60; m += 10) {
        const x = padL + (m / 60) * trackW;
        ctx.beginPath();
        ctx.moveTo(x, 12);
        ctx.lineTo(x, h - 22);
        ctx.stroke();
        ctx.fillText(`${m} m`, x, h - 6);
      }

      // Lane lines
      ctx.strokeStyle = 'rgba(56, 243, 255, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(padL, 28);
      ctx.lineTo(w - padR, 28);
      ctx.stroke();

      if (this.compare) {
        ctx.strokeStyle = 'rgba(244, 91, 255, 0.55)';
        ctx.beginPath();
        ctx.moveTo(padL, 54);
        ctx.lineTo(w - padR, 54);
        ctx.stroke();
      }

      // Strobe markers for every recorded second (visualizing equal spacing!)
      for (const r of this.records) {
        if (r.sa >= 0 && r.sa <= 60) {
          const rx = padL + (r.sa / 60) * trackW;
          ctx.fillStyle = 'rgba(56, 243, 255, 0.45)';
          ctx.beginPath();
          ctx.arc(rx, 28, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        if (this.compare && r.sb >= 0 && r.sb <= 60) {
          const rx = padL + (r.sb / 60) * trackW;
          ctx.fillStyle = 'rgba(244, 91, 255, 0.45)';
          ctx.beginPath();
          ctx.arc(rx, 54, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Agent A dot
      const xA = padL + (Math.max(0, Math.min(60, this.sa)) / 60) * trackW;
      ctx.fillStyle = '#38f3ff';
      ctx.beginPath();
      ctx.arc(xA, 28, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#031527';
      ctx.font = 'bold 10px sans-serif';
      ctx.fillText('A', xA, 31.5);

      // Agent B dot
      if (this.compare) {
        const xB = padL + (Math.max(0, Math.min(60, this.sb)) / 60) * trackW;
        ctx.fillStyle = '#f45bff';
        ctx.beginPath();
        ctx.arc(xB, 54, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillText('B', xB, 57.5);
      }
    }

    _renderGraph() {
      const ctx = this.graphCtx;
      const w = this.graphCanvas.width;
      const h = this.graphCanvas.height;
      ctx.clearRect(0, 0, w, h);

      const padL = 48;
      const padR = 20;
      const padT = 18;
      const padB = 34;
      const gw = w - padL - padR;
      const gh = h - padT - padB;

      const maxT = this.maxTime;
      const maxS = 60;

      const toX = t => padL + (t / maxT) * gw;
      const toY = s => padT + gh - (Math.max(0, Math.min(maxS, s)) / maxS) * gh;

      // Grid
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      ctx.font = '11px "Segoe UI", sans-serif';
      ctx.fillStyle = '#9eb3d6';

      for (let s = 0; s <= maxS; s += 10) {
        const y = toY(s);
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(w - padR, y);
        ctx.stroke();
        ctx.textAlign = 'right';
        ctx.fillText(`${s} m`, padL - 7, y + 4);
      }

      for (let t = 0; t <= maxT; t += 2) {
        const x = toX(t);
        ctx.beginPath();
        ctx.moveTo(x, padT);
        ctx.lineTo(x, padT + gh);
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillText(`${t} s`, x, h - 14);
      }

      // Axes
      ctx.strokeStyle = '#6f8ec2';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(padL, padT);
      ctx.lineTo(padL, padT + gh);
      ctx.lineTo(w - padR, padT + gh);
      ctx.stroke();

      // Axis labels
      ctx.fillStyle = '#cfe6ff';
      ctx.font = 'bold 11px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('S (m)', padL + 6, padT + 10);
      ctx.textAlign = 'right';
      ctx.fillText('t (s)', w - padR, padT + gh - 6);

      // Dashed theoretical lines (subtle preview)
      const drawTheoretical = (s0, v, color) => {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.25;
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        let started = false;
        for (let t = 0; t <= maxT; t += 0.2) {
          const s = s0 + v * t;
          if (s >= 0 && s <= maxS) {
            if (!started) { ctx.moveTo(toX(t), toY(s)); started = true; }
            else ctx.lineTo(toX(t), toY(s));
          }
        }
        ctx.stroke();
        ctx.restore();
      };
      drawTheoretical(this.s0a, this.va, '#38f3ff');
      if (this.compare) drawTheoretical(this.s0b, this.vb, '#f45bff');

      // Live plotted lines
      const drawLive = (key, color) => {
        if (this.history.length < 1) return;
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        let started = false;
        for (const pt of this.history) {
          const s = pt[key];
          if (s >= 0 && s <= maxS) {
            if (!started) { ctx.moveTo(toX(pt.t), toY(s)); started = true; }
            else ctx.lineTo(toX(pt.t), toY(s));
          }
        }
        ctx.stroke();
      };

      drawLive('sa', '#38f3ff');
      if (this.compare) drawLive('sb', '#f45bff');

      // Plotted 1-second data dots
      for (const r of this.records) {
        if (r.sa >= 0 && r.sa <= maxS) {
          ctx.fillStyle = '#38f3ff';
          ctx.beginPath();
          ctx.arc(toX(r.t), toY(r.sa), 4, 0, Math.PI * 2);
          ctx.fill();
        }
        if (this.compare && r.sb >= 0 && r.sb <= maxS) {
          ctx.fillStyle = '#f45bff';
          ctx.beginPath();
          ctx.arc(toX(r.t), toY(r.sb), 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Highlight intersection / meeting point
      const meet = this.getMeetingPoint();
      if (this.compare && meet && meet.t >= 0 && meet.t <= maxT && meet.s >= 0 && meet.s <= maxS) {
        const mx = toX(meet.t);
        const my = toY(meet.s);
        ctx.fillStyle = '#ffcb47';
        ctx.beginPath();
        ctx.arc(mx, my, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  }

  window.MRUGame.SpaceLab = SpaceLab;
})();

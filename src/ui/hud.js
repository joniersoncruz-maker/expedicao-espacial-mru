import { SIGNS_DATA, TRACKS_DATA, CHALLENGES_DATA, MRU_CHARACTERISTICS } from '../data/content.js';
import { WORLD_RADIUS, TRAIL_SEGMENTS, CRATERS } from '../world/terrain.js';
import {
  buildSubmissionPayload,
  submitResultDirectly,
  formatTimerClock,
  formatDuration
} from '../config/forms.js';

function fmtPt(num, decimals = 2) {
  return Number(num).toFixed(decimals).replace('.', ',');
}

export class GameHUD {
  constructor(callbacks) {
    this.cb = callbacks;
    this.currentChallenge = null;
    this.challengeState = {
      answeredCorrectly: false,
      solutionViewed: false,
      hadWrongAttempt: false
    };
    this.openModal = 'welcome';
    this.hasSubmitted = false;
    this.isSubmitting = false;

    this._cacheElements();
    this._populateStaticNotebook();
    this._bindEvents();
    this._observeTopHudHeight();
    this._updateMRUSimulator();
  }

  _observeTopHudHeight() {
    const topHud = document.getElementById('top-hud');
    if (!topHud) return;
    const syncOffset = () => {
      const rect = topHud.getBoundingClientRect();
      document.documentElement.style.setProperty('--hud-offset', `${Math.ceil(rect.bottom + 12)}px`);
    };
    syncOffset();
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(syncOffset).observe(topHud);
    }
    window.addEventListener('resize', syncOffset);
  }

  _syncTouchControlsState(visible) {
    this.el.virtualControls.classList.toggle('hidden', !visible);
    document.body.classList.toggle('touch-controls-open', visible);
    this.el.btnToggleTouch.classList.toggle('active', visible);
    this.el.btnToggleTouch.setAttribute('aria-pressed', String(visible));
  }

  _cacheElements() {
    this.el = {
      progressLabel: document.getElementById('progress-label'),
      progressFill: document.getElementById('progress-fill'),
      progressPercent: document.getElementById('progress-percent'),
      statScore: document.getElementById('stat-score'),
      statCorrect: document.getElementById('stat-correct'),
      statSigns: document.getElementById('stat-signs'),
      statTimerPill: document.getElementById('stat-timer-pill'),
      statTimer: document.getElementById('stat-timer'),
      btnNotebook: document.getElementById('btn-notebook'),
      btnInstructions: document.getElementById('btn-instructions'),
      btnOpenSubmit: document.getElementById('btn-open-submit'),
      btnToggleTouch: document.getElementById('btn-toggle-touch'),
      btnMute: document.getElementById('btn-mute'),
      virtualControls: document.getElementById('virtual-controls'),

      // Track banner
      trackBanner: document.getElementById('track-banner'),
      trackName: document.getElementById('track-name'),
      trackDistance: document.getElementById('track-distance'),
      trackTime: document.getElementById('track-time'),
      trackProgressFill: document.getElementById('track-progress-fill'),
      btnCancelTrack: document.getElementById('btn-cancel-track'),

      toastContainer: document.getElementById('toast-container'),

      // Sign card
      signCard: document.getElementById('sign-card'),
      signBadge: document.getElementById('sign-badge'),
      signTitle: document.getElementById('sign-title'),
      signFormula: document.getElementById('sign-formula'),
      signSummary: document.getElementById('sign-summary'),
      signBullets: document.getElementById('sign-bullets'),
      signExample: document.getElementById('sign-example'),
      btnCloseSign: document.getElementById('btn-close-sign'),
      btnSignOk: document.getElementById('btn-sign-ok'),
      btnSignNotebook: document.getElementById('btn-sign-notebook'),

      // Track result card
      trackResultCard: document.getElementById('track-result-card'),
      trackResTitle: document.getElementById('track-res-title'),
      resDs: document.getElementById('res-ds'),
      resDt: document.getElementById('res-dt'),
      resVmMs: document.getElementById('res-vm-ms'),
      resVmKmh: document.getElementById('res-vm-kmh'),
      resCalcDetail: document.getElementById('res-calc-detail'),
      resBenchmark: document.getElementById('res-benchmark'),
      btnCloseTrackRes: document.getElementById('btn-close-track-res'),
      btnTrackResOk: document.getElementById('btn-track-res-ok'),

      // Challenge modal
      chOverlay: document.getElementById('challenge-overlay'),
      chLevelBadge: document.getElementById('ch-level-badge'),
      chTitle: document.getElementById('ch-title'),
      chPointsBadge: document.getElementById('ch-points-badge'),
      chStory: document.getElementById('ch-story'),
      chDataChips: document.getElementById('ch-data-chips'),
      chGraphWrap: document.getElementById('ch-graph-wrap'),
      chGraphCanvas: document.getElementById('ch-graph-canvas'),
      chQuestion: document.getElementById('ch-question'),
      chOptions: document.getElementById('ch-options'),
      chHintBox: document.getElementById('ch-hint-box'),
      chHintText: document.getElementById('ch-hint-text'),
      chSolutionBox: document.getElementById('ch-solution-box'),
      chSolutionHeading: document.getElementById('ch-solution-heading'),
      chSolutionFormula: document.getElementById('ch-solution-formula'),
      chSolutionSteps: document.getElementById('ch-solution-steps'),
      chSolutionConclusion: document.getElementById('ch-solution-conclusion'),
      btnChRetry: document.getElementById('btn-ch-retry'),
      btnChShowSolution: document.getElementById('btn-ch-show-solution'),
      chLockNote: document.getElementById('ch-advance-lock-note'),
      btnChContinue: document.getElementById('btn-ch-continue'),

      // Notebook
      nbOverlay: document.getElementById('notebook-overlay'),
      btnCloseNotebook: document.getElementById('btn-close-notebook'),
      nbTabs: Array.from(document.querySelectorAll('.nb-tab')),
      nbPanels: {
        conceitos: document.getElementById('nb-panel-conceitos'),
        simulador: document.getElementById('nb-panel-simulador'),
        diario: document.getElementById('nb-panel-diario')
      },
      nbEverydayList: document.getElementById('nb-everyday-list'),
      simS0: document.getElementById('sim-s0'),
      simV: document.getElementById('sim-v'),
      simT: document.getElementById('sim-t'),
      simS0Val: document.getElementById('sim-s0-val'),
      simVVal: document.getElementById('sim-v-val'),
      simTVal: document.getElementById('sim-t-val'),
      simFormulaOut: document.getElementById('sim-formula-out'),
      simGraphCanvas: document.getElementById('sim-graph-canvas'),
      nbTracksLog: document.getElementById('nb-tracks-log'),
      nbChallengesLog: document.getElementById('nb-challenges-log'),
      nbSignsLog: document.getElementById('nb-signs-log'),

      // Welcome
      welcomeOverlay: document.getElementById('welcome-overlay'),
      studentForm: document.getElementById('student-id-form'),
      studentNameInput: document.getElementById('student-name'),
      studentClassInput: document.getElementById('student-class'),
      studentFormError: document.getElementById('student-form-error'),

      // Instructions
      instructionsOverlay: document.getElementById('instructions-overlay'),
      instStatusBanner: document.getElementById('inst-status-banner'),
      btnCloseInstructions: document.getElementById('btn-close-instructions'),
      btnInstOk: document.getElementById('btn-inst-ok'),

      // Submit modal
      submitOverlay: document.getElementById('submit-overlay'),
      btnCloseSubmit: document.getElementById('btn-close-submit'),
      subEditName: document.getElementById('sub-edit-name'),
      subEditClass: document.getElementById('sub-edit-class'),
      subScore: document.getElementById('sub-score'),
      subChallenges: document.getElementById('sub-challenges'),
      subExplore: document.getElementById('sub-explore'),
      subDuration: document.getElementById('sub-duration'),
      subDurationWindow: document.getElementById('sub-duration-window'),
      subVerifyCode: document.getElementById('sub-verify-code'),
      subSuccessBox: document.getElementById('sub-success-box'),
      subErrorBox: document.getElementById('sub-error-box'),
      subErrorText: document.getElementById('sub-error-text'),
      subUnconfiguredNote: document.getElementById('sub-unconfigured-note'),
      btnCopySummary: document.getElementById('btn-copy-summary'),
      btnLaunchForms: document.getElementById('btn-launch-forms'),

      // Victory
      victoryOverlay: document.getElementById('victory-overlay'),
      vicScore: document.getElementById('vic-score'),
      vicDuration: document.getElementById('vic-duration'),
      vicDurationWindow: document.getElementById('vic-duration-window'),
      vicCorrect: document.getElementById('vic-correct'),
      vicSigns: document.getElementById('vic-signs'),
      btnVictorySubmit: document.getElementById('btn-victory-submit'),
      btnVictoryNotebook: document.getElementById('btn-victory-notebook'),
      btnVictoryExplore: document.getElementById('btn-victory-explore'),

      minimapCanvas: document.getElementById('minimap-canvas')
    };

    this.minimapCtx = this.el.minimapCanvas.getContext('2d');
  }

  _populateStaticNotebook() {
    this.el.nbEverydayList.innerHTML = MRU_CHARACTERISTICS.map(
      (ex) => `
      <div class="everyday-card">
        <span class="ev-icon">${ex.icon}</span>
        <div>
          <div class="ev-name">${ex.label}</div>
          <div class="ev-val">${ex.ms} (${ex.kmh})</div>
        </div>
      </div>`
    ).join('');
  }

  _bindEvents() {
    try {
      const savedName = localStorage.getItem('mru_student_name');
      const savedClass = localStorage.getItem('mru_student_class');
      if (savedName) this.el.studentNameInput.value = savedName;
      if (savedClass) this.el.studentClassInput.value = savedClass;
    } catch {
      // ignora restrições de storage
    }

    this.el.studentForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const studentName = this.el.studentNameInput.value.trim();
      const studentClass = this.el.studentClassInput.value.trim();
      if (!studentName || !studentClass) {
        this.el.studentFormError.classList.remove('hidden');
        if (!studentName) this.el.studentNameInput.focus();
        else this.el.studentClassInput.focus();
        return;
      }
      this.el.studentFormError.classList.add('hidden');
      try {
        localStorage.setItem('mru_student_name', studentName);
        localStorage.setItem('mru_student_class', studentClass);
      } catch {
        // ignora
      }
      this.el.welcomeOverlay.classList.add('hidden');
      this.openModal = null;
      this.cb.onPauseChange(false);
      if (this.cb.onStartGame) this.cb.onStartGame({ studentName, studentClass });
    });

    // Instruções
    const closeInstructions = () => {
      this.el.instructionsOverlay.classList.add('hidden');
      if (this.openModal === 'instructions') {
        this.openModal = null;
        this.cb.onPauseChange(false);
      }
    };
    this.el.btnInstructions.addEventListener('click', () => {
      if (this.openModal === 'instructions') closeInstructions();
      else if (this.openModal === 'challenge' || this.openModal === 'welcome') {
        this.showToast('Conclua a tela atual primeiro para abrir as instruções!');
      } else {
        this.openInstructions();
      }
    });
    this.el.btnCloseInstructions.addEventListener('click', closeInstructions);
    this.el.btnInstOk.addEventListener('click', closeInstructions);

    // Envio silencioso
    this.el.btnOpenSubmit.addEventListener('click', () => {
      if (this.openModal === 'challenge' || this.openModal === 'welcome') {
        this.showToast('Conclua a tela atual antes de enviar o resultado!');
        return;
      }
      this.openSubmitModal();
    });

    const closeSubmit = () => {
      this.el.submitOverlay.classList.add('hidden');
      if (this.openModal === 'submit') {
        this.openModal = null;
        this.cb.onPauseChange(false);
      }
    };
    this.el.btnCloseSubmit.addEventListener('click', closeSubmit);

    const refreshSubmissionOnEdit = () => {
      if (this.cb.onStudentInfoUpdate) {
        this.cb.onStudentInfoUpdate({
          studentName: this.el.subEditName.value.trim() || 'Aluno(a)',
          studentClass: this.el.subEditClass.value.trim() || 'Sem turma'
        });
      }
      this._refreshSubmitModalValues();
    };
    this.el.subEditName.addEventListener('input', refreshSubmissionOnEdit);
    this.el.subEditClass.addEventListener('input', refreshSubmissionOnEdit);

    this.el.btnCopySummary.addEventListener('click', async () => {
      if (!this.latestPayload) return;
      try {
        await navigator.clipboard.writeText(this.latestPayload.plainSummary);
        this.showToast('📋 Comprovante e código verificador copiados!', true);
      } catch {
        this.showToast('Selecione e copie o código verificador exibido na tela.');
      }
    });

    this.el.btnLaunchForms.addEventListener('click', async () => {
      if (!this.latestPayload || this.isSubmitting || this.hasSubmitted) return;
      const snapshot = this.cb.getSubmissionData ? this.cb.getSubmissionData() : null;
      if (!snapshot || snapshot.completedCount < snapshot.totalChallenges) {
        this.showToast('🔒 Conclua todos os 9 desafios antes de registrar!');
        return;
      }
      if (!this.latestPayload.isConfigured) {
        this.showToast('⚠️ Configure o Google Forms em src/config/forms.js primeiro.');
        return;
      }

      const cleanName = this.el.subEditName.value.trim();
      const cleanClass = this.el.subEditClass.value.trim();
      if (!cleanName || !cleanClass) {
        this.showToast('Informe seu nome completo e turma antes de enviar!');
        return;
      }

      this.isSubmitting = true;
      this.el.subErrorBox.classList.add('hidden');
      this.el.btnLaunchForms.disabled = true;
      this.el.btnLaunchForms.textContent = '⏳ Registrando dados...';

      try {
        await submitResultDirectly(this.latestPayload);
        this.hasSubmitted = true;
        this.el.subEditName.disabled = true;
        this.el.subEditClass.disabled = true;
        this.el.subSuccessBox.classList.remove('hidden');
        this.el.btnLaunchForms.textContent = '✅ Dados Registrados';
        this.el.btnOpenSubmit.innerHTML = '<span>✅</span><span class="btn-label">Registrado</span>';
        this.showToast('✅ Dados registrados silenciosamente na planilha!', true);
      } catch {
        this.el.subErrorText.textContent =
          'Verifique sua conexão com a internet e tente novamente. Se precisar, use o botão "Copiar Comprovante".';
        this.el.subErrorBox.classList.remove('hidden');
        this.el.btnLaunchForms.disabled = false;
        this.el.btnLaunchForms.textContent = '📤 Tentar Enviar Novamente';
      } finally {
        this.isSubmitting = false;
      }
    });

    // Som e controles virtuais
    this.el.btnMute.addEventListener('click', () => {
      const muted = this.cb.onToggleMute();
      this.el.btnMute.textContent = muted ? '🔇' : '🔊';
    });

    this.el.btnToggleTouch.setAttribute('aria-pressed', 'false');
    this.el.btnToggleTouch.addEventListener('click', () => {
      const nextVisible = this.el.virtualControls.classList.contains('hidden');
      this._syncTouchControlsState(nextVisible);
    });

    // Caderno de Física
    this.el.btnNotebook.addEventListener('click', () => {
      if (this.openModal === 'notebook') this.closeNotebook();
      else if (this.openModal !== 'challenge' && this.openModal !== 'welcome') {
        this.openNotebook('conceitos');
      } else {
        this.showToast('Conclua ou visualize a explicação do desafio atual primeiro!');
      }
    });
    this.el.btnCloseNotebook.addEventListener('click', () => this.closeNotebook());

    this.el.nbTabs.forEach((tab) => {
      tab.addEventListener('click', () => this._switchNotebookTab(tab.dataset.tab));
    });

    // Simulador interativo MRU (S = S0 + v*t) no Caderno de Física
    [this.el.simS0, this.el.simV, this.el.simT].forEach((el) => {
      el.addEventListener('input', () => this._updateMRUSimulator());
    });

    // Placa informativa
    const closeSign = () => {
      this.el.signCard.classList.add('hidden');
      if (this.openModal === 'sign') {
        this.openModal = null;
        this.cb.onPauseChange(false);
      }
    };
    this.el.btnCloseSign.addEventListener('click', closeSign);
    this.el.btnSignOk.addEventListener('click', closeSign);
    this.el.btnSignNotebook.addEventListener('click', () => {
      closeSign();
      this.openNotebook('conceitos');
    });

    // Resultado pista cronometrada
    const closeTrackRes = () => {
      this.el.trackResultCard.classList.add('hidden');
      if (this.openModal === 'trackResult') {
        this.openModal = null;
        this.cb.onPauseChange(false);
      }
    };
    this.el.btnCloseTrackRes.addEventListener('click', closeTrackRes);
    this.el.btnTrackResOk.addEventListener('click', closeTrackRes);
    this.el.btnCancelTrack.addEventListener('click', () => {
      if (this.cb.onCancelTrack) this.cb.onCancelTrack();
    });

    // Modal de desafio
    this.el.btnChRetry.addEventListener('click', () => {
      if (this.currentChallenge) this._renderChallengeBody(this.currentChallenge);
    });
    this.el.btnChShowSolution.addEventListener('click', () => this._revealSolution(false));
    this.el.btnChContinue.addEventListener('click', () => {
      if (!this.challengeState.solutionViewed) return;
      this.el.chOverlay.classList.add('hidden');
      this.openModal = null;
      this.currentChallenge = null;
      this.cb.onPauseChange(false);
      if (this.cb.onChallengeClosed) this.cb.onChallengeClosed();
    });

    // Vitória
    this.el.btnVictorySubmit.addEventListener('click', () => {
      this.el.victoryOverlay.classList.add('hidden');
      this.openSubmitModal();
    });
    this.el.btnVictoryExplore.addEventListener('click', () => {
      this.el.victoryOverlay.classList.add('hidden');
      this.openModal = null;
      this.cb.onPauseChange(false);
    });
    this.el.btnVictoryNotebook.addEventListener('click', () => {
      this.el.victoryOverlay.classList.add('hidden');
      this.openNotebook('diario');
    });

    window.addEventListener('keydown', (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.code === 'KeyC' && this.openModal !== 'challenge' && this.openModal !== 'welcome') {
        if (this.openModal === 'notebook') this.closeNotebook();
        else this.openNotebook('conceitos');
      } else if (e.code === 'Escape') {
        if (this.openModal === 'sign') closeSign();
        else if (this.openModal === 'trackResult') closeTrackRes();
        else if (this.openModal === 'notebook') this.closeNotebook();
        else if (this.openModal === 'instructions') closeInstructions();
        else if (this.openModal === 'submit') closeSubmit();
        else if (this.openModal === 'victory') {
          this.el.victoryOverlay.classList.add('hidden');
          this.openModal = null;
          this.cb.onPauseChange(false);
        }
      }
    });
  }

  enableTouchControlsByDefault() {
    this._syncTouchControlsState(true);
  }

  showToast(message, isSuccess = false) {
    const div = document.createElement('div');
    div.className = 'toast' + (isSuccess ? ' success' : '');
    div.textContent = message;
    this.el.toastContainer.appendChild(div);
    setTimeout(() => {
      div.style.opacity = '0';
      div.style.transform = 'translateX(16px)';
      div.style.transition = 'all 0.25s ease';
      setTimeout(() => div.remove(), 260);
    }, 3400);
  }

  updateActivityTimer(elapsedSeconds, isFinished = false) {
    if (!this.el.statTimer) return;
    const formatted = formatTimerClock(elapsedSeconds);
    this.el.statTimer.textContent = isFinished ? `${formatted} ✓` : formatted;
    if (this.el.statTimerPill) {
      this.el.statTimerPill.classList.toggle('timer-finished', isFinished);
    }
  }

  updateStats({ score, correctCount, completedChallenges, readSigns, trackRuns }) {
    const totalCh = CHALLENGES_DATA.length;
    const doneCount = completedChallenges.size;
    const pct = Math.round((doneCount / totalCh) * 100);

    this.el.progressLabel.textContent = `Desafios: ${doneCount} / ${totalCh}`;
    this.el.progressFill.style.width = `${pct}%`;
    this.el.progressPercent.textContent = doneCount === totalCh ? '🏆 100%' : `${pct}%`;
    this.el.statScore.textContent = String(score);
    this.el.statCorrect.textContent = String(correctCount);
    this.el.statSigns.textContent = `${readSigns.size}/${SIGNS_DATA.length}`;

    const allCompleted = doneCount >= totalCh;
    this.el.btnOpenSubmit.classList.toggle('hidden', !allCompleted);

    if (allCompleted) {
      this.el.instStatusBanner.classList.add('complete');
      this.el.instStatusBanner.innerHTML =
        `✅ <strong>Todos os ${totalCh} desafios concluídos!</strong> O botão <strong>📤 Enviar</strong> já está liberado no topo da tela.`;
    } else {
      const remaining = totalCh - doneCount;
      this.el.instStatusBanner.classList.remove('complete');
      this.el.instStatusBanner.innerHTML =
        `🎯 Progresso atual: <strong>${doneCount} / ${totalCh} desafios</strong> — faltam <strong>${remaining}</strong> para liberar o envio ao professor!`;
    }

    this._renderNotebookLogs(completedChallenges, readSigns, trackRuns);
  }

  _renderNotebookLogs(completedChallenges, readSigns, trackRuns) {
    if (trackRuns.length === 0) {
      this.el.nbTracksLog.innerHTML =
        '<p class="empty-note">Passe pelos arcos de PARTIDA e CHEGADA nas pistas retilíneas de Marte para registrar medições!</p>';
    } else {
      this.el.nbTracksLog.innerHTML = trackRuns
        .slice()
        .reverse()
        .map(
          (r) => `
          <div class="log-item track">
            <div class="log-item-head">
              <span>⏱️ ${r.trackName}</span>
              <span>${fmtPt(r.vmMs, 2)} m/s (${fmtPt(r.vmKmh, 1)} km/h)</span>
            </div>
            <div class="log-item-sub">
              ΔS = ${r.distanceMeters} m • Δt = ${fmtPt(r.elapsedSec, 2)} s • Vm = <strong>${fmtPt(r.vmMs, 2)} m/s</strong>
            </div>
          </div>`
        )
        .join('');
    }

    const doneList = CHALLENGES_DATA.filter((c) => completedChallenges.has(c.id));
    if (doneList.length === 0) {
      this.el.nbChallengesLog.innerHTML =
        '<p class="empty-note">Explore as 9 placas de desafio espalhadas pelo planeta marciano!</p>';
    } else {
      this.el.nbChallengesLog.innerHTML = doneList
        .map(
          (c) => `
          <div class="log-item done">
            <div class="log-item-head">
              <span>✓ ${c.title}</span>
              <span>+${c.points} pts</span>
            </div>
            <div class="log-item-sub">
              <strong>${c.solution.formula}</strong> — ${c.solution.conclusion}
            </div>
          </div>`
        )
        .join('');
    }

    const signsList = SIGNS_DATA.filter((s) => readSigns.has(s.id));
    if (signsList.length === 0) {
      this.el.nbSignsLog.innerHTML =
        '<p class="empty-note">Aproxime-se das placas informativas espalhadas pelas trilhas marcianas.</p>';
    } else {
      this.el.nbSignsLog.innerHTML = signsList
        .map(
          (s) => `
          <div class="log-item">
            <div class="log-item-head">
              <span>📘 ${s.title}</span>
              <span>${s.shortLabel}</span>
            </div>
            <div class="log-item-sub">${s.summary}</div>
          </div>`
        )
        .join('');
    }
  }

  // ==================== SIMULADOR MRU (CADERNO DE FÍSICA) ====================
  _updateMRUSimulator() {
    const s0 = Number(this.el.simS0.value);
    const v = Number(this.el.simV.value);
    const t = Number(this.el.simT.value);
    const sFinal = s0 + v * t;

    this.el.simS0Val.textContent = `${s0} m`;
    this.el.simVVal.textContent = `${v >= 0 ? '+' : ''}${v} m/s`;
    this.el.simTVal.textContent = `${t} s`;

    const sign = v >= 0 ? '+' : '−';
    const tipo = v > 0 ? 'Progressivo' : v < 0 ? 'Retrógrado' : 'Repouso';
    this.el.simFormulaOut.innerHTML = `S(${t}) = ${s0} ${sign} ${Math.abs(v)} · ${t} = <strong>${sFinal} m</strong> <span>(${tipo})</span>`;

    // Desenha gráfico S x t ao vivo
    const canvas = this.el.simGraphCanvas;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const padL = 48, padR = 20, padT = 18, padB = 30;
    const gw = w - padL - padR;
    const gh = h - padT - padB;
    const maxT = 10;
    const minS = -20;
    const maxS = 100;

    const toX = (tv) => padL + (tv / maxT) * gw;
    const toY = (sv) => padT + gh - ((sv - minS) / (maxS - minS)) * gh;

    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 1;
    ctx.font = '11px "Segoe UI", sans-serif';
    ctx.fillStyle = '#94a3b8';

    for (let sv = minS; sv <= maxS; sv += 20) {
      const y = toY(sv);
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();
      ctx.textAlign = 'right';
      ctx.fillText(`${sv} m`, padL - 6, y + 4);
    }
    for (let tv = 0; tv <= maxT; tv += 2) {
      const x = toX(tv);
      ctx.beginPath();
      ctx.moveTo(x, padT);
      ctx.lineTo(x, padT + gh);
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillText(`${tv} s`, x, h - 10);
    }

    // Eixo S = 0
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, padT + gh);
    ctx.moveTo(padL, toY(0));
    ctx.lineTo(w - padR, toY(0));
    ctx.stroke();

    // Reta do MRU
    ctx.strokeStyle = v >= 0 ? '#38bdf8' : '#f472b6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(toX(0), toY(Math.max(minS, Math.min(maxS, s0))));
    const endS = s0 + v * maxT;
    ctx.lineTo(toX(maxT), toY(Math.max(minS, Math.min(maxS, endS))));
    ctx.stroke();

    // Ponto selecionado (t, S)
    const clampedS = Math.max(minS, Math.min(maxS, sFinal));
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(toX(t), toY(clampedS), 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = t > 7 ? 'right' : 'left';
    ctx.fillText(`(${t}s, ${sFinal}m)`, toX(t) + (t > 7 ? -8 : 8), toY(clampedS) - 8);
  }

  // ==================== PLACA INFORMATIVA ====================
  openSign(sign) {
    if (this.openModal === 'challenge' || this.openModal === 'welcome') return;
    this.el.trackResultCard.classList.add('hidden');
    this.el.signBadge.textContent = sign.badge;
    this.el.signTitle.textContent = sign.title;
    this.el.signFormula.textContent = sign.formula;
    this.el.signSummary.textContent = sign.summary;
    this.el.signBullets.innerHTML = sign.bullets.map((b) => `<li>${b}</li>`).join('');
    this.el.signExample.textContent = sign.example;

    this.el.signCard.classList.remove('hidden');
    this.openModal = 'sign';
    this.cb.onPauseChange(true);
  }

  // ==================== PISTA CRONOMETRADA ====================
  showTrackBanner(track) {
    this.el.trackName.textContent = track.name;
    this.el.trackDistance.textContent = `${track.distanceMeters} m`;
    this.el.trackTime.textContent = '0,00 s';
    this.el.trackProgressFill.style.width = '0%';
    this.el.trackBanner.classList.remove('hidden');
  }

  updateTrackBanner(elapsedSec, progressRatio) {
    this.el.trackTime.textContent = `${fmtPt(elapsedSec, 2)} s`;
    this.el.trackProgressFill.style.width = `${Math.max(0, Math.min(100, Math.round(progressRatio * 100)))}%`;
  }

  hideTrackBanner() {
    this.el.trackBanner.classList.add('hidden');
  }

  showTrackResult(runRecord) {
    this.el.signCard.classList.add('hidden');
    this.el.trackResTitle.textContent = runRecord.trackName;
    this.el.resDs.textContent = `${runRecord.distanceMeters} m`;
    this.el.resDt.textContent = `${fmtPt(runRecord.elapsedSec, 2)} s`;
    this.el.resVmMs.textContent = `${fmtPt(runRecord.vmMs, 2)} m/s`;
    this.el.resVmKmh.textContent = `${fmtPt(runRecord.vmKmh, 1)} km/h`;
    this.el.resCalcDetail.textContent = `Vm = ${runRecord.distanceMeters} m / ${fmtPt(runRecord.elapsedSec, 2)} s = ${fmtPt(runRecord.vmMs, 2)} m/s`;
    this.el.resBenchmark.textContent = runRecord.benchmarkNote;

    this.el.trackResultCard.classList.remove('hidden');
    this.openModal = 'trackResult';
    this.cb.onPauseChange(true);
  }

  // ==================== DESAFIO (9 PLACAS EM NÍVEL ÚNICO) ====================
  openChallenge(challenge, alreadyCompleted = false) {
    this.el.signCard.classList.add('hidden');
    this.el.trackResultCard.classList.add('hidden');
    this.currentChallenge = challenge;

    this.el.chLevelBadge.textContent = challenge.badgeLabel;
    this.el.chLevelBadge.className = 'level-chip level-1';
    this.el.chLevelBadge.style.background = challenge.color;
    this.el.chTitle.textContent = challenge.title;
    this.el.chPointsBadge.textContent = alreadyCompleted ? '✓ Concluído' : `+${challenge.points} pts`;
    this.el.chStory.textContent = challenge.story;

    this.el.chDataChips.innerHTML = challenge.givenData
      .map((d) => `<div class="data-chip">${d.label}: <strong>${d.value}</strong></div>`)
      .join('');
    this.el.chQuestion.textContent = challenge.question;

    if (challenge.graphConfig) {
      this.el.chGraphWrap.classList.remove('hidden');
      this._drawChallengeGraph(challenge.graphConfig);
    } else {
      this.el.chGraphWrap.classList.add('hidden');
    }

    this._renderChallengeBody(challenge);

    this.el.chOverlay.classList.remove('hidden');
    this.openModal = 'challenge';
    this.cb.onPauseChange(true);
  }

  _drawChallengeGraph(cfg) {
    const ctx = this.el.chGraphCanvas.getContext('2d');
    const w = this.el.chGraphCanvas.width;
    const h = this.el.chGraphCanvas.height;
    ctx.clearRect(0, 0, w, h);

    const padL = 52, padR = 24, padT = 20, padB = 34;
    const gw = w - padL - padR;
    const gh = h - padT - padB;
    const toX = (t) => padL + (t / cfg.maxT) * gw;
    const toY = (s) => padT + gh - (s / cfg.maxS) * gh;

    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.font = '12px "Segoe UI", sans-serif';
    ctx.fillStyle = '#cbd5e1';

    for (let s = 0; s <= cfg.maxS; s += 10) {
      const y = toY(s);
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
      ctx.textAlign = 'right'; ctx.fillText(`${s} m`, padL - 8, y + 4);
    }
    for (let t = 0; t <= cfg.maxT; t += 2) {
      const x = toX(t);
      ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, padT + gh); ctx.stroke();
      ctx.textAlign = 'center'; ctx.fillText(`${t} s`, x, h - 12);
    }

    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padL, padT); ctx.lineTo(padL, padT + gh); ctx.lineTo(w - padR, padT + gh);
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 12px "Segoe UI", sans-serif';
    ctx.textAlign = 'left'; ctx.fillText('Posição S (m)', padL + 6, padT + 10);
    ctx.textAlign = 'right'; ctx.fillText('Tempo t (s)', w - padR, padT + gh - 8);

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(toX(0), toY(cfg.s0));
    ctx.lineTo(toX(cfg.maxT), toY(cfg.s0 + cfg.v * cfg.maxT));
    ctx.stroke();

    cfg.highlightPoints.forEach((pt) => {
      const x = toX(pt.t);
      const y = toY(pt.s);
      ctx.fillStyle = '#34d399';
      ctx.beginPath(); ctx.arc(x, y, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = pt.t === 0 ? 'left' : 'center';
      ctx.fillText(`(${pt.t}s, ${pt.s}m)`, pt.t === 0 ? x + 8 : x, y - 10);
    });
  }

  _renderChallengeBody(challenge) {
    this.challengeState = {
      answeredCorrectly: false,
      solutionViewed: false,
      hadWrongAttempt: false
    };

    this.el.chHintBox.classList.add('hidden');
    this.el.chSolutionBox.classList.add('hidden');
    this.el.btnChRetry.classList.add('hidden');
    this.el.btnChShowSolution.classList.add('hidden');
    this.el.btnChContinue.disabled = true;
    this.el.chLockNote.classList.remove('hidden');
    this.el.chLockNote.textContent = 'Responda e visualize a explicação para avançar';

    this.el.chOptions.innerHTML = '';
    challenge.options.forEach((opt) => {
      const btn = document.createElement('button');
      btn.className = 'option-btn';
      btn.innerHTML = `<span class="option-letter">${opt.id}</span><span>${opt.text}</span>`;
      btn.addEventListener('click', () => this._handleOptionSelect(challenge, opt, btn));
      this.el.chOptions.appendChild(btn);
    });
  }

  _handleOptionSelect(challenge, opt, btnEl) {
    if (this.challengeState.answeredCorrectly) return;

    if (opt.id === challenge.correctId) {
      this.challengeState.answeredCorrectly = true;
      btnEl.classList.add('correct');
      Array.from(this.el.chOptions.children).forEach((b) => (b.disabled = true));
      this.el.chHintBox.classList.add('hidden');
      this.el.btnChShowSolution.classList.add('hidden');
      this.el.btnChRetry.classList.add('hidden');

      this.cb.onChallengeCorrect(challenge);
      this._revealSolution(true);
    } else {
      this.challengeState.hadWrongAttempt = true;
      btnEl.classList.remove('wrong');
      void btnEl.offsetWidth;
      btnEl.classList.add('wrong');
      btnEl.disabled = true;

      this.el.chHintText.textContent = challenge.hint;
      this.el.chHintBox.classList.remove('hidden');
      this.el.btnChRetry.classList.remove('hidden');
      this.el.btnChShowSolution.classList.remove('hidden');

      this.cb.onChallengeWrong(challenge);
    }
  }

  _revealSolution(wasCorrect) {
    const ch = this.currentChallenge;
    if (!ch) return;
    this.challengeState.solutionViewed = true;

    this.el.chSolutionHeading.textContent = wasCorrect
      ? '🎉 Muito bem! Resolução Comentada'
      : '📘 Resolução Comentada (você também pode tentar novamente!)';
    this.el.chSolutionFormula.textContent = ch.solution.formula;
    this.el.chSolutionSteps.innerHTML = ch.solution.steps.map((s) => `<li>${s}</li>`).join('');
    this.el.chSolutionConclusion.textContent = ch.solution.conclusion;
    this.el.chSolutionBox.classList.remove('hidden');

    this.el.btnChContinue.disabled = false;
    this.el.chLockNote.classList.add('hidden');
    this.el.btnChShowSolution.classList.add('hidden');
    this.el.btnChRetry.classList.toggle('hidden', wasCorrect);
  }

  // ==================== CADERNO, INSTRUÇÕES, ENVIO & VITÓRIA ====================
  openNotebook(tabName = 'conceitos') {
    this.el.instructionsOverlay.classList.add('hidden');
    this._switchNotebookTab(tabName);
    this.el.nbOverlay.classList.remove('hidden');
    this.openModal = 'notebook';
    this.cb.onPauseChange(true);
  }

  closeNotebook() {
    this.el.nbOverlay.classList.add('hidden');
    if (this.openModal === 'notebook') {
      this.openModal = null;
      this.cb.onPauseChange(false);
    }
  }

  _switchNotebookTab(tabName) {
    this.el.nbTabs.forEach((t) => t.classList.toggle('active', t.dataset.tab === tabName));
    Object.entries(this.el.nbPanels).forEach(([k, panel]) => {
      panel.classList.toggle('active', k === tabName);
    });
  }

  openInstructions() {
    this.el.signCard.classList.add('hidden');
    this.el.trackResultCard.classList.add('hidden');
    this.el.nbOverlay.classList.add('hidden');
    this.el.submitOverlay.classList.add('hidden');
    this.el.instructionsOverlay.classList.remove('hidden');
    this.openModal = 'instructions';
    this.cb.onPauseChange(true);
  }

  openSubmitModal() {
    if (!this.cb.getSubmissionData) return;
    const snapshot = this.cb.getSubmissionData();
    if (snapshot.completedCount < snapshot.totalChallenges) {
      const remaining = snapshot.totalChallenges - snapshot.completedCount;
      this.showToast(`🔒 Finalize todos os ${snapshot.totalChallenges} desafios antes de enviar! (Faltam ${remaining})`);
      return;
    }

    this.el.signCard.classList.add('hidden');
    this.el.trackResultCard.classList.add('hidden');
    this.el.nbOverlay.classList.add('hidden');
    this.el.instructionsOverlay.classList.add('hidden');

    this.el.subEditName.value = snapshot.studentName;
    this.el.subEditClass.value = snapshot.studentClass;
    this._refreshSubmitModalValues();

    this.el.submitOverlay.classList.remove('hidden');
    this.openModal = 'submit';
    this.cb.onPauseChange(true);
  }

  _refreshSubmitModalValues() {
    if (!this.cb.getSubmissionData) return;
    const data = this.cb.getSubmissionData();
    const payload = buildSubmissionPayload(data);
    this.latestPayload = payload;

    this.el.subScore.textContent = `${payload.score} pts`;
    this.el.subChallenges.textContent = payload.challengesText;
    this.el.subExplore.textContent = `${data.readSignsCount}/${data.totalSigns} placas • ${data.trackRunsCount} pistas`;
    this.el.subDuration.textContent = payload.durationText;
    if (this.el.subDurationWindow) {
      this.el.subDurationWindow.textContent = payload.durationWindowText;
    }
    this.el.subVerifyCode.textContent = payload.verificationCode;

    this.el.subUnconfiguredNote.classList.toggle('hidden', payload.isConfigured);
    this.el.btnLaunchForms.disabled = !payload.isConfigured || this.hasSubmitted || this.isSubmitting;
    if (this.hasSubmitted) {
      this.el.subSuccessBox.classList.remove('hidden');
      this.el.btnLaunchForms.textContent = '✅ Dados Registrados';
    }
  }

  showVictory({ score, correctCount, readSignsCount, trackRunsCount, durationSeconds, startedClock, finishedClock }) {
    this.el.vicScore.textContent = `${score} pts`;
    this.el.vicDuration.textContent = formatDuration(durationSeconds || 0);
    if (this.el.vicDurationWindow) {
      this.el.vicDurationWindow.textContent =
        startedClock && finishedClock ? `${startedClock} → ${finishedClock}` : '';
    }
    this.el.vicCorrect.textContent = `${correctCount} / ${CHALLENGES_DATA.length}`;
    this.el.vicSigns.textContent = `${readSignsCount}/${SIGNS_DATA.length} placas • ${trackRunsCount} pistas`;
    this.el.victoryOverlay.classList.remove('hidden');
    this.openModal = 'victory';
    this.cb.onPauseChange(true);
  }

  // ==================== MINI-MAPA DE MARTE ====================
  updateMinimap(alienPos, alienYaw, state) {
    const ctx = this.minimapCtx;
    const w = this.el.minimapCanvas.width;
    const h = this.el.minimapCanvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const scale = (w * 0.44) / WORLD_RADIUS;
    const toMap = (x, z) => [cx + x * scale, cy + z * scale];

    ctx.clearRect(0, 0, w, h);

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, w * 0.48, 0, Math.PI * 2);
    ctx.fillStyle = '#5c261c';
    ctx.fill();
    ctx.clip();

    // Crateras marcianas no mini-mapa
    for (const cr of CRATERS) {
      const [mx, my] = toMap(cr.x, cr.z);
      ctx.fillStyle = 'rgba(42, 14, 10, 0.55)';
      ctx.beginPath();
      ctx.arc(mx, my, cr.r * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    // Trilhas arenosas
    ctx.strokeStyle = 'rgba(235, 166, 110, 0.6)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const poly of TRAIL_SEGMENTS) {
      ctx.beginPath();
      poly.forEach((pt, idx) => {
        const [mx, my] = toMap(pt.x, pt.z);
        if (idx === 0) ctx.moveTo(mx, my);
        else ctx.lineTo(mx, my);
      });
      ctx.stroke();
    }

    // Placas informativas (azul / verde se lida)
    for (const sign of SIGNS_DATA) {
      const [mx, my] = toMap(sign.position.x, sign.position.z);
      ctx.fillStyle = state.readSigns.has(sign.id) ? '#10b981' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(mx, my, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pistas cronometradas
    for (const tr of TRACKS_DATA) {
      const [sx, sy] = toMap(tr.start.x, tr.start.z);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(sx - 2.5, sy - 2.5, 5, 5);
    }

    // 9 Placas de Desafio (dourado quando concluído!)
    for (const ch of CHALLENGES_DATA) {
      const [mx, my] = toMap(ch.position.x, ch.position.z);
      const done = state.completedChallenges.has(ch.id);
      ctx.fillStyle = done ? '#fbbf24' : ch.color;
      ctx.beginPath();
      ctx.arc(mx, my, done ? 4.0 : 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Seta do Extraterrestre
    const [ax, ay] = toMap(alienPos.x, alienPos.z);
    ctx.translate(ax, ay);
    ctx.rotate(-alienYaw + Math.PI);
    ctx.fillStyle = '#34f5a5';
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.lineTo(4.5, 5);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(-4.5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.restore();

    ctx.beginPath();
    ctx.arc(cx, cy, w * 0.48, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 190, 140, 0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

import {
  SIGNS_DATA,
  CONVEYOR_STATIONS_DATA,
  CONVEYOR_SPEED_OPTIONS,
  CHALLENGES_DATA,
  MRU_CHARACTERISTICS
} from '../data/content.js';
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

    // Estado da Estação de Esteira Horizontal
    this.conveyorState = {
      station: null,
      s0: 0,
      speed: 4,
      running: false,
      rafId: null,
      currentPos: 0,
      currentTime: 0,
      beltOffset: 0,
      fallTime: 0,
      falling: false,
      outcome: null // 'exact' | 'short' | 'fell' | null
    };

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

      // Conveyor-Belt Station modal
      conveyorOverlay: document.getElementById('conveyor-overlay'),
      convTitle: document.getElementById('conv-title'),
      convPointsBadge: document.getElementById('conv-points-badge'),
      convDesc: document.getElementById('conv-desc'),
      convLengthVal: document.getElementById('conv-length-val'),
      convDurationVal: document.getElementById('conv-duration-val'),
      convLivePos: document.getElementById('conv-live-pos'),
      convLiveTime: document.getElementById('conv-live-time'),
      convLiveVel: document.getElementById('conv-live-vel'),
      conveyorCanvas: document.getElementById('conveyor-canvas'),
      convPosButtons: document.getElementById('conv-pos-buttons'),
      convSpeedButtons: document.getElementById('conv-speed-buttons'),
      convResultBox: document.getElementById('conv-result-box'),
      convResultTitle: document.getElementById('conv-result-title'),
      convResultFormula: document.getElementById('conv-result-formula'),
      convResultText: document.getElementById('conv-result-text'),
      btnCloseConveyor: document.getElementById('btn-close-conveyor'),
      btnConvReset: document.getElementById('btn-conv-reset'),
      btnConvRun: document.getElementById('btn-conv-run'),
      btnConvClose: document.getElementById('btn-conv-close'),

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

    // Estação de Esteira Horizontal
    const closeConveyor = () => this.closeConveyorStation();
    this.el.btnCloseConveyor.addEventListener('click', closeConveyor);
    this.el.btnConvClose.addEventListener('click', closeConveyor);
    this.el.btnConvReset.addEventListener('click', () => this._resetConveyorRun());
    this.el.btnConvRun.addEventListener('click', () => this._startConveyorRun());

    // Permite clicar diretamente nas marcações da esteira no canvas para posicionar o bloco
    this.el.conveyorCanvas.addEventListener('click', (e) => {
      const st = this.conveyorState;
      if (!st.station || st.running) return;
      const rect = this.el.conveyorCanvas.getBoundingClientRect();
      const clickX = ((e.clientX - rect.left) / rect.width) * this.el.conveyorCanvas.width;
      const beltLeft = 44;
      const beltW = 500;
      const ratio = Math.max(0, Math.min(1, (clickX - beltLeft) / beltW));
      const rawMeters = ratio * st.station.lengthMeters;
      const step = st.station.stepMeters;
      const maxS0 = st.station.lengthMeters - step;
      const snapped = Math.max(0, Math.min(maxS0, Math.round(rawMeters / step) * step));
      this._selectConveyorS0(snapped);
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
        else if (this.openModal === 'conveyor') closeConveyor();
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

  updateStats({ score, correctCount, completedChallenges, readSigns, stationRuns }) {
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

    this._renderNotebookLogs(completedChallenges, readSigns, stationRuns || []);
  }

  _renderNotebookLogs(completedChallenges, readSigns, stationRuns) {
    if (stationRuns.length === 0) {
      this.el.nbTracksLog.innerHTML =
        '<p class="empty-note">Aproxime-se das 3 estações de esteira horizontal no planeta para posicionar o bloco, escolher a velocidade e registrar seus experimentos!</p>';
    } else {
      this.el.nbTracksLog.innerHTML = stationRuns
        .slice()
        .reverse()
        .map((r) => {
          const badge =
            r.outcome === 'exact'
              ? r.earnedPoints > 0
                ? `✅ Chegada exata (+${r.earnedPoints} pts)`
                : '✅ Chegada exata (Modo Treino)'
              : r.isTraining
                ? r.outcome === 'fell'
                  ? '💥 Caiu (Modo Treino)'
                  : '⚠️ Parou antes (Modo Treino)'
                : r.outcome === 'fell'
                  ? `💥 Caiu (valendo +${r.remainingReward} pts)`
                  : `⚠️ Parou antes (valendo +${r.remainingReward} pts)`;
          return `
          <div class="log-item ${r.outcome === 'exact' ? 'done' : 'track'}">
            <div class="log-item-head">
              <span>⚙️ ${r.stationName} (${r.lengthMeters} m)</span>
              <span>${badge}</span>
            </div>
            <div class="log-item-sub">
              S = S₀ + v · t = ${r.s0} + ${r.speed} · ${r.durationSeconds} = <strong>${r.finalPos} m</strong> (Meta: ${r.lengthMeters} m)
            </div>
          </div>`;
        })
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
    if (this.openModal === 'challenge' || this.openModal === 'welcome' || this.openModal === 'conveyor') return;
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

  // ==================== ESTAÇÃO PRÁTICA: ESTEIRA HORIZONTAL (MRU) ====================
  openConveyorStation(station, alreadyCompleted = false, availableReward = station.rewardPoints) {
    if (this.openModal === 'challenge' || this.openModal === 'welcome') return;
    this.el.signCard.classList.add('hidden');
    this.el.nbOverlay.classList.add('hidden');
    this.el.instructionsOverlay.classList.add('hidden');

    if (this.conveyorState.rafId) {
      cancelAnimationFrame(this.conveyorState.rafId);
      this.conveyorState.rafId = null;
    }

    this.conveyorState = {
      station,
      alreadyCompleted,
      availableReward,
      s0: 0,
      speed: 4,
      running: false,
      rafId: null,
      currentPos: 0,
      currentTime: 0,
      beltOffset: 0,
      fallTime: 0,
      falling: false,
      outcome: null
    };

    this.el.convTitle.textContent = station.name;
    this.el.convPointsBadge.textContent = alreadyCompleted
      ? '✓ Concluída (Modo Treino)'
      : `Valendo +${availableReward} pts (−${station.penaltyPoints}/erro)`;
    this.el.convDesc.textContent = station.description;
    this.el.convLengthVal.textContent = `${station.lengthMeters} m`;
    this.el.convDurationVal.textContent = `${station.durationSeconds} s`;

    // Render Etapa 2: botões de posição inicial (0 m até L - 10 m, de 10 em 10 m)
    this.el.convPosButtons.innerHTML = '';
    for (let pos = 0; pos <= station.lengthMeters - station.stepMeters; pos += station.stepMeters) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'conv-pos-btn' + (pos === 0 ? ' active' : '');
      btn.textContent = `${pos} m`;
      btn.dataset.pos = String(pos);
      btn.addEventListener('click', () => this._selectConveyorS0(pos));
      this.el.convPosButtons.appendChild(btn);
    }

    // Render Etapa 3: 3 opções de velocidade (Lenta 2 m/s, Média 4 m/s, Rápida 8 m/s)
    this.el.convSpeedButtons.innerHTML = '';
    CONVEYOR_SPEED_OPTIONS.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'conv-speed-btn' + (opt.speed === 4 ? ' active' : '');
      btn.dataset.speed = String(opt.speed);
      btn.innerHTML = `<span class="spd-icon">${opt.icon}</span> <span class="spd-name">${opt.label}</span> <span class="spd-val">${opt.speed} m/s</span>`;
      btn.addEventListener('click', () => this._selectConveyorSpeed(opt.speed));
      this.el.convSpeedButtons.appendChild(btn);
    });

    this._resetConveyorRun();
    this.el.conveyorOverlay.classList.remove('hidden');
    this.openModal = 'conveyor';
    this.cb.onPauseChange(true);
  }

  closeConveyorStation() {
    if (this.conveyorState.rafId) {
      cancelAnimationFrame(this.conveyorState.rafId);
      this.conveyorState.rafId = null;
    }
    this.conveyorState.running = false;
    this.el.conveyorOverlay.classList.add('hidden');
    if (this.openModal === 'conveyor') {
      this.openModal = null;
      this.cb.onPauseChange(false);
    }
  }

  _selectConveyorS0(pos) {
    const st = this.conveyorState;
    if (!st.station || st.running) return;
    st.s0 = pos;
    st.currentPos = pos;
    st.currentTime = 0;
    st.falling = false;
    st.fallTime = 0;
    st.outcome = null;
    this.el.convResultBox.classList.add('hidden');
    this.el.btnConvRun.disabled = false;

    this.el.convPosButtons.querySelectorAll('.conv-pos-btn').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.pos) === pos);
    });
    this._updateConveyorReadouts();
    this._drawConveyorCanvas();
  }

  _selectConveyorSpeed(spd) {
    const st = this.conveyorState;
    if (!st.station || st.running) return;
    st.speed = spd;
    st.currentPos = st.s0;
    st.currentTime = 0;
    st.falling = false;
    st.fallTime = 0;
    st.outcome = null;
    this.el.convResultBox.classList.add('hidden');
    this.el.btnConvRun.disabled = false;

    this.el.convSpeedButtons.querySelectorAll('.conv-speed-btn').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.speed) === spd);
    });
    this._updateConveyorReadouts();
    this._drawConveyorCanvas();
  }

  _resetConveyorRun() {
    const st = this.conveyorState;
    if (!st.station) return;
    if (st.rafId) {
      cancelAnimationFrame(st.rafId);
      st.rafId = null;
    }
    st.running = false;
    st.currentPos = st.s0;
    st.currentTime = 0;
    st.falling = false;
    st.fallTime = 0;
    st.outcome = null;

    this.el.convResultBox.classList.add('hidden');
    this.el.btnConvRun.disabled = false;
    this.el.btnConvRun.textContent = '▶ Ligar Esteira!';
    this._setConveyorInputsDisabled(false);
    this._updateConveyorReadouts();
    this._drawConveyorCanvas();
  }

  _setConveyorInputsDisabled(disabled) {
    this.el.convPosButtons.querySelectorAll('button').forEach((b) => (b.disabled = disabled));
    this.el.convSpeedButtons.querySelectorAll('button').forEach((b) => (b.disabled = disabled));
  }

  _startConveyorRun() {
    const st = this.conveyorState;
    if (!st.station || st.running) return;

    st.running = true;
    st.currentPos = st.s0;
    st.currentTime = 0;
    st.falling = false;
    st.fallTime = 0;
    st.outcome = null;
    this.el.convResultBox.classList.add('hidden');
    this.el.btnConvRun.disabled = true;
    this.el.btnConvRun.textContent = '⚙️ Esteira em movimento...';
    this._setConveyorInputsDisabled(true);

    if (this.cb.onConveyorStart) this.cb.onConveyorStart();

    const station = st.station;
    const totalSimTime = station.durationSeconds;
    const finalPos = st.s0 + st.speed * totalSimTime;
    const willFall = finalPos > station.lengthMeters + 0.001;
    const timeToEdge = willFall ? (station.lengthMeters - st.s0) / st.speed : totalSimTime;

    // Animação fluida (~2,8 s para percorrer o tempo da esteira em ritmo agradável)
    const simTimePerRealSec = totalSimTime / 2.8;
    let lastTs = performance.now();

    const step = (now) => {
      const realDt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (!st.falling) {
        st.currentTime = Math.min(totalSimTime, st.currentTime + realDt * simTimePerRealSec);
        st.currentPos = st.s0 + st.speed * st.currentTime;
        st.beltOffset = (st.beltOffset + realDt * st.speed * 26) % 28;

        if (willFall && st.currentTime >= timeToEdge) {
          st.falling = true;
          st.fallTime = 0;
          st.currentPos = station.lengthMeters;
        } else if (!willFall && st.currentTime >= totalSimTime) {
          st.currentTime = totalSimTime;
          st.currentPos = finalPos;
          this._finishConveyorRun(finalPos);
          return;
        }
      } else {
        st.fallTime += realDt;
        st.beltOffset = (st.beltOffset + realDt * st.speed * 26) % 28;
        if (st.fallTime >= 0.85) {
          st.currentTime = totalSimTime;
          this._finishConveyorRun(finalPos);
          return;
        }
      }

      this._updateConveyorReadouts();
      this._drawConveyorCanvas();
      st.rafId = requestAnimationFrame(step);
    };

    st.rafId = requestAnimationFrame(step);
  }

  _finishConveyorRun(finalPos) {
    const st = this.conveyorState;
    const station = st.station;
    st.running = false;
    st.rafId = null;

    const L = station.lengthMeters;
    let outcome = 'exact';
    if (Math.abs(finalPos - L) < 0.01) outcome = 'exact';
    else if (finalPos < L) outcome = 'short';
    else outcome = 'fell';

    st.outcome = outcome;
    this._updateConveyorReadouts();
    this._drawConveyorCanvas();
    this._setConveyorInputsDisabled(false);
    this.el.btnConvRun.disabled = false;
    this.el.btnConvRun.textContent = outcome === 'exact' ? '▶ Testar Outra Combinação' : '▶ Tentar Novamente';

    let res = { isTraining: st.alreadyCompleted, earnedPoints: 0, rewardLost: 0, remainingReward: st.availableReward };
    if (this.cb.onConveyorOutcome) {
      res = this.cb.onConveyorOutcome({
        station,
        s0: st.s0,
        speed: st.speed,
        durationSeconds: station.durationSeconds,
        finalPos,
        outcome
      });
    }

    if (outcome === 'exact') {
      st.alreadyCompleted = true;
      st.availableReward = 0;
      this.el.convPointsBadge.textContent = '✓ Concluída (Modo Treino)';
    } else if (!res.isTraining) {
      st.availableReward = res.remainingReward;
      this.el.convPointsBadge.textContent = `Valendo +${res.remainingReward} pts (−${station.penaltyPoints}/erro)`;
    }

    // Exibe feedback detalhado
    this.el.convResultBox.classList.remove('hidden', 'solution-box', 'hint-box', 'error-box');
    this.el.convResultFormula.textContent = `S = S₀ + v · t  =  ${st.s0} + ${st.speed} · ${station.durationSeconds}  =  ${finalPos} m   (Final da esteira: ${L} m)`;

    if (outcome === 'exact') {
      this.el.convResultBox.classList.add('solution-box');
      this.el.convResultTitle.textContent =
        res.earnedPoints > 0
          ? `🎉 Chegada Exata! Você ganhou +${res.earnedPoints} pontos!`
          : '🎉 Chegada Exata! (Modo Treino — estação já concluída)';
      this.el.convResultText.textContent =
        `Excelente cálculo! Saindo de S₀ = ${st.s0} m com velocidade constante v = ${st.speed} m/s durante ${station.durationSeconds} s, o bloco parou exatamente na linha de chegada (${L} m) sem cair! Experimento registrado no Caderno de Física.`;
    } else if (outcome === 'short') {
      const missing = L - finalPos;
      this.el.convResultBox.classList.add('hint-box');
      const penaltyNote = res.isTraining
        ? 'Modo Treino — nenhum ponto perdido.'
        : res.rewardLost > 0
          ? `Recompensa desta estação reduzida em −${res.rewardLost} pts (agora vale +${res.remainingReward} pts).`
          : `Recompensa mínima atingida (agora vale +${res.remainingReward} pts).`;
      this.el.convResultTitle.textContent = `⚠️ Parou antes do final! ${penaltyNote}`;
      this.el.convResultText.textContent =
        `O bloco parou na marca de ${finalPos} m — faltaram ${missing} m para alcançar a linha de chegada (${L} m). Dica: experimente avançar a posição inicial S₀ ou escolher uma velocidade maior!`;
    } else {
      const excess = finalPos - L;
      this.el.convResultBox.classList.add('error-box');
      const penaltyNote = res.isTraining
        ? 'Modo Treino — nenhum ponto perdido.'
        : res.rewardLost > 0
          ? `Recompensa desta estação reduzida em −${res.rewardLost} pts (agora vale +${res.remainingReward} pts).`
          : `Recompensa mínima atingida (agora vale +${res.remainingReward} pts).`;
      this.el.convResultTitle.textContent = `💥 O bloco ultrapassou o final e caiu da esteira! ${penaltyNote}`;
      this.el.convResultText.textContent =
        `Com S₀ = ${st.s0} m e v = ${st.speed} m/s em ${station.durationSeconds} s, o bloco alcançaria ${finalPos} m (ultrapassando os ${L} m em ${excess} m) e caiu da esteira! Dica: recue S₀ ou escolha uma velocidade menor.`;
    }
  }

  _updateConveyorReadouts() {
    const st = this.conveyorState;
    if (!st.station) return;
    const posStr = st.falling ? `> ${st.station.lengthMeters} m (Caiu!)` : `${fmtPt(st.currentPos, 1)} m`;
    this.el.convLivePos.textContent = posStr;
    this.el.convLiveTime.textContent = `${fmtPt(st.currentTime, 1)} s / ${fmtPt(st.station.durationSeconds, 1)} s`;
    this.el.convLiveVel.textContent = `${st.speed} m/s`;
  }

  _drawConveyorCanvas() {
    const st = this.conveyorState;
    if (!st.station) return;
    const canvas = this.el.conveyorCanvas;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const L = st.station.lengthMeters;
    const step = st.station.stepMeters;
    const beltLeft = 44;
    const beltRight = 544;
    const beltW = beltRight - beltLeft;
    const beltY = 112;
    const beltH = 26;

    // Fundo espacial sutil + zona de queda à direita
    ctx.fillStyle = '#091224';
    ctx.fillRect(0, 0, w, h);

    // Zona de queda (após o final da esteira)
    ctx.fillStyle = 'rgba(244, 63, 94, 0.1)';
    ctx.fillRect(beltRight, 24, w - beltRight - 8, h - 34);
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.45)';
    ctx.setLineDash([5, 5]);
    ctx.strokeRect(beltRight, 24, w - beltRight - 8, h - 34);
    ctx.setLineDash([]);
    ctx.fillStyle = '#fda4af';
    ctx.font = 'bold 11px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ZONA DE', beltRight + (w - beltRight - 8) / 2, 54);
    ctx.fillText('QUEDA!', beltRight + (w - beltRight - 8) / 2, 68);

    // Suportes da esteira
    ctx.fillStyle = '#334155';
    ctx.fillRect(beltLeft + 12, beltY + beltH, 12, 46);
    ctx.fillRect(beltRight - 24, beltY + beltH, 12, 46);

    // Corpo da esteira horizontal
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(beltLeft, beltY, beltW, beltH);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(beltLeft, beltY, beltW, beltH);

    // Gomos móveis da esteira (animam com velocidade v!)
    ctx.save();
    ctx.beginPath();
    ctx.rect(beltLeft + 2, beltY + 2, beltW - 4, beltH - 4);
    ctx.clip();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.32)';
    ctx.lineWidth = 2;
    for (let x = beltLeft - 28 + st.beltOffset; x < beltRight + 28; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, beltY + 3);
      ctx.lineTo(x + 8, beltY + beltH / 2);
      ctx.lineTo(x, beltY + beltH - 3);
      ctx.stroke();
    }
    ctx.restore();

    // Roletes inferiores
    const rollerCount = 7;
    for (let i = 0; i < rollerCount; i++) {
      const rx = beltLeft + 14 + (i / (rollerCount - 1)) * (beltW - 28);
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(rx, beltY + beltH + 6, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Marcações numéricas (0 m até L, de 10 em 10 m)
    ctx.font = 'bold 11px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    for (let m = 0; m <= L; m += step) {
      const mx = beltLeft + (m / L) * beltW;
      ctx.strokeStyle = m === L ? '#fbbf24' : 'rgba(255,255,255,0.5)';
      ctx.lineWidth = m === L ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(mx, beltY - 6);
      ctx.lineTo(mx, beltY + 6);
      ctx.stroke();

      ctx.fillStyle = m === L ? '#fde68a' : m === st.s0 ? '#34d399' : '#cbd5e1';
      ctx.fillText(`${m}`, mx, beltY + beltH + 30);
    }
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px "Segoe UI", sans-serif';
    ctx.fillText('(metros)', beltLeft + beltW / 2, beltY + beltH + 45);

    // Linha de Chegada no final da esteira (posição L)
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(beltRight, 34);
    ctx.lineTo(beltRight, beltY);
    ctx.stroke();

    // Bandeira quadriculada de chegada
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#0f172a';
        ctx.fillRect(beltRight - 24 + c * 8, 34 + r * 8, 8, 8);
      }
    }
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 11px "Segoe UI", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`CHEGADA (${L} m)`, beltRight - 4, 24);

    // Bloco retangular!
    const blockW = 34;
    const blockH = 26;
    let bx = beltLeft + (Math.min(L, st.currentPos) / L) * beltW;
    let by = beltY - blockH / 2 - 2;
    let rot = 0;

    if (st.falling) {
      // Queda parabólica fora da esteira!
      const ft = st.fallTime;
      bx = beltRight + ft * (28 + st.speed * 7);
      by = beltY - blockH / 2 - 2 + 0.5 * 360 * ft * ft;
      rot = ft * 2.6;
    }

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(rot);

    const blockColor =
      st.outcome === 'exact'
        ? '#10b981'
        : st.outcome === 'fell'
          ? '#f43f5e'
          : st.outcome === 'short'
            ? '#f59e0b'
            : '#38bdf8';

    ctx.fillStyle = blockColor;
    ctx.fillRect(-blockW / 2, -blockH / 2, blockW, blockH);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(-blockW / 2, -blockH / 2, blockW, blockH);

    // Etiqueta S0 / seta de direção no bloco
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 11px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BLOCO', 0, 1);
    ctx.restore();

    // Seta de distância faltante se parou antes
    if (st.outcome === 'short') {
      const gapStart = bx + blockW / 2 + 4;
      if (beltRight - gapStart > 16) {
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(gapStart, beltY - 14);
        ctx.lineTo(beltRight - 4, beltY - 14);
        ctx.stroke();
        ctx.fillStyle = '#fde68a';
        ctx.font = 'bold 11px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`Faltaram ${L - st.currentPos} m`, (gapStart + beltRight) / 2, beltY - 22);
      }
    }
  }

  // ==================== DESAFIO (9 PLACAS EM NÍVEL ÚNICO) ====================
  openChallenge(challenge, alreadyCompleted = false) {
    this.el.signCard.classList.add('hidden');
    this.el.conveyorOverlay.classList.add('hidden');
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
    this.el.conveyorOverlay.classList.add('hidden');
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
    this.el.conveyorOverlay.classList.add('hidden');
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
    this.el.subExplore.textContent = `${data.readSignsCount}/${data.totalSigns} placas • ${data.completedStationsCount}/${data.totalStations} esteiras`;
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

  showVictory({
    score,
    correctCount,
    readSignsCount,
    completedStationsCount,
    durationSeconds,
    startedClock,
    finishedClock
  }) {
    this.el.vicScore.textContent = `${score} pts`;
    this.el.vicDuration.textContent = formatDuration(durationSeconds || 0);
    if (this.el.vicDurationWindow) {
      this.el.vicDurationWindow.textContent =
        startedClock && finishedClock ? `${startedClock} → ${finishedClock}` : '';
    }
    this.el.vicCorrect.textContent = `${correctCount} / ${CHALLENGES_DATA.length}`;
    this.el.vicSigns.textContent = `${readSignsCount}/${SIGNS_DATA.length} placas • ${completedStationsCount}/${CONVEYOR_STATIONS_DATA.length} esteiras`;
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

    // 3 Estações de Esteira Horizontal (quadrado laranja / verde se concluída)
    for (const st of CONVEYOR_STATIONS_DATA) {
      const [sx, sy] = toMap(st.position.x, st.position.z);
      ctx.fillStyle = state.completedStations.has(st.id) ? '#10b981' : '#f59e0b';
      ctx.fillRect(sx - 3.5, sy - 3.5, 7, 7);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.strokeRect(sx - 3.5, sy - 3.5, 7, 7);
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

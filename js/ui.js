(function () {
  window.MRUGame = window.MRUGame || {};

  class UIController {
    constructor(callbacks) {
      this.cb = callbacks;
      this.score = 0;
      this.correctCount = 0;
      this.attemptCount = 0;
      this.wrongAttempts = 0;
      this.discoveredPlaques = new Set();
      this.completedChallenges = new Set();
      this.activeChallenge = null;
      this.toastTimeout = null;
      this.infoTimeout = null;
      this.hasSubmitted = false;
      this.isSubmitting = false;
      this.victoryShown = false;
      this.pendingVictory = false;
      this.latestPayload = null;

      this._bindElements();
      this._bindEvents();
      this._drawNotebookDemoGraph();
      this.updateProgressUI();
    }

    _bindElements() {
      this.splash = document.getElementById('splash-screen');
      this.hud = document.getElementById('hud');

      // Top HUD
      this.elZone = document.getElementById('hud-zone-name');
      this.elProgressLabel = document.getElementById('hud-progress-label');
      this.elProgressPct = document.getElementById('hud-progress-pct');
      this.elProgressFill = document.getElementById('hud-progress-fill');
      this.elScore = document.getElementById('hud-score');
      this.elAccuracy = document.getElementById('hud-accuracy');
      this.elPlaques = document.getElementById('hud-plaques');
      this.elDuration = document.getElementById('hud-duration');
      this.elDurationPill = document.getElementById('hud-duration-pill');
      this.elDurationIcon = document.getElementById('hud-duration-icon');
      this.btnOpenSubmit = document.getElementById('btn-open-submit');

      // Student ID form on splash
      this.studentForm = document.getElementById('student-id-form');
      this.studentNameInput = document.getElementById('student-name');
      this.studentClassInput = document.getElementById('student-class');
      this.studentFormError = document.getElementById('student-form-error');

      // Telemetry
      this.elStateBadge = document.getElementById('mru-state-badge');
      this.elPos = document.getElementById('tele-pos');
      this.elDisp = document.getElementById('tele-disp');
      this.elVel = document.getElementById('tele-vel');
      this.elTime = document.getElementById('tele-time');
      this.elCorridor = document.getElementById('tele-corridor');

      // Toast & Info Card
      this.elToast = document.getElementById('physics-toast');
      this.elToastIcon = document.getElementById('toast-icon');
      this.elToastTitle = document.getElementById('toast-title');
      this.elToastMsg = document.getElementById('toast-message');

      this.elInfoCard = document.getElementById('info-card');
      this.elInfoBadge = document.getElementById('info-card-badge');
      this.elInfoTitle = document.getElementById('info-card-title');
      this.elInfoBody = document.getElementById('info-card-body');
      this.elInfoFormula = document.getElementById('info-card-formula');

      // Modals
      this.challengeModal = document.getElementById('challenge-modal');
      this.labModal = document.getElementById('lab-modal');
      this.notebookModal = document.getElementById('notebook-modal');
      this.helpModal = document.getElementById('help-modal');
      this.submitOverlay = document.getElementById('submit-overlay');
      this.victoryOverlay = document.getElementById('victory-overlay');

      // Silent Submit modal fields
      this.subEditName = document.getElementById('sub-edit-name');
      this.subEditClass = document.getElementById('sub-edit-class');
      this.subScore = document.getElementById('sub-score');
      this.subChallenges = document.getElementById('sub-challenges');
      this.subExplore = document.getElementById('sub-explore');
      this.subDuration = document.getElementById('sub-duration');
      this.subDurationWindow = document.getElementById('sub-duration-window');
      this.subVerifyCode = document.getElementById('sub-verify-code');
      this.subSuccessBox = document.getElementById('sub-success-box');
      this.subErrorBox = document.getElementById('sub-error-box');
      this.subErrorText = document.getElementById('sub-error-text');
      this.subUnconfiguredNote = document.getElementById('sub-unconfigured-note');
      this.btnCopySummary = document.getElementById('btn-copy-summary');
      this.btnLaunchForms = document.getElementById('btn-launch-forms');

      // Victory modal fields
      this.vicScore = document.getElementById('vic-score');
      this.vicDuration = document.getElementById('vic-duration');
      this.vicDurationWindow = document.getElementById('vic-duration-window');
      this.vicCorrect = document.getElementById('vic-correct');
      this.vicExplore = document.getElementById('vic-explore');

      // Challenge fields
      this.elChTag = document.getElementById('ch-level-tag');
      this.elChTitle = document.getElementById('ch-title');
      this.elChQuestion = document.getElementById('ch-question');
      this.elChGraphWrap = document.getElementById('ch-graph-wrap');
      this.elChGraphCanvas = document.getElementById('ch-graph-canvas');
      this.elChOptions = document.getElementById('ch-options');
      this.elChMultipart = document.getElementById('ch-multipart');
      this.elChFeedback = document.getElementById('ch-feedback');
      this.elChFbHeader = document.getElementById('ch-fb-header');
      this.elChFbText = document.getElementById('ch-fb-text');
      this.elChSolution = document.getElementById('ch-solution');
      this.btnChRetry = document.getElementById('btn-ch-retry');
      this.btnChSimulate = document.getElementById('btn-ch-simulate');
      this.btnChContinue = document.getElementById('btn-ch-continue');
    }

    _bindEvents() {
      // Pré-carrega nome/turma salvos localmente
      try {
        const savedName = localStorage.getItem('mru_student_name');
        const savedClass = localStorage.getItem('mru_student_class');
        if (savedName) this.studentNameInput.value = savedName;
        if (savedClass) this.studentClassInput.value = savedClass;
      } catch (err) {}

      this.studentForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const studentName = this.studentNameInput.value.trim();
        const studentClass = this.studentClassInput.value.trim();
        if (!studentName || !studentClass) {
          this.studentFormError.classList.remove('hidden');
          if (!studentName) this.studentNameInput.focus();
          else this.studentClassInput.focus();
          return;
        }
        this.studentFormError.classList.add('hidden');
        try {
          localStorage.setItem('mru_student_name', studentName);
          localStorage.setItem('mru_student_class', studentClass);
        } catch (err) {}

        window.MRUGame.sound.init();
        window.MRUGame.sound.playImpulse();
        this.splash.classList.add('hidden');
        this.hud.classList.remove('hidden');
        if (this.cb.onStart) this.cb.onStart({ studentName, studentClass });
      });

      // Botão Enviar Resultado no HUD (liberado após concluir os 12 desafios)
      this.btnOpenSubmit.addEventListener('click', () => this.openSubmitModal());
      document.getElementById('btn-close-submit').addEventListener('click', () => {
        this.submitOverlay.classList.add('hidden');
      });

      const onIdentityEdit = () => {
        if (this.cb.onStudentInfoUpdate) {
          this.cb.onStudentInfoUpdate({
            studentName: this.subEditName.value.trim() || 'Aluno(a)',
            studentClass: this.subEditClass.value.trim() || 'Sem turma'
          });
        }
        this._refreshSubmitModalValues();
      };
      this.subEditName.addEventListener('input', onIdentityEdit);
      this.subEditClass.addEventListener('input', onIdentityEdit);

      this.btnCopySummary.addEventListener('click', async () => {
        if (!this.latestPayload) return;
        try {
          await navigator.clipboard.writeText(this.latestPayload.plainSummary);
          this.showToast('📋', 'Comprovante Copiado!', 'Resumo e código verificador copiados para a área de transferência.', 'success', 3200);
        } catch (err) {
          this.showToast('📋', 'Código Verificador', 'Selecione e copie o código exibido na caixa acima.', 'info', 3200);
        }
      });

      this.btnLaunchForms.addEventListener('click', () => this._handleSilentSubmit());

      // Victory modal buttons
      const closeVictory = () => this.victoryOverlay.classList.add('hidden');
      document.getElementById('btn-close-victory').addEventListener('click', closeVictory);
      document.getElementById('btn-victory-explore').addEventListener('click', closeVictory);
      document.getElementById('btn-victory-notebook').addEventListener('click', () => {
        closeVictory();
        this.openNotebook();
      });
      document.getElementById('btn-victory-submit').addEventListener('click', () => {
        closeVictory();
        this.openSubmitModal();
      });

      // Sound & Help
      const soundBtn = document.getElementById('btn-toggle-sound');
      soundBtn.addEventListener('click', () => {
        const on = window.MRUGame.sound.toggle();
        soundBtn.textContent = on ? '🔊' : '🔇';
      });

      document.getElementById('btn-toggle-help').addEventListener('click', () => {
        this.helpModal.classList.remove('hidden');
      });
      document.getElementById('btn-close-help').addEventListener('click', () => {
        this.helpModal.classList.add('hidden');
      });

      // Lab modal
      document.getElementById('btn-open-lab').addEventListener('click', () => this.openLab());
      document.getElementById('btn-close-lab').addEventListener('click', () => this.closeLab());

      // Notebook modal
      document.getElementById('btn-open-notebook').addEventListener('click', () => this.openNotebook());
      document.getElementById('btn-close-notebook').addEventListener('click', () => {
        this.notebookModal.classList.add('hidden');
      });

      // Notebook tabs
      document.querySelectorAll('.nb-tab').forEach(tab => {
        tab.addEventListener('click', () => {
          document.querySelectorAll('.nb-tab').forEach(t => t.classList.remove('active'));
          document.querySelectorAll('.nb-pane').forEach(p => p.classList.remove('active'));
          tab.classList.add('active');
          const pane = document.getElementById(`nb-pane-${tab.dataset.tab}`);
          if (pane) pane.classList.add('active');
        });
      });

      // Info card close
      document.getElementById('btn-close-info').addEventListener('click', () => {
        this.elInfoCard.classList.add('hidden');
      });

      // Challenge modal controls
      document.getElementById('btn-close-challenge').addEventListener('click', () => this.closeChallenge());
      this.btnChContinue.addEventListener('click', () => this.closeChallenge());
      this.btnChRetry.addEventListener('click', () => {
        if (this.activeChallenge) this.openChallenge(this.activeChallenge);
      });
      this.btnChSimulate.addEventListener('click', () => {
        const preset = this.activeChallenge && this.activeChallenge.labPreset;
        this.closeChallenge();
        if (preset && this.cb.onOpenLabWithPreset) {
          this.cb.onOpenLabWithPreset(preset);
        }
      });

      // Speed pills
      document.querySelectorAll('#speed-pills .speed-pill').forEach(pill => {
        pill.addEventListener('click', () => {
          this.setSelectedSpeedUI(Number(pill.dataset.speed));
          if (this.cb.onSpeedChange) this.cb.onSpeedChange(Number(pill.dataset.speed));
        });
      });

      // Sector navigation pills
      document.querySelectorAll('.sector-pill').forEach(pill => {
        pill.addEventListener('click', () => {
          this.setActiveSectorUI(pill.dataset.sector);
          if (this.cb.onTeleportSector) this.cb.onTeleportSector(pill.dataset.sector);
        });
      });

      // Bottom Dock buttons
      document.getElementById('btn-launch-forward').addEventListener('click', () => {
        if (this.cb.onLaunchForward) this.cb.onLaunchForward();
      });
      document.getElementById('btn-external-stop').addEventListener('click', () => {
        if (this.cb.onExternalStop) this.cb.onExternalStop('Botão Força Externa');
      });
      document.getElementById('btn-reset-timer').addEventListener('click', () => {
        if (this.cb.onResetTimer) this.cb.onResetTimer();
      });

      // Virtual Touch D-Pad
      document.querySelectorAll('.dpad-btn[data-dir]').forEach(btn => {
        btn.addEventListener('click', () => {
          if (this.cb.onDirectionImpulse) this.cb.onDirectionImpulse(btn.dataset.dir);
        });
      });
      document.getElementById('touch-stop').addEventListener('click', () => {
        if (this.cb.onExternalStop) this.cb.onExternalStop('Força Externa (Toque)');
      });
    }

    isAnyModalOpen() {
      return !this.challengeModal.classList.contains('hidden') ||
        !this.labModal.classList.contains('hidden') ||
        !this.notebookModal.classList.contains('hidden') ||
        !this.helpModal.classList.contains('hidden') ||
        !this.submitOverlay.classList.contains('hidden') ||
        !this.victoryOverlay.classList.contains('hidden') ||
        !this.splash.classList.contains('hidden');
    }

    updateSessionDuration(snapshot) {
      if (!this.elDuration || !snapshot) return;
      this.elDuration.textContent = snapshot.formattedClock;
      if (this.elDurationPill) {
        this.elDurationPill.classList.toggle('finished', Boolean(snapshot.finished));
        if (snapshot.finished && snapshot.windowText) {
          this.elDurationPill.title = `Atividade finalizada em ${snapshot.formattedDuration} (${snapshot.windowText})`;
        } else if (snapshot.startedClock) {
          this.elDurationPill.title = `Cronômetro ativo desde ${snapshot.startedClock} (congela ao concluir 12/12 desafios)`;
        }
      }
      if (this.elDurationIcon) {
        this.elDurationIcon.textContent = snapshot.finished ? '🏁' : '⏱️';
      }
    }

    setSelectedSpeedUI(speed) {
      document.querySelectorAll('#speed-pills .speed-pill').forEach(p => {
        p.classList.toggle('active', Number(p.dataset.speed) === speed);
      });
    }

    setActiveSectorUI(sectorId) {
      document.querySelectorAll('.sector-pill').forEach(p => {
        p.classList.toggle('active', p.dataset.sector === sectorId);
      });
    }

    updateTelemetry({ posMeters, dispMeters, speed, timeSec, corridorName, zoneName, isMoving }) {
      this.elPos.textContent = `${posMeters.toFixed(1)} m`;
      this.elDisp.textContent = `${dispMeters.toFixed(1)} m`;
      this.elVel.textContent = `${speed.toFixed(1)} m/s`;
      this.elTime.textContent = `${timeSec.toFixed(1)} s`;
      this.elCorridor.textContent = corridorName;
      this.elZone.textContent = zoneName;

      if (isMoving) {
        this.elStateBadge.textContent = 'MRU CONSTANTE';
        this.elStateBadge.className = 'state-badge mru';
      } else {
        this.elStateBadge.textContent = 'REPOUSO';
        this.elStateBadge.className = 'state-badge idle';
      }
    }

    showToast(icon, title, message, variant = 'info', durationMs = 4200) {
      this.elToastIcon.textContent = icon;
      this.elToastTitle.textContent = title;
      this.elToastMsg.textContent = message;
      this.elToast.className = `physics-toast ${variant}`;
      this.elToast.classList.remove('hidden');

      clearTimeout(this.toastTimeout);
      this.toastTimeout = setTimeout(() => {
        this.elToast.classList.add('hidden');
      }, durationMs);
    }

    showPlaque(plaque) {
      const isNew = !this.discoveredPlaques.has(plaque.id);
      this.discoveredPlaques.add(plaque.id);
      if (isNew) {
        this.score += 25;
        this.updateProgressUI();
      }
      window.MRUGame.sound.playPlaque();

      this.elInfoBadge.textContent = plaque.badge;
      this.elInfoTitle.textContent = plaque.title;
      this.elInfoBody.innerHTML = plaque.body;

      if (plaque.formula) {
        this.elInfoFormula.textContent = plaque.formula;
        this.elInfoFormula.classList.remove('hidden');
      } else {
        this.elInfoFormula.classList.add('hidden');
      }

      this.elInfoCard.classList.remove('hidden');
      clearTimeout(this.infoTimeout);
      this.infoTimeout = setTimeout(() => {
        this.elInfoCard.classList.add('hidden');
      }, 11000);
    }

    openLab() {
      this.labModal.classList.remove('hidden');
    }

    closeLab() {
      this.labModal.classList.add('hidden');
    }

    openNotebook() {
      this._populateNotebook();
      this.notebookModal.classList.remove('hidden');
    }

    openChallenge(ch) {
      this.activeChallenge = ch;
      this.elChTag.textContent = ch.levelLabel;
      this.elChTitle.textContent = ch.title;
      this.elChQuestion.textContent = ch.question;

      // Reset sections
      this.elChFeedback.classList.add('hidden');
      this.elChSolution.classList.add('hidden');
      this.btnChRetry.classList.add('hidden');
      this.btnChSimulate.classList.add('hidden');
      this.btnChContinue.classList.add('hidden');
      this.elChOptions.innerHTML = '';
      this.elChMultipart.innerHTML = '';

      if (ch.type === 'multipart_graph') {
        this.elChOptions.classList.add('hidden');
        this.elChMultipart.classList.remove('hidden');
        this.elChGraphWrap.classList.remove('hidden');
        this._drawChallengeGraph(ch.graphConfig);
        this._renderMultipartChallenge(ch);
      } else {
        this.elChGraphWrap.classList.add('hidden');
        this.elChMultipart.classList.add('hidden');
        this.elChOptions.classList.remove('hidden');
        this._renderMultipleChoice(ch);
      }

      this.challengeModal.classList.remove('hidden');
    }

    closeChallenge() {
      this.challengeModal.classList.add('hidden');
      this.activeChallenge = null;
      if (this.pendingVictory && !this.victoryShown) {
        this.pendingVictory = false;
        this.victoryShown = true;
        this.showVictoryModal();
      }
    }

    _renderMultipleChoice(ch) {
      const letters = ['A', 'B', 'C', 'D'];
      ch.options.forEach((opt, idx) => {
        const btn = document.createElement('button');
        btn.className = 'ch-option-btn';
        btn.innerHTML = `<span class="opt-letter">${letters[idx]}</span><span>${opt}</span>`;
        btn.addEventListener('click', () => this._handleMCOption(ch, idx, btn));
        this.elChOptions.appendChild(btn);
      });
    }

    _handleMCOption(ch, idx, clickedBtn) {
      const buttons = this.elChOptions.querySelectorAll('.ch-option-btn');
      buttons.forEach(b => (b.disabled = true));
      this.attemptCount += 1;

      if (idx === ch.correctIndex) {
        clickedBtn.classList.add('correct');
        this._onChallengeCorrect(ch);
      } else {
        clickedBtn.classList.add('wrong');
        this._onChallengeWrong(ch);
      }
    }

    _renderMultipartChallenge(ch) {
      const selects = [];
      ch.parts.forEach((part, idx) => {
        const div = document.createElement('div');
        div.className = 'mp-item';
        const label = document.createElement('label');
        label.textContent = part.label;
        const sel = document.createElement('select');
        sel.innerHTML = `<option value="">Selecione...</option>` +
          part.options.map(o => `<option value="${o}">${o}</option>`).join('');
        div.appendChild(label);
        div.appendChild(sel);
        this.elChMultipart.appendChild(div);
        selects.push({ sel, correct: part.correct });
      });

      const wrap = document.createElement('div');
      wrap.className = 'mp-submit-wrap';
      const btn = document.createElement('button');
      btn.className = 'btn-primary';
      btn.textContent = '✅ Verificar Respostas do Gráfico';
      btn.addEventListener('click', () => {
        this.attemptCount += 1;
        let allCorrect = true;
        selects.forEach(item => {
          const ok = item.sel.value === item.correct;
          item.sel.style.borderColor = ok ? '#34f5a5' : '#ff5b77';
          if (!ok) allCorrect = false;
        });

        if (allCorrect) {
          btn.disabled = true;
          selects.forEach(item => (item.sel.disabled = true));
          this._onChallengeCorrect(ch);
        } else {
          this._onChallengeWrong(ch);
        }
      });
      wrap.appendChild(btn);
      this.elChMultipart.appendChild(wrap);
    }

    _onChallengeCorrect(ch) {
      const alreadySolved = this.completedChallenges.has(ch.id);
      if (!alreadySolved) {
        this.completedChallenges.add(ch.id);
        this.correctCount += 1;
        this.score += ch.isSpecial ? 200 : 100;
        this.updateProgressUI();
      }

      if (ch.isSpecial) {
        window.MRUGame.sound.playSpecialComplete();
      } else {
        window.MRUGame.sound.playCorrect();
      }

      if (this.cb.onChallengeSolved) this.cb.onChallengeSolved(ch);

      const totalCh = window.MRUGame.DATA.CHALLENGES.length;
      if (this.completedChallenges.size >= totalCh) {
        this.btnOpenSubmit.classList.remove('hidden');
        if (!this.victoryShown) {
          this.pendingVictory = true;
          if (this.cb.onAllChallengesCompleted) this.cb.onAllChallengesCompleted();
        }
      }

      this.elChFeedback.className = 'ch-feedback is-correct';
      this.elChFeedback.classList.remove('hidden');
      this.elChFbHeader.textContent = ch.isSpecial
        ? '🌟 Missão Especial Concluída! Excelente domínio do MRU!'
        : '🎉 Parabéns! Resposta Correta!';
      this.elChFbText.textContent = alreadySolved
        ? 'Você revisou este desafio com sucesso!'
        : `Você ganhou +${ch.isSpecial ? 200 : 100} pontos espaciais!`;

      this.elChSolution.innerHTML = `<div style="margin-bottom:4px;color:#38f3ff;font-weight:800;">📐 Resolução Comentada:</div>${ch.solution}`;
      this.elChSolution.classList.remove('hidden');

      this.btnChRetry.classList.add('hidden');
      this.btnChContinue.classList.remove('hidden');
      if (ch.labPreset) {
        this.btnChSimulate.classList.remove('hidden');
      }
    }

    _onChallengeWrong(ch) {
      this.wrongAttempts += 1;
      window.MRUGame.sound.playWrong();
      if (this.cb.onChallengeWrong) this.cb.onChallengeWrong(ch);

      this.elChFeedback.className = 'ch-feedback is-wrong';
      this.elChFeedback.classList.remove('hidden');
      this.elChFbHeader.textContent = '🛸 Quase lá! Veja uma dica e tente novamente:';
      this.elChFbText.textContent = ch.hint;
      this.elChSolution.classList.add('hidden');

      this.btnChRetry.classList.remove('hidden');
      this.btnChContinue.classList.add('hidden');
    }

    updateProgressUI() {
      const totalCh = window.MRUGame.DATA.CHALLENGES.length;
      const doneCh = this.completedChallenges.size;
      const pct = Math.round((doneCh / totalCh) * 100);

      this.elProgressLabel.textContent = `Missões Concluídas: ${doneCh} / ${totalCh}`;
      this.elProgressPct.textContent = `${pct}%`;
      this.elProgressFill.style.width = `${pct}%`;
      this.elScore.textContent = String(this.score);
      this.elAccuracy.textContent = String(this.correctCount);
      this.elPlaques.textContent = `${this.discoveredPlaques.size}/${window.MRUGame.DATA.PLAQUES.length}`;
      if (doneCh >= totalCh) {
        this.btnOpenSubmit.classList.remove('hidden');
      }
    }

    showVictoryModal() {
      if (!this.cb.getSubmissionData || !window.MRUGame.FORMS) return;
      const data = this.cb.getSubmissionData();
      const payload = window.MRUGame.FORMS.buildSubmissionPayload(data);

      this.vicScore.textContent = `${payload.score} pts`;
      this.vicDuration.textContent = payload.durationText;
      this.vicDurationWindow.textContent = payload.durationWindowText || '';
      this.vicCorrect.textContent = `${data.completedCount} / ${data.totalChallenges}`;
      this.vicExplore.textContent = `${data.readPlaquesCount}/${data.totalPlaques} placas • ${data.labRunsCount} exp.`;
      this.victoryOverlay.classList.remove('hidden');
      window.MRUGame.sound.playSpecialComplete();
    }

    openSubmitModal() {
      if (!this.cb.getSubmissionData || !window.MRUGame.FORMS) return;
      const snapshot = this.cb.getSubmissionData();
      if (snapshot.completedCount < snapshot.totalChallenges) {
        const remaining = snapshot.totalChallenges - snapshot.completedCount;
        this.showToast(
          '🔒',
          'Desafios Pendentes',
          `Conclua todos os ${snapshot.totalChallenges} desafios antes de enviar! Faltam ${remaining}.`,
          'warning',
          4000
        );
        return;
      }

      this.subEditName.value = snapshot.studentName;
      this.subEditClass.value = snapshot.studentClass;
      this.subErrorBox.classList.add('hidden');
      this._refreshSubmitModalValues();
      this.submitOverlay.classList.remove('hidden');
    }

    _refreshSubmitModalValues() {
      if (!this.cb.getSubmissionData || !window.MRUGame.FORMS) return;
      const data = this.cb.getSubmissionData();
      const payload = window.MRUGame.FORMS.buildSubmissionPayload(data);
      this.latestPayload = payload;

      this.subScore.textContent = `${payload.score} pts`;
      this.subChallenges.textContent = payload.challengesText;
      this.subExplore.textContent = `${data.readPlaquesCount}/${data.totalPlaques} placas • ${data.labRunsCount} exp.`;
      this.subDuration.textContent = payload.durationText;
      this.subDurationWindow.textContent = payload.durationWindowText || '';
      this.subVerifyCode.textContent = payload.verificationCode;

      this.subUnconfiguredNote.classList.toggle('hidden', payload.isConfigured);
      this.btnLaunchForms.disabled = !payload.isConfigured || this.hasSubmitted || this.isSubmitting;
      if (this.hasSubmitted) {
        this.subSuccessBox.classList.remove('hidden');
        this.btnLaunchForms.textContent = '✅ Dados Registrados';
      }
    }

    async _handleSilentSubmit() {
      if (!this.latestPayload || this.isSubmitting || this.hasSubmitted) return;
      const snapshot = this.cb.getSubmissionData ? this.cb.getSubmissionData() : null;
      if (!snapshot || snapshot.completedCount < snapshot.totalChallenges) {
        this.showToast('🔒', 'Conclua Todos os Desafios', 'Complete os 12 desafios para registrar sua pontuação.', 'warning', 3600);
        return;
      }
      if (!this.latestPayload.isConfigured) {
        this.showToast('⚠️', 'Formulário não configurado', 'Configure o Google Forms em js/forms.js (use configurar-professor.html).', 'warning', 4500);
        return;
      }

      const cleanName = this.subEditName.value.trim();
      const cleanClass = this.subEditClass.value.trim();
      if (!cleanName || !cleanClass) {
        this.showToast('⚠️', 'Dados Incompletos', 'Informe seu nome completo e turma antes de enviar!', 'warning', 3600);
        return;
      }

      this.isSubmitting = true;
      this.subErrorBox.classList.add('hidden');
      this.btnLaunchForms.disabled = true;
      this.btnLaunchForms.textContent = '⏳ Registrando silenciosamente...';

      try {
        await window.MRUGame.FORMS.submitResultDirectly(this.latestPayload);
        this.hasSubmitted = true;
        this.subEditName.disabled = true;
        this.subEditClass.disabled = true;
        this.subSuccessBox.classList.remove('hidden');
        this.btnLaunchForms.textContent = '✅ Dados Registrados';
        this.btnOpenSubmit.innerHTML = '✅ <span>Registrado</span>';
        window.MRUGame.sound.playSpecialComplete();
        this.showToast('✅', 'Dados Registrados!', 'Sua pontuação foi enviada silenciosamente para a planilha do professor.', 'success', 5000);
      } catch (err) {
        this.subErrorText.textContent =
          'Verifique sua conexão com a internet e tente novamente. Se precisar, use o botão "Copiar Comprovante".';
        this.subErrorBox.classList.remove('hidden');
        this.btnLaunchForms.disabled = false;
        this.btnLaunchForms.textContent = '📤 Tentar Enviar Novamente';
      } finally {
        this.isSubmitting = false;
      }
    }

    _populateNotebook() {
      // Tab 2: Concepts / Plaques
      const cList = document.getElementById('nb-concepts-list');
      cList.innerHTML = window.MRUGame.DATA.PLAQUES.map(p => {
        const found = this.discoveredPlaques.has(p.id);
        if (!found) {
          return `<div class="nb-entry locked">
            <h4>🔒 ${p.badge} — Placa ainda não explorada</h4>
            <p>Aproxime o extraterrestre desta placa no cenário 3D para desbloquear o conteúdo no seu Caderno de Física!</p>
          </div>`;
        }
        return `<div class="nb-entry">
          <h4>📘 ${p.title}</h4>
          <p>${p.body}</p>
          <p style="margin-top:6px;color:#34f5a5;font-weight:700;">${p.formula}</p>
        </div>`;
      }).join('');

      // Tab 4: Solved Challenges
      const chList = document.getElementById('nb-challenges-list');
      chList.innerHTML = window.MRUGame.DATA.CHALLENGES.map(ch => {
        const solved = this.completedChallenges.has(ch.id);
        if (!solved) {
          return `<div class="nb-entry locked">
            <h4>🔒 ${ch.title} (${ch.levelLabel})</h4>
            <p>Explore o corredor correspondente e resolva este desafio para registrar a resolução comentada aqui.</p>
          </div>`;
        }
        return `<div class="nb-entry">
          <h4>✅ ${ch.title}</h4>
          <p style="margin-bottom:6px;color:#9eb3d6;">${ch.question}</p>
          <div style="padding:8px 10px;background:rgba(56,243,255,0.08);border-radius:8px;font-size:0.81rem;line-height:1.45;">
            ${ch.solution}
          </div>
        </div>`;
      }).join('');
    }

    _drawChallengeGraph(cfg) {
      const ctx = this.elChGraphCanvas.getContext('2d');
      const w = this.elChGraphCanvas.width;
      const h = this.elChGraphCanvas.height;
      ctx.clearRect(0, 0, w, h);

      const padL = 54, padR = 26, padT = 22, padB = 38;
      const gw = w - padL - padR;
      const gh = h - padT - padB;
      const toX = t => padL + (t / cfg.maxT) * gw;
      const toY = s => padT + gh - (s / cfg.maxS) * gh;

      // Grid
      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.lineWidth = 1;
      ctx.font = '12px "Segoe UI", sans-serif';
      ctx.fillStyle = '#a8c2e8';

      for (let s = 0; s <= cfg.maxS; s += 10) {
        const y = toY(s);
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(w - padR, y);
        ctx.stroke();
        ctx.textAlign = 'right';
        ctx.fillText(`${s} m`, padL - 8, y + 4);
      }
      for (let t = 0; t <= cfg.maxT; t += 2) {
        const x = toX(t);
        ctx.beginPath();
        ctx.moveTo(x, padT);
        ctx.lineTo(x, padT + gh);
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillText(`${t} s`, x, h - 14);
      }

      // Axes
      ctx.strokeStyle = '#7395cc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(padL, padT);
      ctx.lineTo(padL, padT + gh);
      ctx.lineTo(w - padR, padT + gh);
      ctx.stroke();

      // Axis labels
      ctx.fillStyle = '#38f3ff';
      ctx.font = 'bold 12px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Posição S (m)', padL + 6, padT + 10);
      ctx.textAlign = 'right';
      ctx.fillText('Tempo t (s)', w - padR, padT + gh - 8);

      // MRU Straight Line
      ctx.strokeStyle = '#ffcb47';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(toX(0), toY(cfg.s0));
      ctx.lineTo(toX(cfg.maxT), toY(cfg.s0 + cfg.v * cfg.maxT));
      ctx.stroke();

      // Highlighted points
      cfg.highlightPoints.forEach(pt => {
        const x = toX(pt.t);
        const y = toY(pt.s);
        ctx.fillStyle = '#34f5a5';
        ctx.beginPath();
        ctx.arc(x, y, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = pt.t === 0 ? 'left' : 'center';
        ctx.fillText(`(${pt.t}s, ${pt.s}m)`, pt.t === 0 ? x + 8 : x, y - 10);
      });
    }

    _drawNotebookDemoGraph() {
      const canvas = document.getElementById('nb-graph-demo');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const padL = 50, padR = 24, padT = 22, padB = 34;
      const gw = w - padL - padR, gh = h - padT - padB;
      const toX = t => padL + (t / 10) * gw;
      const toY = s => padT + gh - (s / 50) * gh;

      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.font = '11px "Segoe UI", sans-serif';
      ctx.fillStyle = '#9eb3d6';
      for (let s = 0; s <= 50; s += 10) {
        const y = toY(s);
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
        ctx.textAlign = 'right'; ctx.fillText(`${s} m`, padL - 7, y + 4);
      }
      for (let t = 0; t <= 10; t += 2) {
        const x = toX(t);
        ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, padT + gh); ctx.stroke();
        ctx.textAlign = 'center'; ctx.fillText(`${t} s`, x, h - 12);
      }

      ctx.strokeStyle = '#6f8ec2';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(padL, padT); ctx.lineTo(padL, padT + gh); ctx.lineTo(w - padR, padT + gh);
      ctx.stroke();

      // Progressive line: S = 10 + 4t
      ctx.strokeStyle = '#38f3ff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(toX(0), toY(10));
      ctx.lineTo(toX(10), toY(50));
      ctx.stroke();
      ctx.fillStyle = '#38f3ff';
      ctx.font = 'bold 12px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Progressivo: S = 10 + 4t (v > 0)', toX(2.4), toY(36));

      // Retrograde line: S = 50 - 4t
      ctx.strokeStyle = '#f45bff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(toX(0), toY(50));
      ctx.lineTo(toX(10), toY(10));
      ctx.stroke();
      ctx.fillStyle = '#f45bff';
      ctx.fillText('Retrógrado: S = 50 − 4t (v < 0)', toX(4.8), toY(14));

      // Meeting point at t = 5s, S = 30m
      ctx.fillStyle = '#ffcb47';
      ctx.beginPath();
      ctx.arc(toX(5), toY(30), 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillText('Encontro (5 s, 30 m)', toX(5.2), toY(31));
    }
  }

  window.MRUGame.UIController = UIController;
})();

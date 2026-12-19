(function () {
  window.MRUGame = window.MRUGame || {};

  class ExpedicaoMRUGame {
    constructor() {
      this.container = document.getElementById('canvas-container');
      this.clock = new THREE.Clock();

      // Physics state (TRUE MRU: zero gravity, zero friction, zero spontaneous stopping!)
      this.alienPos = new THREE.Vector3(0, 1.5, 0);
      this.alienVel = new THREE.Vector3(0, 0, 0);
      this.selectedSpeed = 4; // m/s
      this.facingYaw = Math.PI; // facing -Z (toward Corredor Alfa)

      // Experiment reference tracking
      this.refPos = new THREE.Vector3(0, 1.5, 0);
      this.elapsedTime = 0;
      this.activeCorridor = null;
      this.screenUpdateAccum = 0;

      // Student session & real wall-clock activity timer for Google Forms submission
      this.studentName = '';
      this.studentClass = '';
      this.activityTimer = new window.MRUGame.FORMS.ActivityTimer();
      this.activityTickInterval = null;
      this.labRunsCount = 0;

      // 360° Orbital Camera (platformer behind character)
      this.camYaw = 0; // camera orbits around alien
      this.camPitch = 0.34;
      this.camDist = 11.5;
      this.isDragging = false;
      this.lastPointer = { x: 0, y: 0 };

      this._initThree();
      this._initModules();
      this._bindInput();
      this._animate();
    }

    _initThree() {
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x050819);

      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;

      this.camera = new THREE.PerspectiveCamera(58, w / h, 0.1, 600);

      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setSize(w, h);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.container.appendChild(this.renderer.domElement);

      window.addEventListener('resize', () => {
        const nw = window.innerWidth;
        const nh = window.innerHeight;
        this.camera.aspect = nw / nh;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(nw, nh);
      });
    }

    _initModules() {
      this.world = new window.MRUGame.SpaceWorld(this.scene);
      this.alien = new window.MRUGame.AlienCharacter(this.scene);
      this.alien.group.position.copy(this.alienPos);
      this.alien.visualRoot.rotation.y = this.facingYaw;

      this.lab = new window.MRUGame.SpaceLab(
        this.world,
        () => {
          this.ui.closeLab();
          this.teleportToSector('lab');
          this.ui.showToast(
            '🔬',
            'Experimento ao Vivo no Cenário 3D!',
            'Observe as duas naves percorrendo a pista de 0 m a 60 m com velocidades constantes! Arraste para girar a câmera 360°.',
            'success',
            5500
          );
        },
        () => {
          this.labRunsCount += 1;
        }
      );

      this.ui = new window.MRUGame.UIController({
        onStart: ({ studentName, studentClass } = {}) => {
          this.studentName = studentName || 'Aluno(a)';
          this.studentClass = studentClass || 'Sem turma';

          // Inicia o cronômetro real da atividade exatamente após a inclusão de Nome e Turma
          const snap = this.activityTimer.start();
          this.ui.updateSessionDuration(snap);

          clearInterval(this.activityTickInterval);
          this.activityTickInterval = setInterval(() => {
            if (this.activityTimer.running) {
              this.ui.updateSessionDuration(this.activityTimer.getSnapshot());
            }
          }, 500);

          this.ui.showToast(
            '⏱️',
            `Bem-vindo(a), ${this.studentName}! Cronômetro iniciado (${snap.startedClock})`,
            'O tempo total da atividade será calculado automaticamente até você concluir os 12 desafios.',
            'info',
            6000
          );
        },
        onStudentInfoUpdate: ({ studentName, studentClass }) => {
          this.studentName = studentName;
          this.studentClass = studentClass;
          try {
            localStorage.setItem('mru_student_name', studentName);
            localStorage.setItem('mru_student_class', studentClass);
          } catch (err) {}
        },
        onAllChallengesCompleted: () => {
          // Congela o tempo exato de duração ao finalizar o 12º desafio!
          const snap = this.activityTimer.finish();
          clearInterval(this.activityTickInterval);
          this.ui.updateSessionDuration(snap);
          this.ui.showToast(
            '🏁',
            `12/12 Desafios Finalizados! Duração: ${snap.formattedDuration}`,
            `Intervalo registrado: ${snap.windowText}. Clique em "📤 Enviar" para registrar sua pontuação!`,
            'success',
            6500
          );
        },
        getSubmissionData: () => {
          const snap = this.activityTimer.getSnapshot();
          return {
            studentName: this.studentName || 'Aluno(a)',
            studentClass: this.studentClass || 'Sem turma',
            score: this.ui.score,
            completedCount: this.ui.completedChallenges.size,
            totalChallenges: window.MRUGame.DATA.CHALLENGES.length,
            readPlaquesCount: this.ui.discoveredPlaques.size,
            totalPlaques: window.MRUGame.DATA.PLAQUES.length,
            labRunsCount: this.labRunsCount,
            wrongAttempts: this.ui.wrongAttempts,
            elapsedSeconds: snap.elapsedSeconds,
            startedClock: snap.startedClock,
            finishedClock: snap.finishedClock
          };
        },
        onSpeedChange: (spd) => {
          this.selectedSpeed = spd;
          // If already moving, explain that changing velocity applies an external impulse
          if (this.alienVel.length() > 0.01) {
            const dir = this.alienVel.clone().normalize();
            this.alienVel.copy(dir.multiplyScalar(spd));
            this.alien.triggerImpulse();
            window.MRUGame.sound.playImpulse();
            this.ui.showToast(
              '⚡',
              `Impulso Aplicado: Nova Velocidade = ${spd} m/s`,
              'Uma força externa ajustou a velocidade. Agora ela voltará a permanecer constante (MRU)!',
              'info',
              3200
            );
          }
        },
        onLaunchForward: () => this.launchForward(),
        onDirectionImpulse: (dirName) => this.applyDirectionalImpulse(dirName),
        onExternalStop: (source) => this.applyExternalStopForce(source),
        onResetTimer: () => this.resetReferenceTimer(),
        onTeleportSector: (sectorId) => this.teleportToSector(sectorId),
        onChallengeSolved: (ch) => {
          this.alien.triggerCelebrate();
          this.world.markChallengeCompleted(ch.id);
        },
        onChallengeWrong: () => {
          this.alien.triggerSad();
        },
        onOpenLabWithPreset: (preset) => {
          this.lab.loadPreset(preset);
          this.ui.openLab();
        }
      });

      this.world.updateMonitoringScreens(null, 0, 0, 0);
    }

    _bindInput() {
      // Keyboard controls
      window.addEventListener('keydown', (e) => {
        if (this.ui.isAnyModalOpen()) {
          if (e.code === 'Escape') {
            this.ui.closeChallenge();
            this.ui.closeLab();
            document.getElementById('notebook-modal').classList.add('hidden');
            document.getElementById('help-modal').classList.add('hidden');
            document.getElementById('submit-overlay').classList.add('hidden');
            document.getElementById('victory-overlay').classList.add('hidden');
          }
          return;
        }

        const code = e.code;
        if (code === 'KeyW' || code === 'ArrowUp') {
          e.preventDefault();
          this.applyDirectionalImpulse('forward');
        } else if (code === 'KeyS' || code === 'ArrowDown') {
          e.preventDefault();
          this.applyDirectionalImpulse('backward');
        } else if (code === 'KeyA' || code === 'ArrowLeft') {
          e.preventDefault();
          this.applyDirectionalImpulse('left');
        } else if (code === 'KeyD' || code === 'ArrowRight') {
          e.preventDefault();
          this.applyDirectionalImpulse('right');
        } else if (code === 'KeyQ') {
          e.preventDefault();
          this.applyDirectionalImpulse('up');
        } else if (code === 'KeyE') {
          e.preventDefault();
          this.applyDirectionalImpulse('down');
        } else if (code === 'Space' || code === 'KeyX') {
          e.preventDefault();
          this.applyExternalStopForce('Força Externa (Tecla Espaço)');
        } else if (code === 'KeyR') {
          this.resetReferenceTimer();
        } else if (code === 'Digit1') {
          this._selectSpeedShortcut(2);
        } else if (code === 'Digit2') {
          this._selectSpeedShortcut(4);
        } else if (code === 'Digit3') {
          this._selectSpeedShortcut(6);
        } else if (code === 'Digit4') {
          this._selectSpeedShortcut(8);
        } else if (code === 'Digit5') {
          this._selectSpeedShortcut(10);
        }
      });

      // 360° Orbital Camera Mouse & Touch Controls on canvas
      const dom = this.renderer.domElement;

      dom.addEventListener('pointerdown', (e) => {
        this.isDragging = true;
        this.lastPointer.x = e.clientX;
        this.lastPointer.y = e.clientY;
      });

      window.addEventListener('pointermove', (e) => {
        if (!this.isDragging) return;
        const dx = e.clientX - this.lastPointer.x;
        const dy = e.clientY - this.lastPointer.y;
        this.lastPointer.x = e.clientX;
        this.lastPointer.y = e.clientY;

        // Free 360° horizontal orbit without altering alien trajectory!
        this.camYaw -= dx * 0.0065;
        this.camPitch = Math.max(-0.25, Math.min(1.22, this.camPitch + dy * 0.005));
      });

      window.addEventListener('pointerup', () => {
        this.isDragging = false;
      });

      dom.addEventListener('wheel', (e) => {
        e.preventDefault();
        this.camDist = Math.max(5.5, Math.min(28, this.camDist + e.deltaY * 0.012));
      }, { passive: false });

      dom.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    _selectSpeedShortcut(spd) {
      this.selectedSpeed = spd;
      this.ui.setSelectedSpeedUI(spd);
      if (this.alienVel.length() > 0.01) {
        this.alienVel.normalize().multiplyScalar(spd);
        this.alien.triggerImpulse();
      }
      window.MRUGame.sound.playImpulse();
    }

    applyDirectionalImpulse(dirName) {
      const forward = new THREE.Vector3(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw)).normalize();
      const right = new THREE.Vector3(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw)).normalize();
      const dir = new THREE.Vector3();

      if (dirName === 'forward') dir.copy(forward);
      else if (dirName === 'backward') dir.copy(forward).negate();
      else if (dirName === 'right') dir.copy(right);
      else if (dirName === 'left') dir.copy(right).negate();
      else if (dirName === 'up') dir.set(0, 1, 0);
      else if (dirName === 'down') dir.set(0, -1, 0);

      if (dir.lengthSq() < 0.001) return;
      dir.normalize();

      const wasStopped = this.alienVel.length() < 0.01;
      this.alienVel.copy(dir.multiplyScalar(this.selectedSpeed));
      if (Math.hypot(this.alienVel.x, this.alienVel.z) > 0.05) {
        this.facingYaw = Math.atan2(this.alienVel.x, this.alienVel.z);
      }

      if (wasStopped) {
        this.refPos.copy(this.alienPos);
        this.elapsedTime = 0;
      }

      this.alien.triggerImpulse();
      window.MRUGame.sound.playImpulse();
    }

    launchForward() {
      // If inside or facing a corridor, launch perfectly straight along its rail!
      let dir = new THREE.Vector3(Math.sin(this.facingYaw), 0, Math.cos(this.facingYaw)).normalize();
      const nearCorridor = this._detectCorridor();
      if (nearCorridor) {
        dir.set(nearCorridor.dir.x, 0, nearCorridor.dir.z).normalize();
      }

      this.alienVel.copy(dir.multiplyScalar(this.selectedSpeed));
      this.facingYaw = Math.atan2(this.alienVel.x, this.alienVel.z);
      this.refPos.copy(this.alienPos);
      this.elapsedTime = 0;

      this.alien.triggerImpulse();
      window.MRUGame.sound.playImpulse();
      this.ui.showToast(
        '🚀',
        `Impulso MRU Iniciado: v = ${this.selectedSpeed.toFixed(1)} m/s`,
        'Propulsores desligados! Sem atrito e sem gravidade, a velocidade agora permanece constante em linha reta.',
        'success',
        3800
      );
    }

    applyExternalStopForce(reasonLabel = 'Força Externa') {
      const wasMoving = this.alienVel.length() > 0.01;
      this.alienVel.set(0, 0, 0);
      this.alien.triggerExternalForceStop();
      window.MRUGame.sound.playStopForce();

      if (wasMoving) {
        this.ui.showToast(
          '🛑',
          `${reasonLabel} Aplicada!`,
          'A interação com uma força externa alterou o estado de movimento, interrompendo o MRU. Sem ela, o extraterrestre continuaria indefinidamente.',
          'warning',
          4600
        );
      } else {
        this.ui.showToast(
          '⚡',
          'Extraterrestre em Repouso (v = 0 m/s)',
          'Pela inércia, permanecerá parado até receber um novo impulso inicial.',
          'info',
          2600
        );
      }
    }

    resetReferenceTimer() {
      this.refPos.copy(this.alienPos);
      this.elapsedTime = 0;
      this.ui.showToast('⏱️', 'Referência Zerada', 'Posição de referência S₀ e cronômetro t foram reiniciados em 0.', 'info', 2200);
    }

    teleportToSector(sectorId) {
      this.alienVel.set(0, 0, 0);
      this.elapsedTime = 0;

      if (sectorId === 'hub') {
        this.alienPos.set(0, 1.5, 0);
        this.facingYaw = Math.PI;
        this.camYaw = 0;
      } else {
        const c = window.MRUGame.DATA.CORRIDORS.find(item => item.id === sectorId);
        if (c) {
          this.alienPos.set(c.spawnPos.x, c.spawnPos.y, c.spawnPos.z);
          this.facingYaw = c.spawnYaw;
          // Place camera directly behind the alien facing down the corridor
          this.camYaw = c.spawnYaw - Math.PI;
        }
      }

      this.refPos.copy(this.alienPos);
      this.alien.group.position.copy(this.alienPos);
      this.alien.visualRoot.rotation.y = this.facingYaw;
      window.MRUGame.sound.playPlaque();
    }

    _detectCorridor() {
      const p = this.alienPos;
      for (const c of window.MRUGame.DATA.CORRIDORS) {
        const dx = p.x - c.origin.x;
        const dz = p.z - c.origin.z;
        // Projection along corridor axis
        const along = dx * c.dir.x + dz * c.dir.z;
        // Perpendicular distance
        const perp = Math.abs(dx * (-c.dir.z) + dz * c.dir.x);
        if (along >= -5 && along <= c.length + 5 && perp <= c.width / 2 + 2.5) {
          return { ...c, alongMeters: Math.max(0, along) };
        }
      }
      return null;
    }

    _checkWorldInteractions() {
      const p = this.alienPos;

      // 1. Sensor Portals (0 m, 10 m, 20 m, 30 m, 40 m, 50 m)
      for (const gate of this.world.corridorGates) {
        if (gate.cooldown > 0) continue;
        const distXZ = Math.hypot(p.x - gate.x, p.z - gate.z);
        if (distXZ < 2.2 && p.y >= -1 && p.y <= 6.5) {
          gate.cooldown = 2.5;
          gate.flashTimer = 0.85;
          window.MRUGame.sound.playSensor(gate.stepIndex);

          if (gate.meters === 0 && this.alienVel.length() > 0.05) {
            // Crossing 0 m starts clean corridor stopwatch!
            this.elapsedTime = 0;
            this.refPos.set(gate.x, p.y, gate.z);
            this.ui.showToast(
              '📏',
              `Portal 0 m — Cronômetro Iniciado!`,
              `Velocidade constante v = ${this.alienVel.length().toFixed(1)} m/s. Observe os tempos iguais a cada 10 m!`,
              'success',
              3200
            );
          } else {
            this.ui.showToast(
              '📡',
              `Sensor ${gate.meters} m (${gate.corridorName})`,
              `Posição registrada: S = ${gate.meters} m • Tempo: t = ${this.elapsedTime.toFixed(2)} s • v = ${this.alienVel.length().toFixed(1)} m/s`,
              'info',
              3000
            );
          }
        }
      }

      // 2. External Force Stop Barriers at the end of corridors
      for (const barrier of this.world.stopBarriers) {
        if (barrier.cooldown > 0) continue;
        const dx = p.x - barrier.x;
        const dz = p.z - barrier.z;
        const along = dx * barrier.dir.x + dz * barrier.dir.z;
        const perp = Math.abs(dx * (-barrier.dir.z) + dz * barrier.dir.x);
        const movingInto = this.alienVel.x * barrier.dir.x + this.alienVel.z * barrier.dir.z > 0;

        if (along > -1.2 && along < 2.2 && perp < barrier.width / 2 + 1.0 && movingInto) {
          barrier.cooldown = 2.0;
          // Nudge slightly before barrier & apply External Force Stop
          p.x -= barrier.dir.x * 1.4;
          p.z -= barrier.dir.z * 1.4;
          this.applyExternalStopForce('Barreira de Força Externa');
        }
      }

      // 3. Auto-Interaction with Info Plaques
      for (const plaqueObj of this.world.plaqueObjects) {
        const d = Math.hypot(p.x - plaqueObj.data.pos.x, p.z - plaqueObj.data.pos.z);
        if (d < 3.1 && Math.abs(p.y - 1.5) < 4.5) {
          if (!plaqueObj.triggeredRecently) {
            plaqueObj.triggeredRecently = true;
            this.ui.showPlaque(plaqueObj.data);
          }
        } else if (d > 4.8) {
          plaqueObj.triggeredRecently = false;
        }
      }

      // 4. Auto-Interaction with Challenge Beacons
      if (!this.ui.isAnyModalOpen()) {
        for (const chObj of this.world.challengeObjects) {
          const d = Math.hypot(p.x - chObj.data.pos.x, p.z - chObj.data.pos.z);
          if (d < 2.7 && Math.abs(p.y - 1.8) < 4.2) {
            if (!chObj.inZone) {
              chObj.inZone = true;
              // Gently halt alien with force field so it doesn't drift off while reading the challenge
              if (this.alienVel.length() > 0.01) {
                this.alienVel.set(0, 0, 0);
                this.alien.triggerExternalForceStop();
              }
              this.ui.openChallenge(chObj.data);
              break;
            }
          } else if (d > 4.4) {
            chObj.inZone = false;
          }
        }
      }
    }

    _updateCamera(dt) {
      // Smooth 360° orbital platformer camera behind the alien
      const target = new THREE.Vector3(
        this.alienPos.x,
        this.alienPos.y + 1.25,
        this.alienPos.z
      );

      const horizDist = Math.cos(this.camPitch) * this.camDist;
      const desiredPos = new THREE.Vector3(
        target.x + Math.sin(this.camYaw) * horizDist,
        target.y + Math.sin(this.camPitch) * this.camDist,
        target.z + Math.cos(this.camYaw) * horizDist
      );

      this.camera.position.lerp(desiredPos, Math.min(1, dt * 10));
      this.camera.lookAt(target);
    }

    _animate() {
      requestAnimationFrame(() => this._animate());

      const dt = Math.min(0.05, this.clock.getDelta());
      const speed = this.alienVel.length();
      const isMoving = speed > 0.01;

      if (this.activityTimer.running) {
        this.ui.updateSessionDuration(this.activityTimer.getSnapshot());
      }

      // TRUE MRU integration: constant velocity, ZERO gravity, ZERO friction!
      if (isMoving && !this.ui.isAnyModalOpen()) {
        this.alienPos.addScaledVector(this.alienVel, dt);
        this.elapsedTime += dt;

        // Planetary outer safety force-field boundary (radius 86 m, altitude -6 m to 28 m)
        const distFromCenter = Math.hypot(this.alienPos.x, this.alienPos.z);
        if (distFromCenter > 86 || this.alienPos.y < -4 || this.alienPos.y > 26) {
          this.alienPos.x = Math.max(-84, Math.min(84, this.alienPos.x));
          this.alienPos.z = Math.max(-84, Math.min(84, this.alienPos.z));
          this.alienPos.y = Math.max(-3.5, Math.min(25, this.alienPos.y));
          this.applyExternalStopForce('Campo de Contenção Planetário');
        }
      }

      this.alien.group.position.copy(this.alienPos);
      this.alien.update(dt, isMoving, this.alienVel);
      this.world.update(dt);
      this.lab.update(dt);

      if (!this.ui.isAnyModalOpen()) {
        this._checkWorldInteractions();
      }

      // Compute telemetry
      const corr = this._detectCorridor();
      const posMeters = corr ? corr.alongMeters : Math.hypot(this.alienPos.x, this.alienPos.z);
      const dispMeters = this.alienPos.distanceTo(this.refPos);
      const corridorName = corr ? corr.shortName : 'Espaço Livre (Zero-G)';
      const zoneName = corr ? corr.name : 'Base Central Orbital';

      if (corr) {
        this.ui.setActiveSectorUI(corr.id);
      } else if (Math.hypot(this.alienPos.x, this.alienPos.z) < 12) {
        this.ui.setActiveSectorUI('hub');
      }

      this.ui.updateTelemetry({
        posMeters,
        dispMeters,
        speed,
        timeSec: this.elapsedTime,
        corridorName,
        zoneName,
        isMoving
      });

      // Refresh 3D monitoring station screens ~6 times/sec
      this.screenUpdateAccum += dt;
      if (this.screenUpdateAccum >= 0.16) {
        this.screenUpdateAccum = 0;
        this.world.updateMonitoringScreens(corr ? corr.id : null, posMeters, this.elapsedTime, speed);
      }

      this._updateCamera(dt);
      this.renderer.render(this.scene, this.camera);
    }
  }

  function bootGame() {
    if (window.MRUGame.instance) return;
    if (typeof THREE === 'undefined') {
      document.body.innerHTML =
        '<div style="color:#fff;padding:40px;font-family:sans-serif;text-align:center;">' +
        '<h2>Erro ao carregar a biblioteca 3D (Three.js)</h2>' +
        '<p>Verifique sua conexão com a internet ou abra o jogo pelo GitHub Pages / servidor local.</p>' +
        '</div>';
      return;
    }
    window.MRUGame.instance = new ExpedicaoMRUGame();
  }

  function initWhenReady() {
    if (window.__THREE_READY__ || typeof THREE !== 'undefined') {
      bootGame();
    } else {
      window.addEventListener('mru-three-ready', bootGame, { once: true });
    }
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', initWhenReady);
  } else {
    initWhenReady();
  }
})();

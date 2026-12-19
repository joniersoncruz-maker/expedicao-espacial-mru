import * as THREE from 'three';
import { SIGNS_DATA, TRACKS_DATA, CHALLENGES_DATA } from './data/content.js';
import { WORLD_RADIUS, getWalkableHeight } from './world/terrain.js';
import { buildMarsPlanet } from './world/planet.js';
import { AlienCharacter } from './entities/alien.js';
import { GameController } from './controls/controller.js';
import { GameHUD } from './ui/hud.js';
import { sound } from './audio/sound.js';
import { ActivityTimer } from './config/forms.js';

// ==================== CONFIGURAÇÃO DA CENA 3D ====================
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.1, 280);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
container.appendChild(renderer.domElement);

// ==================== PLANETA MARCIANO E EXTRATERRESTRE ====================
const planet = buildMarsPlanet(scene);
const alien = new AlienCharacter(scene);
const startX = 0;
const startZ = 4;
alien.root.position.set(startX, getWalkableHeight(startX, startZ), startZ);
alien.root.rotation.y = Math.PI; // olhando para a primeira placa educativa (-Z)

const controller = new GameController(renderer.domElement, camera);
controller.paused = true; // inicia pausado na tela de identificação
controller.onJumpPressed = () => {
  if (alien.jump()) sound.playJump();
};

controller.bindVirtualControls({
  padButtons: Array.from(document.querySelectorAll('.dpad .vbtn')).map((el) => ({
    el,
    dir: el.dataset.dir
  })),
  runBtn: document.getElementById('vbtn-run'),
  jumpBtn: document.getElementById('vbtn-jump')
});

// ==================== ESTADO DO JOGO & CRONÔMETRO REAL ====================
const activityTimer = new ActivityTimer();

const gameState = {
  studentName: 'Estudante',
  studentClass: 'Turma',
  score: 0,
  correctCount: 0,
  wrongAttempts: 0,
  completedChallenges: new Set(),
  readSigns: new Set(),
  completedTracks: new Set(),
  trackRuns: [],
  activeTrack: null,
  victoryShown: false
};

const insideZones = new Set();

const hud = new GameHUD({
  onPauseChange: (paused) => {
    controller.paused = paused;
  },
  onStartGame: ({ studentName, studentClass }) => {
    gameState.studentName = studentName;
    gameState.studentClass = studentClass;
    const snap = activityTimer.start();
    hud.updateActivityTimer(0, false);
    sound.playSignOpen();
    hud.showToast(`🛸 Bem-vindo(a), ${studentName}! Cronômetro iniciado (${snap.startedClock}).`);
  },
  onStudentInfoUpdate: ({ studentName, studentClass }) => {
    gameState.studentName = studentName;
    gameState.studentClass = studentClass;
    try {
      localStorage.setItem('mru_student_name', studentName);
      localStorage.setItem('mru_student_class', studentClass);
    } catch {
      // ignora
    }
  },
  getSubmissionData: () => {
    const snap = activityTimer.getSnapshot();
    return {
      studentName: gameState.studentName,
      studentClass: gameState.studentClass,
      score: gameState.score,
      completedCount: gameState.completedChallenges.size,
      totalChallenges: CHALLENGES_DATA.length,
      readSignsCount: gameState.readSigns.size,
      totalSigns: SIGNS_DATA.length,
      trackRunsCount: gameState.trackRuns.length,
      wrongAttempts: gameState.wrongAttempts,
      elapsedSeconds: snap.elapsedSeconds,
      startedClock: snap.startedClock,
      finishedClock: snap.finishedClock
    };
  },
  onToggleMute: () => sound.toggleMute(),
  onCancelTrack: () => {
    if (gameState.activeTrack) {
      gameState.activeTrack = null;
      hud.hideTrackBanner();
      hud.showToast('Medição cancelada. Passe em PARTIDA quando quiser tentar novamente!');
    }
  },
  onChallengeCorrect: (challenge) => {
    sound.playCorrect();
    alien.triggerCelebrate();

    if (!gameState.completedChallenges.has(challenge.id)) {
      gameState.completedChallenges.add(challenge.id);
      gameState.correctCount += 1;
      gameState.score += challenge.points;
      planet.markChallengeCompleted(challenge.id);

      // Ao concluir o 9º e último desafio (9/9), congela o tempo exato de duração da atividade!
      if (gameState.completedChallenges.size === CHALLENGES_DATA.length) {
        const snap = activityTimer.finish();
        hud.updateActivityTimer(snap.elapsedSeconds, true);
        hud.showToast(
          `🏁 9/9 Desafios concluídos! Duração registrada: ${snap.formattedDuration}`,
          true
        );
      } else {
        hud.showToast(`🎉 +${challenge.points} pontos! ${challenge.title} concluída!`, true);
      }

      hud.updateStats(gameState);
    }
  },
  onChallengeWrong: () => {
    gameState.wrongAttempts += 1;
    sound.playWrong();
    alien.triggerSad();
  },
  onChallengeClosed: () => {
    if (gameState.completedChallenges.size === CHALLENGES_DATA.length && !gameState.victoryShown) {
      gameState.victoryShown = true;
      setTimeout(() => {
        sound.playVictory();
        alien.triggerCelebrate();
        const snap = activityTimer.getSnapshot();
        hud.showVictory({
          score: gameState.score,
          correctCount: gameState.correctCount,
          readSignsCount: gameState.readSigns.size,
          trackRunsCount: gameState.trackRuns.length,
          durationSeconds: snap.elapsedSeconds,
          startedClock: snap.startedClock,
          finishedClock: snap.finishedClock
        });
      }, 420);
    }
  }
});

if ('ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 900) {
  hud.enableTouchControlsByDefault();
}

hud.updateStats(gameState);

// ==================== INTERAÇÃO AUTOMÁTICA NOS ANÉIS DO CHÃO ====================
function checkAutomaticZones() {
  if (controller.paused) return;
  const ax = alien.root.position.x;
  const az = alien.root.position.z;

  // 1. Placas Informativas (5)
  for (const sign of SIGNS_DATA) {
    const dist = Math.hypot(ax - sign.position.x, az - sign.position.z);
    const key = `sign:${sign.id}`;
    if (dist < 2.25) {
      if (!insideZones.has(key)) {
        insideZones.add(key);
        sound.playSignOpen();
        if (!gameState.readSigns.has(sign.id)) {
          gameState.readSigns.add(sign.id);
          gameState.score += 30;
          planet.markSignRead(sign.id);
          hud.updateStats(gameState);
          hud.showToast('📘 Placa educativa descoberta! +30 pontos', true);
        }
        hud.openSign(sign);
        return;
      }
    } else if (dist > 3.15) {
      insideZones.delete(key);
    }
  }

  // 2. Pistas Retilíneas Cronometradas (2)
  for (const track of TRACKS_DATA) {
    const distStart = Math.hypot(ax - track.start.x, az - track.start.z);
    const startKey = `track-start:${track.id}`;
    if (distStart < 2.3) {
      if (!insideZones.has(startKey)) {
        insideZones.add(startKey);
        const totalDist = Math.hypot(track.end.x - track.start.x, track.end.z - track.start.z);
        gameState.activeTrack = { track, startTime: performance.now(), totalDist };
        sound.playTrackStart();
        hud.showTrackBanner(track);
        hud.showToast(`⏱️ Cronômetro iniciado na ${track.name}! Vá até a CHEGADA!`);
      }
    } else if (distStart > 3.2) {
      insideZones.delete(startKey);
    }

    const distEnd = Math.hypot(ax - track.end.x, az - track.end.z);
    const endKey = `track-end:${track.id}`;
    if (distEnd < 2.4) {
      if (!insideZones.has(endKey) && gameState.activeTrack && gameState.activeTrack.track.id === track.id) {
        insideZones.add(endKey);
        const elapsedSec = Math.max(0.25, (performance.now() - gameState.activeTrack.startTime) / 1000);
        const vmMs = track.distanceMeters / elapsedSec;
        const vmKmh = vmMs * 3.6;
        const runRecord = {
          trackId: track.id,
          trackName: track.name,
          distanceMeters: track.distanceMeters,
          elapsedSec,
          vmMs,
          vmKmh,
          benchmarkNote: track.benchmarkNote
        };

        gameState.activeTrack = null;
        gameState.trackRuns.push(runRecord);
        hud.hideTrackBanner();
        sound.playTrackFinish();
        alien.triggerCelebrate();

        if (!gameState.completedTracks.has(track.id)) {
          gameState.completedTracks.add(track.id);
          gameState.score += 50;
          hud.showToast(`🏁 +50 pontos! ${track.name} medida!`, true);
        }
        hud.updateStats(gameState);
        hud.showTrackResult(runRecord);
        return;
      }
    } else if (distEnd > 3.3) {
      insideZones.delete(endKey);
    }
  }

  // 3. 9 Placas de Desafio (não se repetem após concluídas)
  for (const ch of CHALLENGES_DATA) {
    if (gameState.completedChallenges.has(ch.id)) continue;

    const dist = Math.hypot(ax - ch.position.x, az - ch.position.z);
    const chKey = `ch:${ch.id}`;
    if (dist < 2.45) {
      if (!insideZones.has(chKey)) {
        insideZones.add(chKey);
        sound.playChallengeOpen();
        hud.openChallenge(ch, false);
        return;
      }
    } else if (dist > 3.35) {
      insideZones.delete(chKey);
    }
  }

  if (gameState.activeTrack) {
    const { track, startTime, totalDist } = gameState.activeTrack;
    const elapsedSec = (performance.now() - startTime) / 1000;
    const distToFinish = Math.hypot(ax - track.end.x, az - track.end.z);
    const progress = 1 - Math.min(1, distToFinish / Math.max(1, totalDist));
    hud.updateTrackBanner(elapsedSec, progress);
  }
}

// ==================== CAMINHADA E CORRIDA EM MARTE ====================
const WALK_SPEED = 5.6;
const RUN_SPEED = 9.8;

function updateAlienMovement(dt) {
  const input = controller.getMovementInput();
  let actualSpeed = 0;

  if (input.magnitude > 0.01) {
    const targetSpeed = (input.isRunning ? RUN_SPEED : WALK_SPEED) * input.magnitude;
    let finalX = alien.root.position.x + input.moveX * targetSpeed * dt;
    let finalZ = alien.root.position.z + input.moveZ * targetSpeed * dt;

    // Limite circular natural do planeta
    const distFromOrigin = Math.hypot(finalX, finalZ);
    const maxR = WORLD_RADIUS - 1.2;
    if (distFromOrigin > maxR) {
      finalX = (finalX / distFromOrigin) * maxR;
      finalZ = (finalZ / distFromOrigin) * maxR;
    }

    // Colisão suave com rochas e domo da base
    const alienRadius = 0.52;
    for (const col of planet.animatedObjects.colliders) {
      const dx = finalX - col.x;
      const dz = finalZ - col.z;
      const d = Math.hypot(dx, dz);
      const minD = alienRadius + col.r;
      if (d < minD && d > 0.001) {
        const push = (minD - d) / d;
        finalX += dx * push;
        finalZ += dz * push;
      }
    }

    actualSpeed =
      Math.hypot(finalX - alien.root.position.x, finalZ - alien.root.position.z) / Math.max(0.001, dt);
    alien.root.position.x = finalX;
    alien.root.position.z = finalZ;

    // Rotação suave na direção da caminhada
    const targetYaw = Math.atan2(input.moveX, input.moveZ);
    let diff = targetYaw - alien.root.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    alien.root.rotation.y += diff * Math.min(1, dt * 11);
  }

  const groundY = getWalkableHeight(alien.root.position.x, alien.root.position.z);
  alien.root.position.y = THREE.MathUtils.lerp(alien.root.position.y, groundY, Math.min(1, dt * 16));

  alien.update(dt, actualSpeed, input.isRunning);
}

// ==================== LOOP PRINCIPAL 60 FPS ====================
const clock = new THREE.Clock();
let lastTimerSecond = -1;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  if (activityTimer.running) {
    const sec = Math.floor(activityTimer.getElapsedSeconds());
    if (sec !== lastTimerSecond) {
      lastTimerSecond = sec;
      hud.updateActivityTimer(sec, false);
    }
  }

  updateAlienMovement(dt);
  checkAutomaticZones();
  planet.update(elapsed, dt);
  controller.updateCamera(alien.root.position, dt);
  hud.updateMinimap(alien.root.position, alien.root.rotation.y, gameState);

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();

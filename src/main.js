import * as THREE from 'three';
import { SIGNS_DATA, CONVEYOR_STATIONS_DATA, CHALLENGES_DATA } from './data/content.js';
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
  completedStations: new Set(),
  stationWrongCounts: new Map(),
  stationRuns: [],
  victoryShown: false
};

function getStationAvailableReward(station) {
  if (gameState.completedStations.has(station.id)) return 0;
  const misses = gameState.stationWrongCounts.get(station.id) || 0;
  return Math.max(station.penaltyPoints, station.rewardPoints - misses * station.penaltyPoints);
}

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
      completedStationsCount: gameState.completedStations.size,
      totalStations: CONVEYOR_STATIONS_DATA.length,
      stationAttemptsCount: gameState.stationRuns.length,
      wrongAttempts: gameState.wrongAttempts,
      elapsedSeconds: snap.elapsedSeconds,
      startedClock: snap.startedClock,
      finishedClock: snap.finishedClock
    };
  },
  onToggleMute: () => sound.toggleMute(),
  onConveyorStart: () => {
    sound.playTrackStart();
  },
  onConveyorOutcome: ({ station, s0, speed, durationSeconds, finalPos, outcome }) => {
    const alreadyDone = gameState.completedStations.has(station.id);
    const prevReward = getStationAvailableReward(station);
    let earnedPoints = 0;
    let rewardLost = 0;
    let remainingReward = prevReward;

    if (outcome === 'exact') {
      sound.playTrackFinish();
      alien.triggerCelebrate();
      if (!alreadyDone) {
        earnedPoints = prevReward;
        gameState.completedStations.add(station.id);
        gameState.score += earnedPoints;
        remainingReward = 0;
        planet.markStationCompleted(station.id);
        hud.showToast(`🎉 +${earnedPoints} pts! ${station.name} concluída com precisão!`, true);
      } else {
        hud.showToast(`✅ Chegada exata na ${station.name} (Modo Treino)!`, true);
      }
    } else {
      sound.playWrong();
      alien.triggerSad();
      if (!alreadyDone) {
        const nextMisses = (gameState.stationWrongCounts.get(station.id) || 0) + 1;
        gameState.stationWrongCounts.set(station.id, nextMisses);
        gameState.wrongAttempts += 1;
        remainingReward = getStationAvailableReward(station);
        rewardLost = prevReward - remainingReward;
        hud.showToast(
          outcome === 'fell'
            ? `💥 O bloco caiu! Recompensa da estação agora vale +${remainingReward} pts.`
            : `⚠️ Parou antes do final! Recompensa da estação agora vale +${remainingReward} pts.`
        );
      } else {
        hud.showToast(
          outcome === 'fell'
            ? '💥 O bloco caiu da esteira (Modo Treino — sem perda de pontos).'
            : '⚠️ Parou antes do final (Modo Treino — sem perda de pontos).'
        );
      }
    }

    gameState.stationRuns.push({
      stationId: station.id,
      stationName: station.name,
      lengthMeters: station.lengthMeters,
      s0,
      speed,
      durationSeconds,
      finalPos,
      outcome,
      isTraining: alreadyDone,
      earnedPoints,
      rewardLost,
      remainingReward
    });

    hud.updateStats(gameState);
    return { isTraining: alreadyDone, earnedPoints, rewardLost, remainingReward };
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
          completedStationsCount: gameState.completedStations.size,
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

  // 2. 3 Estações Práticas de Esteira Horizontal (interação automática no anel!)
  for (const st of CONVEYOR_STATIONS_DATA) {
    const dist = Math.hypot(ax - st.position.x, az - st.position.z);
    const key = `station:${st.id}`;
    if (dist < 2.65) {
      if (!insideZones.has(key)) {
        insideZones.add(key);
        sound.playSignOpen();
        hud.openConveyorStation(
          st,
          gameState.completedStations.has(st.id),
          getStationAvailableReward(st)
        );
        return;
      }
    } else if (dist > 3.6) {
      insideZones.delete(key);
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

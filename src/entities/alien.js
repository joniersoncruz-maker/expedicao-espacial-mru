import * as THREE from 'three';

function createCapsuleMesh(radius, height, material) {
  const group = new THREE.Group();
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 14), material);
  cyl.castShadow = true;
  const top = new THREE.Mesh(new THREE.SphereGeometry(radius, 14, 10), material);
  top.position.y = height / 2;
  const bot = new THREE.Mesh(new THREE.SphereGeometry(radius, 14, 10), material);
  bot.position.y = -height / 2;
  group.add(cyl, top, bot);
  return group;
}

/**
 * Personagem Extraterrestre 3D expressivo que caminha, corre, pula e comemora em Marte.
 */
export class AlienCharacter {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.visualRoot = new THREE.Group();
    this.baseYOffset = 0.88;
    this.visualRoot.position.y = this.baseYOffset;
    this.root.add(this.visualRoot);

    this.animState = 'idle';
    this.specialTimer = 0;
    this.walkPhase = 0;
    this.jumpOffset = 0;
    this.jumpVel = 0;
    this.isGrounded = true;

    this.blinkTimer = 2.4;
    this.isBlinking = false;
    this.clock = 0;

    this.dustPool = [];
    this.dustTimer = 0;
    this.burstParticles = [];

    this._buildModel();
    this._buildDustPool();
    this.scene.add(this.root);
  }

  _buildModel() {
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0x34f5a5,
      emissive: 0x0b4b34,
      emissiveIntensity: 0.35,
      roughness: 0.32,
      metalness: 0.12
    });

    const suitMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5ff,
      roughness: 0.28,
      metalness: 0.42
    });

    const suitTrimMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a6e,
      roughness: 0.35,
      metalness: 0.55
    });

    const glowCyanMat = new THREE.MeshStandardMaterial({
      color: 0x38f3ff,
      emissive: 0x38f3ff,
      emissiveIntensity: 1.35,
      roughness: 0.2
    });

    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0x060b18,
      roughness: 0.08,
      metalness: 0.85
    });

    const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    this.antennaGlowMat = new THREE.MeshStandardMaterial({
      color: 0x38f3ff,
      emissive: 0x38f3ff,
      emissiveIntensity: 1.6,
      roughness: 0.15
    });

    // Tronco
    this.torsoGroup = new THREE.Group();
    this.visualRoot.add(this.torsoGroup);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.7, 18), suitMat);
    torso.castShadow = true;
    this.torsoGroup.add(torso);

    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 10, 20), suitTrimMat);
    belt.rotation.x = Math.PI / 2;
    belt.position.y = -0.22;
    this.torsoGroup.add(belt);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.055, 10, 20), glowCyanMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.34;
    this.torsoGroup.add(collar);

    const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), glowCyanMat);
    chestCore.position.set(0, 0.08, 0.31);
    chestCore.scale.set(1, 1.15, 0.5);
    this.torsoGroup.add(chestCore);

    // Mochila exploradora com propulsor de salto
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.46, 0.2), suitTrimMat);
    pack.position.set(0, 0.06, -0.31);
    pack.castShadow = true;
    this.torsoGroup.add(pack);

    this.jumpFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.13, 0.48, 10),
      new THREE.MeshBasicMaterial({ color: 0x38f3ff, transparent: true, opacity: 0.85 })
    );
    this.jumpFlame.rotation.x = Math.PI;
    this.jumpFlame.position.set(0, -0.36, -0.33);
    this.jumpFlame.visible = false;
    this.torsoGroup.add(this.jumpFlame);

    // Cabeça expressiva
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 0.72, 0);
    this.torsoGroup.add(this.headGroup);

    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 20), skinMat);
    cranium.scale.set(1.06, 0.96, 0.98);
    cranium.castShadow = true;
    this.headGroup.add(cranium);

    // Olhos grandes com brilho
    this.eyeL = new THREE.Group();
    this.eyeL.position.set(-0.16, 0.04, 0.35);
    const eyeMeshL = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 14), eyeMat);
    eyeMeshL.scale.set(0.85, 1.25, 0.55);
    const glintL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), glintMat);
    glintL.position.set(0.03, 0.045, 0.055);
    this.eyeL.add(eyeMeshL, glintL);

    this.eyeR = new THREE.Group();
    this.eyeR.position.set(0.16, 0.04, 0.35);
    const eyeMeshR = eyeMeshL.clone();
    const glintR = glintL.clone();
    glintR.position.set(-0.03, 0.045, 0.055);
    this.eyeR.add(eyeMeshR, glintR);
    this.headGroup.add(this.eyeL, this.eyeR);

    const smile = new THREE.Mesh(
      new THREE.TorusGeometry(0.09, 0.018, 8, 16, Math.PI),
      new THREE.MeshBasicMaterial({ color: 0x0a3326 })
    );
    smile.position.set(0, -0.14, 0.37);
    smile.rotation.z = Math.PI;
    this.headGroup.add(smile);

    // Antenas articuladas
    this.antLeft = new THREE.Group();
    this.antLeft.position.set(-0.2, 0.36, 0);
    const stalkL = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.38, 10), skinMat);
    stalkL.position.y = 0.19;
    const bulbL = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 14), this.antennaGlowMat);
    bulbL.position.y = 0.4;
    this.antLeft.add(stalkL, bulbL);
    this.antLeft.rotation.z = 0.25;

    this.antRight = new THREE.Group();
    this.antRight.position.set(0.2, 0.36, 0);
    const stalkR = stalkL.clone();
    const bulbR = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 14), this.antennaGlowMat);
    bulbR.position.y = 0.4;
    this.antRight.add(stalkR, bulbR);
    this.antRight.rotation.z = -0.25;
    this.headGroup.add(this.antLeft, this.antRight);

    // Braços articulados
    this.armLeft = new THREE.Group();
    this.armLeft.position.set(-0.4, 0.24, 0);
    const armLMesh = createCapsuleMesh(0.085, 0.38, suitMat);
    armLMesh.position.y = -0.2;
    const handL = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 12), skinMat);
    handL.position.y = -0.45;
    this.armLeft.add(armLMesh, handL);

    this.armRight = new THREE.Group();
    this.armRight.position.set(0.4, 0.24, 0);
    const armRMesh = createCapsuleMesh(0.085, 0.38, suitMat);
    armRMesh.position.y = -0.2;
    const handR = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 12), skinMat);
    handR.position.y = -0.45;
    this.armRight.add(armRMesh, handR);
    this.torsoGroup.add(this.armLeft, this.armRight);

    // Pernas articuladas
    this.legLeft = new THREE.Group();
    this.legLeft.position.set(-0.15, -0.36, 0);
    const legLMesh = createCapsuleMesh(0.095, 0.36, suitMat);
    legLMesh.position.y = -0.2;
    const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.13, 0.28), suitTrimMat);
    bootL.position.set(0, -0.44, 0.05);
    bootL.castShadow = true;
    this.legLeft.add(legLMesh, bootL);

    this.legRight = new THREE.Group();
    this.legRight.position.set(0.15, -0.36, 0);
    const legRMesh = createCapsuleMesh(0.095, 0.36, suitMat);
    legRMesh.position.y = -0.2;
    const bootR = bootL.clone();
    this.legRight.add(legRMesh, bootR);
    this.torsoGroup.add(this.legLeft, this.legRight);

    // Sombra suave sob os pés
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x240b05,
      transparent: true,
      opacity: 0.34,
      depthWrite: false
    });
    this.groundShadow = new THREE.Mesh(new THREE.CircleGeometry(0.56, 20), shadowMat);
    this.groundShadow.rotation.x = -Math.PI / 2;
    this.groundShadow.position.y = 0.04;
    this.root.add(this.groundShadow);
  }

  _buildDustPool() {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xe38b54,
      transparent: true,
      opacity: 0.6
    });
    for (let i = 0; i < 16; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 7), mat.clone());
      puff.visible = false;
      this.scene.add(puff);
      this.dustPool.push({ mesh: puff, life: 0, vy: 0 });
    }
  }

  jump() {
    if (!this.isGrounded) return false;
    this.isGrounded = false;
    this.jumpVel = 8.4; // Gravidade baixa estilo Marte
    return true;
  }

  triggerCelebrate() {
    this.animState = 'celebrate';
    this.specialTimer = 2.4;
    if (this.isGrounded) {
      this.isGrounded = false;
      this.jumpVel = 7.2;
    }
    this._spawnBurst(0x34f5a5, 0xfbbf24);
  }

  triggerSad() {
    this.animState = 'sad';
    this.specialTimer = 1.6;
  }

  _spawnBurst(colorA, colorB) {
    for (let i = 0; i < 24; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? colorA : colorB,
        transparent: true,
        opacity: 1
      });
      const p = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), mat);
      p.position.copy(this.root.position).add(new THREE.Vector3(0, 1.3, 0));
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
      const speed = 2.5 + Math.random() * 4.0;
      const vel = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta) * speed,
        Math.cos(phi) * speed + 2.2,
        Math.sin(phi) * Math.sin(theta) * speed
      );
      this.scene.add(p);
      this.burstParticles.push({ mesh: p, vel, life: 1.35 });
    }
  }

  update(dt, moveSpeed, isRunning) {
    this.clock += dt;

    if (!this.isGrounded) {
      this.jumpOffset += this.jumpVel * dt;
      this.jumpVel -= 18.5 * dt;
      if (this.jumpOffset <= 0) {
        this.jumpOffset = 0;
        this.jumpVel = 0;
        this.isGrounded = true;
      }
    }

    this.groundShadow.scale.setScalar(Math.max(0.45, 1 - this.jumpOffset * 0.14));
    this.jumpFlame.visible = !this.isGrounded && this.jumpVel > 1.0;

    if (this.specialTimer > 0) {
      this.specialTimer -= dt;
      if (this.specialTimer <= 0) {
        this.animState = 'idle';
        this.antennaGlowMat.color.setHex(0x38f3ff);
        this.antennaGlowMat.emissive.setHex(0x38f3ff);
      }
    } else if (!this.isGrounded) {
      this.animState = 'jump';
    } else if (moveSpeed > 0.35) {
      this.animState = isRunning ? 'run' : 'walk';
    } else {
      this.animState = 'idle';
    }

    // Piscada natural
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      this.isBlinking = !this.isBlinking;
      this.blinkTimer = this.isBlinking ? 0.12 : 2.2 + Math.random() * 2.8;
    }
    this.eyeL.scale.y = this.isBlinking ? 0.12 : 1.0;
    this.eyeR.scale.y = this.isBlinking ? 0.12 : 1.0;

    const t = this.clock;
    if (this.animState === 'celebrate') {
      this.visualRoot.position.y = this.baseYOffset + this.jumpOffset + Math.abs(Math.sin(t * 8)) * 0.18;
      this.torsoGroup.rotation.y = Math.sin(t * 9) * 0.55;
      this.torsoGroup.rotation.x = 0;
      this.armLeft.rotation.z = -2.6 + Math.sin(t * 14) * 0.3;
      this.armRight.rotation.z = 2.6 - Math.sin(t * 14) * 0.3;
      this.armLeft.rotation.x = 0;
      this.armRight.rotation.x = 0;
      this.legLeft.rotation.x = Math.sin(t * 11) * 0.35;
      this.legRight.rotation.x = -Math.sin(t * 11) * 0.35;
      this.headGroup.rotation.y = Math.sin(t * 7) * 0.25;
      this.antLeft.rotation.z = 0.3 + Math.sin(t * 16) * 0.25;
      this.antRight.rotation.z = -0.3 - Math.sin(t * 16) * 0.25;
      const flashHex = Math.floor(t * 10) % 2 === 0 ? 0xfbbf24 : 0x34f5a5;
      this.antennaGlowMat.color.setHex(flashHex);
      this.antennaGlowMat.emissive.setHex(flashHex);
    } else if (this.animState === 'sad') {
      this.visualRoot.position.y = this.baseYOffset + this.jumpOffset;
      this.torsoGroup.rotation.y = 0;
      this.torsoGroup.rotation.x = 0.1;
      this.headGroup.rotation.x = 0.2;
      this.headGroup.rotation.z = Math.sin(t * 5) * 0.12;
      this.armLeft.rotation.z = 0.15;
      this.armRight.rotation.z = -0.15;
      this.armLeft.rotation.x = 0;
      this.armRight.rotation.x = 0;
      this.legLeft.rotation.x = 0;
      this.legRight.rotation.x = 0;
      this.antLeft.rotation.z = 0.72;
      this.antRight.rotation.z = -0.72;
      this.antennaGlowMat.color.setHex(0xfbbf24);
      this.antennaGlowMat.emissive.setHex(0xfbbf24);
    } else if (this.animState === 'jump') {
      this.visualRoot.position.y = this.baseYOffset + this.jumpOffset;
      this.torsoGroup.rotation.y = 0;
      this.torsoGroup.rotation.x = 0.12;
      this.headGroup.rotation.x = -0.1;
      this.headGroup.rotation.y = 0;
      this.headGroup.rotation.z = 0;
      this.armLeft.rotation.z = -0.85;
      this.armRight.rotation.z = 0.85;
      this.armLeft.rotation.x = -0.35;
      this.armRight.rotation.x = -0.35;
      this.legLeft.rotation.x = 0.4;
      this.legRight.rotation.x = -0.25;
      this.antLeft.rotation.x = -0.3;
      this.antRight.rotation.x = -0.3;
    } else if (this.animState === 'walk' || this.animState === 'run') {
      const freq = isRunning ? 13.5 : 8.5;
      const swing = isRunning ? 0.92 : 0.6;
      this.walkPhase += dt * freq;

      const bounce = Math.abs(Math.sin(this.walkPhase)) * (isRunning ? 0.14 : 0.08);
      this.visualRoot.position.y = this.baseYOffset + this.jumpOffset + bounce;
      this.torsoGroup.rotation.y = Math.sin(this.walkPhase) * 0.08;
      this.torsoGroup.rotation.x = isRunning ? 0.2 : 0.08;

      this.legLeft.rotation.x = Math.sin(this.walkPhase) * swing;
      this.legRight.rotation.x = -Math.sin(this.walkPhase) * swing;
      this.armLeft.rotation.x = -Math.sin(this.walkPhase) * swing * 0.85;
      this.armRight.rotation.x = Math.sin(this.walkPhase) * swing * 0.85;
      this.armLeft.rotation.z = 0.18;
      this.armRight.rotation.z = -0.18;

      this.headGroup.rotation.x = isRunning ? -0.12 : -0.04;
      this.headGroup.rotation.y = Math.sin(this.walkPhase * 0.5) * 0.08;
      this.headGroup.rotation.z = 0;
      this.antLeft.rotation.x = -0.2 + Math.sin(this.walkPhase) * 0.14;
      this.antRight.rotation.x = -0.2 - Math.sin(this.walkPhase) * 0.14;
      this.antLeft.rotation.z = 0.24;
      this.antRight.rotation.z = -0.24;

      this.dustTimer += dt;
      if (this.dustTimer >= (isRunning ? 0.11 : 0.24)) {
        this.dustTimer = 0;
        const slot = this.dustPool.find((d) => d.life <= 0) || this.dustPool[0];
        slot.mesh.position.set(
          this.root.position.x + (Math.random() - 0.5) * 0.35,
          this.root.position.y + 0.12,
          this.root.position.z + (Math.random() - 0.5) * 0.35
        );
        slot.mesh.scale.setScalar(0.6);
        slot.mesh.visible = true;
        slot.life = 0.65;
        slot.vy = 0.6 + Math.random() * 0.4;
      }
    } else {
      this.visualRoot.position.y = this.baseYOffset + this.jumpOffset + Math.sin(t * 2.2) * 0.03;
      this.torsoGroup.rotation.y = 0;
      this.torsoGroup.rotation.x = 0;
      this.headGroup.rotation.y = Math.sin(t * 0.85) * 0.45;
      this.headGroup.rotation.x = Math.sin(t * 1.3) * 0.06;
      this.headGroup.rotation.z = Math.sin(t * 1.0) * 0.05;
      this.armLeft.rotation.x = Math.sin(t * 1.8) * 0.08;
      this.armRight.rotation.x = -Math.sin(t * 1.8) * 0.08;
      this.armLeft.rotation.z = 0.14 + Math.sin(t * 2.0) * 0.05;
      this.armRight.rotation.z = -0.14 - Math.sin(t * 2.0) * 0.05;
      this.legLeft.rotation.x = 0;
      this.legRight.rotation.x = 0;
      this.antLeft.rotation.x = Math.sin(t * 3.0) * 0.15;
      this.antRight.rotation.x = Math.cos(t * 3.0) * 0.15;
      this.antLeft.rotation.z = 0.25 + Math.sin(t * 3.8) * 0.12;
      this.antRight.rotation.z = -0.25 - Math.cos(t * 3.8) * 0.12;
    }

    for (const d of this.dustPool) {
      if (d.life > 0) {
        d.life -= dt;
        const r = Math.max(0, d.life / 0.65);
        d.mesh.position.y += d.vy * dt;
        d.mesh.scale.setScalar(0.5 + (1 - r) * 1.1);
        d.mesh.material.opacity = r * 0.45;
        if (d.life <= 0) d.mesh.visible = false;
      }
    }

    for (let i = this.burstParticles.length - 1; i >= 0; i--) {
      const bp = this.burstParticles[i];
      bp.life -= dt;
      bp.mesh.position.addScaledVector(bp.vel, dt);
      bp.vel.y -= 5.0 * dt;
      bp.mesh.rotation.x += dt * 4;
      bp.mesh.rotation.y += dt * 5;
      bp.mesh.material.opacity = Math.max(0, bp.life / 1.35);
      if (bp.life <= 0) {
        this.scene.remove(bp.mesh);
        this.burstParticles.splice(i, 1);
      }
    }
  }
}

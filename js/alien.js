(function () {
  window.MRUGame = window.MRUGame || {};

  function createCapsuleMesh(radius, height, material) {
    const group = new THREE.Group();
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 14), material);
    const top = new THREE.Mesh(new THREE.SphereGeometry(radius, 14, 10), material);
    top.position.y = height / 2;
    const bot = new THREE.Mesh(new THREE.SphereGeometry(radius, 14, 10), material);
    bot.position.y = -height / 2;
    group.add(cyl, top, bot);
    return group;
  }

  class AlienCharacter {
    constructor(scene) {
      this.scene = scene;
      this.group = new THREE.Group();
      this.visualRoot = new THREE.Group();
      this.group.add(this.visualRoot);

      this.animState = 'idle'; // 'idle' | 'mru' | 'celebrate' | 'sad'
      this.stateTimer = 0;
      this.impulseFlash = 0;
      this.stopShieldTimer = 0;
      this.blinkTimer = 2.5;
      this.isBlinking = false;
      this.clock = 0;

      // Trail particles
      this.trailPoints = [];
      this.trailMeshes = [];
      this.trailTimer = 0;

      // Celebration burst particles
      this.burstParticles = [];

      this._buildModel();
      this._buildTrail();
      this.scene.add(this.group);
    }

    _buildModel() {
      const skinMat = new THREE.MeshStandardMaterial({
        color: 0x3ef0a8,
        emissive: 0x0c4a34,
        emissiveIntensity: 0.45,
        roughness: 0.3,
        metalness: 0.15
      });

      const suitMat = new THREE.MeshStandardMaterial({
        color: 0xe6f3ff,
        roughness: 0.28,
        metalness: 0.45
      });

      const suitTrimMat = new THREE.MeshStandardMaterial({
        color: 0x1d3566,
        roughness: 0.35,
        metalness: 0.6
      });

      const glowCyanMat = new THREE.MeshStandardMaterial({
        color: 0x38f3ff,
        emissive: 0x38f3ff,
        emissiveIntensity: 1.4,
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
        emissiveIntensity: 1.8,
        roughness: 0.15
      });

      // Torso
      this.torsoGroup = new THREE.Group();
      this.torsoGroup.position.y = 0.05;
      this.visualRoot.add(this.torsoGroup);

      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.72, 18), suitMat);
      torso.castShadow = true;
      this.torsoGroup.add(torso);

      const belt = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 10, 20), suitTrimMat);
      belt.rotation.x = Math.PI / 2;
      belt.position.y = -0.22;
      this.torsoGroup.add(belt);

      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.055, 10, 20), glowCyanMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.35;
      this.torsoGroup.add(collar);

      // Glowing chest core
      const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), glowCyanMat);
      chestCore.position.set(0, 0.08, 0.31);
      chestCore.scale.set(1, 1.15, 0.5);
      this.torsoGroup.add(chestCore);

      // Zero-G Jetpack (only fires during initial impulse!)
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.22), suitTrimMat);
      pack.position.set(0, 0.06, -0.32);
      this.torsoGroup.add(pack);

      const nozzleL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.16, 12), suitMat);
      nozzleL.position.set(-0.12, -0.18, -0.36);
      const nozzleR = nozzleL.clone();
      nozzleR.position.x = 0.12;
      this.torsoGroup.add(nozzleL, nozzleR);

      // Thruster flame cones (visible ONLY briefly on impulse!)
      const flameMat = new THREE.MeshBasicMaterial({
        color: 0x38f3ff,
        transparent: true,
        opacity: 0.9
      });
      this.flameL = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.55, 12), flameMat);
      this.flameL.rotation.x = Math.PI;
      this.flameL.position.set(-0.12, -0.46, -0.38);
      this.flameL.visible = false;

      this.flameR = this.flameL.clone();
      this.flameR.position.x = 0.12;
      this.flameR.visible = false;
      this.torsoGroup.add(this.flameL, this.flameR);

      // Head Group
      this.headGroup = new THREE.Group();
      this.headGroup.position.set(0, 0.72, 0);
      this.torsoGroup.add(this.headGroup);

      const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 20), skinMat);
      cranium.scale.set(1.06, 0.96, 0.98);
      cranium.castShadow = true;
      this.headGroup.add(cranium);

      // Expressive Eyes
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

      // Friendly smile arc
      const smile = new THREE.Mesh(
        new THREE.TorusGeometry(0.09, 0.018, 8, 16, Math.PI),
        new THREE.MeshBasicMaterial({ color: 0x0a3326 })
      );
      smile.position.set(0, -0.14, 0.37);
      smile.rotation.z = Math.PI;
      this.headGroup.add(smile);

      // Antennae (articulated pivots)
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

      // Arms (articulated shoulders)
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

      // Legs (articulated hips)
      this.legLeft = new THREE.Group();
      this.legLeft.position.set(-0.15, -0.38, 0);
      const legLMesh = createCapsuleMesh(0.095, 0.36, suitMat);
      legLMesh.position.y = -0.2;
      const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.13, 0.26), suitTrimMat);
      bootL.position.set(0, -0.44, 0.04);
      this.legLeft.add(legLMesh, bootL);

      this.legRight = new THREE.Group();
      this.legRight.position.set(0.15, -0.38, 0);
      const legRMesh = createCapsuleMesh(0.095, 0.36, suitMat);
      legRMesh.position.y = -0.2;
      const bootR = bootL.clone();
      this.legRight.add(legRMesh, bootR);
      this.torsoGroup.add(this.legLeft, this.legRight);

      // External Force Stop Shield
      const shieldMat = new THREE.MeshBasicMaterial({
        color: 0xff5b77,
        transparent: true,
        opacity: 0.0,
        wireframe: true
      });
      this.stopShield = new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 1), shieldMat);
      this.stopShield.position.y = 0.2;
      this.stopShield.visible = false;
      this.group.add(this.stopShield);

      // Subtle alien point light
      this.light = new THREE.PointLight(0x38f3ff, 1.1, 10);
      this.light.position.set(0, 1.0, 0.3);
      this.group.add(this.light);
    }

    _buildTrail() {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x38f3ff,
        transparent: true,
        opacity: 0.75
      });
      for (let i = 0; i < 24; i++) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), mat.clone());
        dot.visible = false;
        this.scene.add(dot);
        this.trailMeshes.push({ mesh: dot, life: 0 });
      }
    }

    triggerImpulse() {
      this.impulseFlash = 0.38;
    }

    triggerExternalForceStop() {
      this.stopShieldTimer = 0.75;
      this.stopShield.visible = true;
    }

    triggerCelebrate() {
      this.animState = 'celebrate';
      this.stateTimer = 2.6;
      this._spawnBurst(0x34f5a5, 0xffcb47);
    }

    triggerSad() {
      this.animState = 'sad';
      this.stateTimer = 1.6;
    }

    _spawnBurst(colorA, colorB) {
      for (let i = 0; i < 26; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? colorA : colorB,
          transparent: true,
          opacity: 1
        });
        const p = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), mat);
        p.position.copy(this.group.position).add(new THREE.Vector3(0, 0.6, 0));
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI;
        const speed = 2.8 + Math.random() * 4.2;
        const vel = new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta) * speed,
          Math.cos(phi) * speed + 1.5,
          Math.sin(phi) * Math.sin(theta) * speed
        );
        this.scene.add(p);
        this.burstParticles.push({ mesh: p, vel, life: 1.4 });
      }
    }

    update(dt, isMoving, velocityVec) {
      this.clock += dt;

      // Update special celebration / sad timers
      if (this.stateTimer > 0) {
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          this.animState = isMoving ? 'mru' : 'idle';
          this.antennaGlowMat.color.setHex(0x38f3ff);
          this.antennaGlowMat.emissive.setHex(0x38f3ff);
        }
      } else {
        this.animState = isMoving ? 'mru' : 'idle';
      }

      // Eye blinking
      this.blinkTimer -= dt;
      if (this.blinkTimer <= 0) {
        this.isBlinking = !this.isBlinking;
        this.blinkTimer = this.isBlinking ? 0.12 : 2.2 + Math.random() * 2.8;
      }
      const eyeScaleY = this.isBlinking ? 0.12 : 1.0;
      this.eyeL.scale.y = eyeScaleY;
      this.eyeR.scale.y = eyeScaleY;

      // Impulse thruster burst (ONLY momentarily on impulse, NEVER continuously during MRU!)
      if (this.impulseFlash > 0) {
        this.impulseFlash -= dt;
        const s = Math.max(0.1, this.impulseFlash / 0.38);
        this.flameL.visible = true;
        this.flameR.visible = true;
        this.flameL.scale.set(s, 0.8 + Math.random() * 0.5, s);
        this.flameR.scale.set(s, 0.8 + Math.random() * 0.5, s);
      } else {
        this.flameL.visible = false;
        this.flameR.visible = false;
      }

      // External force stop shield visual
      if (this.stopShieldTimer > 0) {
        this.stopShieldTimer -= dt;
        const t = Math.max(0, this.stopShieldTimer / 0.75);
        this.stopShield.visible = true;
        this.stopShield.rotation.y += dt * 3.5;
        this.stopShield.rotation.x += dt * 2.0;
        this.stopShield.scale.setScalar(0.95 + (1 - t) * 0.35);
        this.stopShield.material.opacity = t * 0.65;
      } else {
        this.stopShield.visible = false;
      }

      // Orient alien along horizontal velocity when in MRU
      if (isMoving) {
        const horizSpeed = Math.hypot(velocityVec.x, velocityVec.z);
        if (horizSpeed > 0.05) {
          const targetYaw = Math.atan2(velocityVec.x, velocityVec.z);
          let diff = targetYaw - this.visualRoot.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.visualRoot.rotation.y += diff * Math.min(1, dt * 12);
        }
      }

      // Character Animations
      const t = this.clock;
      if (this.animState === 'celebrate') {
        this.visualRoot.position.y = Math.sin(t * 9) * 0.28 + 0.2;
        this.visualRoot.rotation.y += dt * 7.5;
        this.torsoGroup.rotation.x = 0;
        this.armLeft.rotation.z = -2.6 + Math.sin(t * 14) * 0.35;
        this.armRight.rotation.z = 2.6 - Math.sin(t * 14) * 0.35;
        this.armLeft.rotation.x = 0;
        this.armRight.rotation.x = 0;
        this.legLeft.rotation.x = Math.sin(t * 12) * 0.4;
        this.legRight.rotation.x = -Math.sin(t * 12) * 0.4;
        this.headGroup.rotation.y = Math.sin(t * 8) * 0.25;
        this.antLeft.rotation.z = 0.35 + Math.sin(t * 18) * 0.28;
        this.antRight.rotation.z = -0.35 - Math.sin(t * 18) * 0.28;
        const flashHex = Math.floor(t * 10) % 2 === 0 ? 0xffcb47 : 0x34f5a5;
        this.antennaGlowMat.color.setHex(flashHex);
        this.antennaGlowMat.emissive.setHex(flashHex);
      } else if (this.animState === 'sad') {
        this.visualRoot.position.y = Math.sin(t * 2.2) * 0.08;
        this.torsoGroup.rotation.x = 0.08;
        this.headGroup.rotation.z = Math.sin(t * 5) * 0.14;
        this.headGroup.rotation.x = 0.18;
        this.armLeft.rotation.z = 0.18;
        this.armRight.rotation.z = -0.18;
        this.antLeft.rotation.z = 0.72;
        this.antRight.rotation.z = -0.72;
        this.antennaGlowMat.color.setHex(0xffcb47);
        this.antennaGlowMat.emissive.setHex(0xffcb47);
      } else if (this.animState === 'mru') {
        // Constant smooth zero-G gliding pose (NO braking or deceleration visuals!)
        this.visualRoot.position.y = Math.sin(t * 3.2) * 0.09;
        this.torsoGroup.rotation.x = 0.28;
        this.headGroup.rotation.x = -0.22;
        this.headGroup.rotation.y = Math.sin(t * 1.6) * 0.14;
        this.headGroup.rotation.z = 0;
        this.armLeft.rotation.x = 0.45 + Math.sin(t * 4.5) * 0.15;
        this.armRight.rotation.x = 0.45 - Math.sin(t * 4.5) * 0.15;
        this.armLeft.rotation.z = 0.35;
        this.armRight.rotation.z = -0.35;
        this.legLeft.rotation.x = 0.35 + Math.sin(t * 4.5) * 0.14;
        this.legRight.rotation.x = 0.35 - Math.sin(t * 4.5) * 0.14;
        this.antLeft.rotation.x = -0.38;
        this.antRight.rotation.x = -0.38;
        this.antLeft.rotation.z = 0.22 + Math.sin(t * 6) * 0.08;
        this.antRight.rotation.z = -0.22 - Math.sin(t * 6) * 0.08;
      } else {
        // Idle zero-G hover: observing the environment & wiggling antennae
        this.visualRoot.position.y = Math.sin(t * 2.1) * 0.14;
        this.torsoGroup.rotation.x = Math.sin(t * 1.4) * 0.04;
        this.headGroup.rotation.x = Math.sin(t * 1.2) * 0.06;
        this.headGroup.rotation.y = Math.sin(t * 0.85) * 0.48;
        this.headGroup.rotation.z = Math.sin(t * 1.1) * 0.06;
        this.armLeft.rotation.z = 0.25 + Math.sin(t * 2.2) * 0.12;
        this.armRight.rotation.z = -0.25 - Math.sin(t * 2.2) * 0.12;
        this.armLeft.rotation.x = Math.sin(t * 1.8) * 0.15;
        this.armRight.rotation.x = -Math.sin(t * 1.8) * 0.15;
        this.legLeft.rotation.x = Math.sin(t * 1.7) * 0.12;
        this.legRight.rotation.x = -Math.sin(t * 1.7) * 0.12;
        this.antLeft.rotation.x = Math.sin(t * 3.4) * 0.16;
        this.antRight.rotation.x = Math.cos(t * 3.4) * 0.16;
        this.antLeft.rotation.z = 0.28 + Math.sin(t * 4.2) * 0.14;
        this.antRight.rotation.z = -0.28 - Math.cos(t * 4.2) * 0.14;
      }

      // Luminous Straight-Line MRU Trail
      if (isMoving) {
        this.trailTimer += dt;
        if (this.trailTimer >= 0.08) {
          this.trailTimer = 0;
          const slot = this.trailMeshes.find(item => item.life <= 0) || this.trailMeshes[0];
          slot.mesh.position.copy(this.group.position);
          slot.mesh.position.y += 0.15;
          slot.mesh.visible = true;
          slot.life = 1.6;
        }
      }

      for (const item of this.trailMeshes) {
        if (item.life > 0) {
          item.life -= dt;
          const ratio = Math.max(0, item.life / 1.6);
          item.mesh.scale.setScalar(ratio * 1.1);
          item.mesh.material.opacity = ratio * 0.7;
          if (item.life <= 0) item.mesh.visible = false;
        }
      }

      // Celebration burst particles
      for (let i = this.burstParticles.length - 1; i >= 0; i--) {
        const bp = this.burstParticles[i];
        bp.life -= dt;
        bp.mesh.position.addScaledVector(bp.vel, dt);
        bp.mesh.rotation.x += dt * 4;
        bp.mesh.rotation.y += dt * 5;
        bp.mesh.material.opacity = Math.max(0, bp.life / 1.4);
        if (bp.life <= 0) {
          this.scene.remove(bp.mesh);
          this.burstParticles.splice(i, 1);
        }
      }
    }
  }

  function createSpaceshipModel(accentHex) {
    const ship = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({
      color: 0xdbeaff,
      roughness: 0.25,
      metalness: 0.65
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 1.1,
      roughness: 0.2
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x0b1d3d,
      roughness: 0.1,
      metalness: 0.9
    });

    const body = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.2, 14), hullMat);
    body.rotation.x = Math.PI / 2;
    ship.add(body);

    const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), glassMat);
    cockpit.scale.set(0.85, 0.65, 1.3);
    cockpit.position.set(0, 0.24, 0.15);
    ship.add(cockpit);

    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.7), hullMat);
    wing.position.set(0, -0.05, -0.35);
    ship.add(wing);

    const strip = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.1, 0.12), accentMat);
    strip.position.set(0, -0.05, -0.68);
    ship.add(strip);

    const engine = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.3, 12), accentMat);
    engine.rotation.x = Math.PI / 2;
    engine.position.set(0, 0, -1.15);
    ship.add(engine);

    return ship;
  }

  window.MRUGame.AlienCharacter = AlienCharacter;
  window.MRUGame.createSpaceshipModel = createSpaceshipModel;
})();

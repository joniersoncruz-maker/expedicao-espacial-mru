(function () {
  window.MRUGame = window.MRUGame || {};

  function makeTextSprite(text, options = {}) {
    const {
      bg = 'rgba(7, 16, 40, 0.85)',
      border = '#38f3ff',
      color = '#ffffff',
      fontSize = 44,
      width = 360,
      height = 110,
      scaleX = 3.2,
      scaleY = 1.0
    } = options;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    // Rounded background
    const r = 22;
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(r, 4);
    ctx.lineTo(width - r, 4);
    ctx.quadraticCurveTo(width - 4, 4, width - 4, r);
    ctx.lineTo(width - 4, height - r);
    ctx.quadraticCurveTo(width - 4, height - 4, width - r, height - 4);
    ctx.lineTo(r, height - 4);
    ctx.quadraticCurveTo(4, height - 4, 4, height - r);
    ctx.lineTo(4, r);
    ctx.quadraticCurveTo(4, 4, r, 4);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = border;
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.font = `800 ${fontSize}px "Segoe UI", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, width / 2, height / 2 + 2);

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(scaleX, scaleY, 1);
    return sprite;
  }

  class SpaceWorld {
    constructor(scene) {
      this.scene = scene;
      this.corridorGates = [];
      this.plaqueObjects = [];
      this.challengeObjects = [];
      this.floatingDecor = [];
      this.orbiters = [];
      this.cruisingShips = [];
      this.stopBarriers = [];
      this.stationScreens = [];
      this.clock = 0;

      // 3D Live Lab Agents (on the Laboratório Espacial corridor: -X from -12 to -72)
      this.labShipA = null;
      this.labShipB = null;

      this._buildLighting();
      this._buildSkyAndCosmos();
      this._buildCentralHub();
      this._buildCorridors();
      this._buildPlaques();
      this._buildChallenges();
      this._buildAlienPlanetScenery();
      this._buildLabLiveAgents();
    }

    _buildLighting() {
      const hemi = new THREE.HemisphereLight(0x88d4ff, 0x1a1040, 1.0);
      this.scene.add(hemi);

      const dir = new THREE.DirectionalLight(0xffffff, 1.15);
      dir.position.set(45, 70, 35);
      this.scene.add(dir);

      const rim = new THREE.DirectionalLight(0x9b5dff, 0.55);
      rim.position.set(-50, 30, -40);
      this.scene.add(rim);

      const hubLight = new THREE.PointLight(0x38f3ff, 1.8, 35);
      hubLight.position.set(0, 7, 0);
      this.scene.add(hubLight);
    }

    _buildSkyAndCosmos() {
      this.scene.fog = new THREE.FogExp2(0x050819, 0.0042);

      // Multi-color Starfield
      const starCount = 2400;
      const positions = new Float32Array(starCount * 3);
      const colors = new Float32Array(starCount * 3);
      const palette = [
        new THREE.Color(0xffffff),
        new THREE.Color(0x8beeff),
        new THREE.Color(0xd29bff),
        new THREE.Color(0xffe194)
      ];

      for (let i = 0; i < starCount; i++) {
        const radius = 140 + Math.random() * 190;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = radius * Math.cos(phi);
        positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);

        const c = palette[Math.floor(Math.random() * palette.length)];
        colors[i * 3] = c.r;
        colors[i * 3 + 1] = c.g;
        colors[i * 3 + 2] = c.b;
      }

      const starGeo = new THREE.BufferGeometry();
      starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      const starMat = new THREE.PointsMaterial({
        size: 1.4,
        vertexColors: true,
        transparent: true,
        opacity: 0.92
      });
      this.starField = new THREE.Points(starGeo, starMat);
      this.scene.add(this.starField);

      // Ambient drifting luminous particles around the playable zone
      const dustCount = 420;
      const dPos = new Float32Array(dustCount * 3);
      for (let i = 0; i < dustCount; i++) {
        dPos[i * 3] = (Math.random() - 0.5) * 160;
        dPos[i * 3 + 1] = -8 + Math.random() * 44;
        dPos[i * 3 + 2] = (Math.random() - 0.5) * 160;
      }
      const dustGeo = new THREE.BufferGeometry();
      dustGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
      const dustMat = new THREE.PointsMaterial({
        color: 0x56f5ff,
        size: 0.45,
        transparent: true,
        opacity: 0.65
      });
      this.cosmicDust = new THREE.Points(dustGeo, dustMat);
      this.scene.add(this.cosmicDust);

      // Giant Ringed Alien Planet in Sky
      const planetGroup = new THREE.Group();
      planetGroup.position.set(-95, 65, -135);
      const planet = new THREE.Mesh(
        new THREE.SphereGeometry(26, 32, 32),
        new THREE.MeshStandardMaterial({
          color: 0x4b2896,
          emissive: 0x1b0b42,
          roughness: 0.6
        })
      );
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(33, 50, 48),
        new THREE.MeshBasicMaterial({
          color: 0x4be8ff,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.42
        })
      );
      ring.rotation.x = Math.PI / 2.6;
      ring.rotation.y = 0.3;
      planetGroup.add(planet, ring);
      this.scene.add(planetGroup);
      this.bgPlanet = planetGroup;

      // Second Warm Alien Moon
      const moon = new THREE.Mesh(
        new THREE.SphereGeometry(12, 24, 24),
        new THREE.MeshStandardMaterial({
          color: 0xff7b9c,
          emissive: 0x451226,
          roughness: 0.7
        })
      );
      moon.position.set(115, 58, -90);
      this.scene.add(moon);

      // Distant Spiral Galaxy Disc
      const galCanvas = document.createElement('canvas');
      galCanvas.width = 256;
      galCanvas.height = 256;
      const gctx = galCanvas.getContext('2d');
      const grad = gctx.createRadialGradient(128, 128, 6, 128, 128, 124);
      grad.addColorStop(0, 'rgba(255, 245, 210, 0.95)');
      grad.addColorStop(0.28, 'rgba(195, 110, 255, 0.65)');
      grad.addColorStop(0.6, 'rgba(56, 243, 255, 0.25)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      gctx.fillStyle = grad;
      gctx.fillRect(0, 0, 256, 256);

      const galaxy = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: new THREE.CanvasTexture(galCanvas),
          transparent: true,
          blending: THREE.AdditiveBlending
        })
      );
      galaxy.position.set(95, 72, 120);
      galaxy.scale.set(95, 55, 1);
      this.scene.add(galaxy);
    }

    _buildCentralHub() {
      const hubGroup = new THREE.Group();

      // Main floating octagonal deck
      const deckMat = new THREE.MeshStandardMaterial({
        color: 0x101c3d,
        roughness: 0.35,
        metalness: 0.65
      });
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(12.5, 10.5, 1.4, 8), deckMat);
      deck.position.y = -0.7;
      hubGroup.add(deck);

      // Luminous concentric deck rings
      const ringMat = new THREE.MeshBasicMaterial({ color: 0x38f3ff, transparent: true, opacity: 0.75 });
      const outerRing = new THREE.Mesh(new THREE.RingGeometry(11.6, 12.1, 32), ringMat);
      outerRing.rotation.x = -Math.PI / 2;
      outerRing.position.y = 0.03;
      hubGroup.add(outerRing);

      const innerRing = new THREE.Mesh(new THREE.RingGeometry(4.2, 4.5, 32), ringMat);
      innerRing.rotation.x = -Math.PI / 2;
      innerRing.position.y = 0.03;
      hubGroup.add(innerRing);

      // Central floating holographic MRU emblem above hub
      const emblem = new THREE.Mesh(
        new THREE.TorusKnotGeometry(1.1, 0.18, 64, 12),
        new THREE.MeshStandardMaterial({
          color: 0x38f3ff,
          emissive: 0x178cff,
          emissiveIntensity: 0.85,
          roughness: 0.15,
          metalness: 0.8
        })
      );
      emblem.position.set(0, 7.2, 0);
      hubGroup.add(emblem);
      this.hubEmblem = emblem;

      // Floating directional signposts for the 4 corridors
      const signs = [
        { text: '🟢 NÍVEL 1: MRU (0–50 m)', pos: [0, 4.8, -11.2], border: '#34f5a5' },
        { text: '🟣 NÍVEL 2: CÁLCULOS (0–50 m)', pos: [11.2, 4.8, 0], border: '#d06bff' },
        { text: '🟡 NÍVEL 3: GRÁFICOS (0–50 m)', pos: [0, 4.8, 11.2], border: '#ffcb47' },
        { text: '🔬 LABORATÓRIO ESPACIAL (0–60 m)', pos: [-11.2, 4.8, 0], border: '#38f3ff' }
      ];
      signs.forEach(s => {
        const sp = makeTextSprite(s.text, {
          border: s.border,
          fontSize: 30,
          width: 490,
          height: 86,
          scaleX: 5.2,
          scaleY: 0.95
        });
        sp.position.set(s.pos[0], s.pos[1], s.pos[2]);
        hubGroup.add(sp);
      });

      this.scene.add(hubGroup);
    }

    _buildCorridors() {
      const corridors = window.MRUGame.DATA.CORRIDORS;

      corridors.forEach(c => {
        const group = new THREE.Group();
        const isX = Math.abs(c.dir.x) > 0.5;
        const len = c.length + 6; // extra landing buffer at end

        // Deck surface
        const deckGeo = new THREE.BoxGeometry(
          isX ? len : c.width,
          0.7,
          isX ? c.width : len
        );
        const deckMat = new THREE.MeshStandardMaterial({
          color: 0x0d1938,
          roughness: 0.35,
          metalness: 0.6
        });
        const deck = new THREE.Mesh(deckGeo, deckMat);
        deck.position.set(
          c.origin.x + c.dir.x * (len / 2 - 2),
          -0.35,
          c.origin.z + c.dir.z * (len / 2 - 2)
        );
        group.add(deck);

        // Luminous straight guide rails (emphasizing perfectly straight MRU trajectory!)
        const railMat = new THREE.MeshBasicMaterial({ color: c.color });
        const offsets = c.id === 'lab' ? [-2.6, 2.6, -c.width / 2 + 0.25, c.width / 2 - 0.25] : [0, -c.width / 2 + 0.25, c.width / 2 - 0.25];
        offsets.forEach((off, idx) => {
          const thickness = idx === 0 && c.id !== 'lab' ? 0.28 : 0.16;
          const railGeo = new THREE.BoxGeometry(
            isX ? len : thickness,
            0.08,
            isX ? thickness : len
          );
          const rail = new THREE.Mesh(railGeo, railMat);
          rail.position.set(
            c.origin.x + c.dir.x * (len / 2 - 2) + (isX ? 0 : off),
            0.04,
            c.origin.z + c.dir.z * (len / 2 - 2) + (isX ? off : 0)
          );
          group.add(rail);
        });

        // Distance Sensor Portals: 0 m, 10 m, 20 m, 30 m, 40 m, 50 m (and 60 m for Lab)
        for (let m = 0; m <= c.length; m += 10) {
          const gx = c.origin.x + c.dir.x * m;
          const gz = c.origin.z + c.dir.z * m;

          const gateGroup = new THREE.Group();
          gateGroup.position.set(gx, 0, gz);
          if (isX) gateGroup.rotation.y = Math.PI / 2;

          const pillarMat = new THREE.MeshStandardMaterial({
            color: 0x1e2e5c,
            metalness: 0.7,
            roughness: 0.25
          });
          const archGlowMat = new THREE.MeshStandardMaterial({
            color: c.color,
            emissive: c.color,
            emissiveIntensity: 1.1,
            roughness: 0.2
          });

          const halfW = c.width / 2 - 0.35;
          const pillarL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 4.8, 10), pillarMat);
          pillarL.position.set(-halfW, 2.4, 0);
          const pillarR = pillarL.clone();
          pillarR.position.x = halfW;

          const topBeam = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.5, 0.24, 0.28), archGlowMat);
          topBeam.position.set(0, 4.8, 0);

          // Floor measurement line
          const line = new THREE.Mesh(
            new THREE.BoxGeometry(halfW * 2, 0.06, 0.2),
            new THREE.MeshBasicMaterial({ color: 0xffffff })
          );
          line.position.set(0, 0.05, 0);

          // Holographic Distance Label ("0 m", "10 m", ...)
          const label = makeTextSprite(`${m} m`, {
            border: c.cssColor,
            fontSize: 48,
            width: 240,
            height: 96,
            scaleX: 2.3,
            scaleY: 0.95
          });
          label.position.set(0, 5.75, 0);

          gateGroup.add(pillarL, pillarR, topBeam, line, label);
          group.add(gateGroup);

          this.corridorGates.push({
            corridorId: c.id,
            corridorName: c.shortName,
            meters: m,
            stepIndex: m / 10,
            x: gx,
            z: gz,
            dir: c.dir,
            topBeam,
            baseColor: c.color,
            flashTimer: 0,
            cooldown: 0
          });
        }

        // Monitoring Station with live Chronometer & Position Sensor at 25 m side
        const stX = c.origin.x + c.dir.x * 25 + (isX ? 0 : c.width / 2 + 2.4);
        const stZ = c.origin.z + c.dir.z * 25 + (isX ? -(c.width / 2 + 2.4) : 0);
        this._buildMonitoringStation(stX, stZ, c);

        // External Force Stop Barrier at the far end of the corridor (length + 3 m)
        const bx = c.origin.x + c.dir.x * (c.length + 3.2);
        const bz = c.origin.z + c.dir.z * (c.length + 3.2);
        const barrierGroup = new THREE.Group();
        barrierGroup.position.set(bx, 2.5, bz);
        if (isX) barrierGroup.rotation.y = Math.PI / 2;

        const fieldMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(c.width, 5.0),
          new THREE.MeshBasicMaterial({
            color: 0xff5b77,
            transparent: true,
            opacity: 0.24,
            side: THREE.DoubleSide
          })
        );
        const fieldWire = new THREE.Mesh(
          new THREE.PlaneGeometry(c.width, 5.0, 8, 4),
          new THREE.MeshBasicMaterial({
            color: 0xff8da1,
            wireframe: true,
            transparent: true,
            opacity: 0.55
          })
        );
        const barrierLabel = makeTextSprite('⚡ BARREIRA DE FORÇA EXTERNA', {
          border: '#ff5b77',
          fontSize: 26,
          width: 480,
          height: 80,
          scaleX: 4.5,
          scaleY: 0.78
        });
        barrierLabel.position.set(0, 3.3, 0);

        barrierGroup.add(fieldMesh, fieldWire, barrierLabel);
        group.add(barrierGroup);

        this.stopBarriers.push({
          corridorId: c.id,
          x: bx,
          z: bz,
          dir: c.dir,
          width: c.width,
          mesh: fieldMesh,
          cooldown: 0
        });

        this.scene.add(group);
      });
    }

    _buildMonitoringStation(x, z, corridor) {
      const station = new THREE.Group();
      station.position.set(x, 0, z);

      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(1.7, 2.0, 0.8, 8),
        new THREE.MeshStandardMaterial({ color: 0x16254e, metalness: 0.65, roughness: 0.3 })
      );
      base.position.y = 0.4;
      station.add(base);

      const mast = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.22, 3.2, 10),
        new THREE.MeshStandardMaterial({ color: 0x3b538a, metalness: 0.7, roughness: 0.25 })
      );
      mast.position.y = 2.0;
      station.add(mast);

      const dish = new THREE.Mesh(
        new THREE.ConeGeometry(0.65, 0.45, 16, 1, true),
        new THREE.MeshStandardMaterial({
          color: corridor.color,
          emissive: corridor.color,
          emissiveIntensity: 0.5,
          side: THREE.DoubleSide
        })
      );
      dish.position.y = 3.8;
      dish.rotation.x = Math.PI * 0.8;
      station.add(dish);

      // Dynamic canvas screen showing live chronometer & position
      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = 140;
      const ctx = canvas.getContext('2d');
      const tex = new THREE.CanvasTexture(canvas);
      const screen = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
      screen.position.set(0, 2.7, 0);
      screen.scale.set(3.4, 1.5, 1);
      station.add(screen);

      this.stationScreens.push({
        corridorId: corridor.id,
        color: corridor.cssColor,
        canvas,
        ctx,
        tex,
        dish
      });

      this.scene.add(station);
    }

    updateMonitoringScreens(corridorId, posMeters, timeSec, speed) {
      for (const st of this.stationScreens) {
        const ctx = st.ctx;
        ctx.clearRect(0, 0, 320, 140);
        ctx.fillStyle = 'rgba(6, 15, 38, 0.9)';
        ctx.fillRect(4, 4, 312, 132);
        ctx.strokeStyle = st.color;
        ctx.lineWidth = 4;
        ctx.strokeRect(4, 4, 312, 132);

        ctx.fillStyle = st.color;
        ctx.font = 'bold 20px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('ESTAÇÃO DE MONITORAMENTO', 160, 32);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 26px monospace';
        const isActive = corridorId === st.corridorId;
        const sVal = isActive ? `${posMeters.toFixed(1)} m` : '-- m';
        const tVal = isActive ? `${timeSec.toFixed(1)} s` : '-- s';
        const vVal = isActive ? `${speed.toFixed(1)} m/s` : 'a = 0';
        ctx.fillText(`S: ${sVal}   t: ${tVal}`, 160, 78);

        ctx.fillStyle = '#34f5a5';
        ctx.font = 'bold 22px monospace';
        ctx.fillText(`v = ${vVal}`, 160, 114);
        st.tex.needsUpdate = true;
      }
    }

    _buildPlaques() {
      const plaques = window.MRUGame.DATA.PLAQUES;
      plaques.forEach(p => {
        const g = new THREE.Group();
        g.position.set(p.pos.x, 0, p.pos.z);

        const ped = new THREE.Mesh(
          new THREE.CylinderGeometry(0.55, 0.72, 0.5, 8),
          new THREE.MeshStandardMaterial({ color: 0x1a2c59, metalness: 0.7, roughness: 0.25 })
        );
        ped.position.y = 0.25;
        g.add(ped);

        const holo = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.52, 0),
          new THREE.MeshStandardMaterial({
            color: p.color,
            emissive: p.color,
            emissiveIntensity: 1.1,
            roughness: 0.15,
            transparent: true,
            opacity: 0.9
          })
        );
        holo.position.y = 1.65;
        g.add(holo);

        const ring = new THREE.Mesh(
          new THREE.RingGeometry(1.15, 1.38, 28),
          new THREE.MeshBasicMaterial({
            color: p.color,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.7
          })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.06;
        g.add(ring);

        const label = makeTextSprite('📘 Placa Informativa', {
          border: '#' + p.color.toString(16).padStart(6, '0'),
          fontSize: 28,
          width: 340,
          height: 76,
          scaleX: 2.7,
          scaleY: 0.65
        });
        label.position.set(0, 2.75, 0);
        g.add(label);

        this.scene.add(g);
        this.plaqueObjects.push({
          data: p,
          group: g,
          holo,
          ring,
          triggeredRecently: false
        });
      });
    }

    _buildChallenges() {
      const challenges = window.MRUGame.DATA.CHALLENGES;
      challenges.forEach(ch => {
        const g = new THREE.Group();
        g.position.set(ch.pos.x, 0, ch.pos.z);

        const geom = ch.isSpecial
          ? new THREE.IcosahedronGeometry(0.82, 0)
          : new THREE.DodecahedronGeometry(0.68, 0);

        const mat = new THREE.MeshStandardMaterial({
          color: ch.color,
          emissive: ch.color,
          emissiveIntensity: 1.05,
          roughness: 0.2,
          metalness: 0.35
        });
        const beacon = new THREE.Mesh(geom, mat);
        beacon.position.y = 2.05;
        g.add(beacon);

        const halo = new THREE.Mesh(
          new THREE.TorusGeometry(1.05, 0.06, 10, 28),
          new THREE.MeshBasicMaterial({ color: ch.color })
        );
        halo.position.y = 2.05;
        g.add(halo);

        const floorRing = new THREE.Mesh(
          new THREE.RingGeometry(1.5, 1.85, 32),
          new THREE.MeshBasicMaterial({
            color: ch.color,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.72
          })
        );
        floorRing.rotation.x = -Math.PI / 2;
        floorRing.position.y = 0.08;
        g.add(floorRing);

        const shortTitle = ch.isSpecial ? `⭐ Missão Esp. Nível ${ch.level}` : ch.title.split(':')[0];
        const label = makeTextSprite(shortTitle, {
          border: '#' + ch.color.toString(16).padStart(6, '0'),
          fontSize: 30,
          width: 380,
          height: 82,
          scaleX: 3.1,
          scaleY: 0.7
        });
        label.position.set(0, 3.45, 0);
        g.add(label);

        this.scene.add(g);
        this.challengeObjects.push({
          data: ch,
          group: g,
          beacon,
          halo,
          floorRing,
          label,
          completed: false,
          inZone: false
        });
      });
    }

    markChallengeCompleted(challengeId) {
      const obj = this.challengeObjects.find(c => c.data.id === challengeId);
      if (!obj || obj.completed) return;
      obj.completed = true;
      obj.beacon.material.color.setHex(0x34f5a5);
      obj.beacon.material.emissive.setHex(0x34f5a5);
      obj.halo.material.color.setHex(0x34f5a5);
      obj.floorRing.material.color.setHex(0x34f5a5);

      // Update floating sprite to show completed checkmark
      obj.group.remove(obj.label);
      const newLabel = makeTextSprite(`✅ ${obj.data.title.split(':')[0]}`, {
        border: '#34f5a5',
        color: '#34f5a5',
        fontSize: 30,
        width: 380,
        height: 82,
        scaleX: 3.1,
        scaleY: 0.7
      });
      newLabel.position.set(0, 3.45, 0);
      obj.group.add(newLabel);
      obj.label = newLabel;
    }

    _buildAlienPlanetScenery() {
      // 1. Floating mountains & suspended rocky islands around the corridors
      const rockPositions = [
        { x: -24, y: 6, z: -26, s: 5.5, crystal: 0x34f5a5 },
        { x: 26, y: 9, z: -32, s: 6.8, crystal: 0x38f3ff },
        { x: 34, y: 4, z: 24, s: 5.8, crystal: 0xd06bff },
        { x: -28, y: 8, z: 30, s: 6.2, crystal: 0xffcb47 },
        { x: 52, y: 14, z: -24, s: 7.4, crystal: 0xf45bff },
        { x: -55, y: 12, z: -28, s: 7.0, crystal: 0x38f3ff },
        { x: -48, y: 7, z: 28, s: 5.4, crystal: 0x34f5a5 },
        { x: 24, y: -6, z: 54, s: 6.0, crystal: 0xffcb47 },
        { x: -22, y: 15, z: -56, s: 6.4, crystal: 0x34f5a5 },
        { x: 64, y: 8, z: 26, s: 5.5, crystal: 0xd06bff }
      ];

      const rockMat = new THREE.MeshStandardMaterial({
        color: 0x26204f,
        roughness: 0.85,
        metalness: 0.15,
        flatShading: true
      });

      rockPositions.forEach((rp, idx) => {
        const island = new THREE.Group();
        island.position.set(rp.x, rp.y, rp.z);

        // Inverted mountain cone + rocky crown
        const baseRock = new THREE.Mesh(new THREE.ConeGeometry(rp.s, rp.s * 1.45, 7), rockMat);
        baseRock.rotation.x = Math.PI;
        island.add(baseRock);

        const cap = new THREE.Mesh(
          new THREE.DodecahedronGeometry(rp.s * 0.72, 0),
          new THREE.MeshStandardMaterial({ color: 0x332c6b, roughness: 0.8, flatShading: true })
        );
        cap.scale.set(1.3, 0.45, 1.3);
        cap.position.y = rp.s * 0.65;
        island.add(cap);

        // Glowing crystal cluster on top
        const crysMat = new THREE.MeshStandardMaterial({
          color: rp.crystal,
          emissive: rp.crystal,
          emissiveIntensity: 1.0,
          roughness: 0.15
        });
        for (let k = 0; k < 3; k++) {
          const h = rp.s * (0.45 + k * 0.18);
          const c = new THREE.Mesh(new THREE.OctahedronGeometry(rp.s * 0.16, 0), crysMat);
          c.scale.set(1, h / (rp.s * 0.3), 1);
          c.position.set((k - 1) * rp.s * 0.28, rp.s * 0.95 + h * 0.3, (k % 2 - 0.5) * 1.2);
          c.rotation.z = (k - 1) * 0.22;
          island.add(c);
        }

        // Alien glowing mushroom-flora on island
        const stem = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.26, 2.2, 8),
          new THREE.MeshStandardMaterial({ color: 0x9cf7ff, emissive: 0x165e70 })
        );
        stem.position.set(rp.s * 0.35, rp.s * 0.9 + 1.0, 0.6);
        const capFlora = new THREE.Mesh(
          new THREE.SphereGeometry(1.1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
          new THREE.MeshStandardMaterial({
            color: rp.crystal,
            emissive: rp.crystal,
            emissiveIntensity: 0.8
          })
        );
        capFlora.position.set(rp.s * 0.35, rp.s * 0.9 + 2.0, 0.6);
        island.add(stem, capFlora);

        this.scene.add(island);
        this.floatingDecor.push({
          mesh: island,
          baseY: rp.y,
          amp: 0.7 + (idx % 3) * 0.35,
          speed: 0.45 + (idx % 4) * 0.15,
          phase: idx * 1.2,
          rotSpeed: 0.04 * (idx % 2 === 0 ? 1 : -1)
        });
      });

      // 2. Small floating zero-G cubes & crystals near corridors (proving zero gravity!)
      const zeroGColors = [0x38f3ff, 0x34f5a5, 0xf45bff, 0xffcb47];
      for (let i = 0; i < 24; i++) {
        const angle = (i / 24) * Math.PI * 2;
        const dist = 17 + (i % 5) * 11;
        const x = Math.cos(angle) * dist;
        const z = Math.sin(angle) * dist;
        const y = 3.5 + (i % 4) * 3.2;

        const mat = new THREE.MeshStandardMaterial({
          color: zeroGColors[i % zeroGColors.length],
          emissive: zeroGColors[i % zeroGColors.length],
          emissiveIntensity: 0.55,
          roughness: 0.25,
          metalness: 0.5
        });
        const obj = new THREE.Mesh(
          i % 2 === 0 ? new THREE.OctahedronGeometry(0.65, 0) : new THREE.BoxGeometry(0.95, 0.95, 0.95),
          mat
        );
        obj.position.set(x, y, z);
        this.scene.add(obj);
        this.floatingDecor.push({
          mesh: obj,
          baseY: y,
          amp: 0.55,
          speed: 0.9 + (i % 3) * 0.3,
          phase: i * 0.7,
          rotSpeed: 0.6
        });
      }

      // 3. Orbiting Satellites & Mini Research Stations
      for (let i = 0; i < 5; i++) {
        const sat = new THREE.Group();
        const body = new THREE.Mesh(
          new THREE.CylinderGeometry(0.55, 0.55, 1.4, 12),
          new THREE.MeshStandardMaterial({ color: 0xd6e6ff, metalness: 0.8, roughness: 0.2 })
        );
        const panelMat = new THREE.MeshStandardMaterial({
          color: 0x1a56db,
          emissive: 0x0b2a75,
          metalness: 0.7,
          roughness: 0.2
        });
        const pL = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 1.0), panelMat);
        pL.position.x = -1.9;
        const pR = pL.clone();
        pR.position.x = 1.9;
        const beacon = new THREE.Mesh(
          new THREE.SphereGeometry(0.22, 10, 10),
          new THREE.MeshBasicMaterial({ color: 0x38f3ff })
        );
        beacon.position.y = 0.9;
        sat.add(body, pL, pR, beacon);
        this.scene.add(sat);

        this.orbiters.push({
          mesh: sat,
          radius: 46 + i * 11,
          height: 18 + i * 4.5,
          angle: i * 1.3,
          speed: 0.14 + i * 0.03
        });
      }

      // 4. Overhead MRU Spaceships flying in straight lines at constant speed!
      const shipColors = [0x38f3ff, 0xf45bff, 0xffcb47];
      for (let i = 0; i < 3; i++) {
        const ship = window.MRUGame.createSpaceshipModel(shipColors[i]);
        ship.scale.setScalar(1.35);
        this.scene.add(ship);
        this.cruisingShips.push({
          mesh: ship,
          axis: i % 2 === 0 ? 'x' : 'z',
          fixedCoord: (i - 1) * 34,
          height: 22 + i * 6,
          pos: -90 + i * 45,
          speed: 10 + i * 4 // constant MRU speed!
        });
      }
    }

    _buildLabLiveAgents() {
      // Twin 3D spaceships positioned on the Laboratório Espacial corridor (-X axis: x = -12 is 0 m, x = -72 is 60 m)
      this.labShipA = window.MRUGame.createSpaceshipModel(0x38f3ff);
      this.labShipA.rotation.y = -Math.PI / 2;
      this.labShipA.position.set(-12, 1.5, -2.6);
      const labelA = makeTextSprite('Nave A', {
        border: '#38f3ff',
        fontSize: 34,
        width: 220,
        height: 76,
        scaleX: 2.0,
        scaleY: 0.65
      });
      labelA.position.set(0, 1.7, 0);
      this.labShipA.add(labelA);
      this.scene.add(this.labShipA);

      this.labShipB = window.MRUGame.createSpaceshipModel(0xf45bff);
      this.labShipB.rotation.y = -Math.PI / 2;
      this.labShipB.position.set(-12, 1.5, 2.6);
      const labelB = makeTextSprite('Nave B', {
        border: '#f45bff',
        fontSize: 34,
        width: 220,
        height: 76,
        scaleX: 2.0,
        scaleY: 0.65
      });
      labelB.position.set(0, 1.7, 0);
      this.labShipB.add(labelB);
      this.scene.add(this.labShipB);
    }

    updateLabAgents3D(sA, vA, sB, vB, showB) {
      if (this.labShipA) {
        const clampedA = Math.max(-2, Math.min(62, sA));
        this.labShipA.position.set(-12 - clampedA, 1.5, -2.6);
        this.labShipA.rotation.y = vA >= 0 ? -Math.PI / 2 : Math.PI / 2;
      }
      if (this.labShipB) {
        this.labShipB.visible = showB;
        const clampedB = Math.max(-2, Math.min(62, sB));
        this.labShipB.position.set(-12 - clampedB, 1.5, 2.6);
        this.labShipB.rotation.y = vB >= 0 ? -Math.PI / 2 : Math.PI / 2;
      }
    }

    update(dt) {
      this.clock += dt;

      if (this.hubEmblem) {
        this.hubEmblem.rotation.y += dt * 0.65;
        this.hubEmblem.rotation.x += dt * 0.35;
      }
      if (this.bgPlanet) {
        this.bgPlanet.rotation.y += dt * 0.04;
      }
      if (this.cosmicDust) {
        this.cosmicDust.rotation.y += dt * 0.015;
      }

      // Floating mountains & zero-G objects
      for (const item of this.floatingDecor) {
        item.mesh.position.y = item.baseY + Math.sin(this.clock * item.speed + item.phase) * item.amp;
        item.mesh.rotation.y += dt * item.rotSpeed;
      }

      // Orbiting satellites
      for (const orb of this.orbiters) {
        orb.angle += dt * orb.speed;
        orb.mesh.position.set(
          Math.cos(orb.angle) * orb.radius,
          orb.height + Math.sin(orb.angle * 2) * 1.8,
          Math.sin(orb.angle) * orb.radius
        );
        orb.mesh.rotation.y = -orb.angle;
      }

      // Straight-line MRU spaceships overhead
      for (const cs of this.cruisingShips) {
        cs.pos += cs.speed * dt;
        if (cs.pos > 105) cs.pos = -105;
        if (cs.axis === 'x') {
          cs.mesh.position.set(cs.pos, cs.height, cs.fixedCoord);
          cs.mesh.rotation.y = Math.PI / 2;
        } else {
          cs.mesh.position.set(cs.fixedCoord, cs.height, cs.pos);
          cs.mesh.rotation.y = 0;
        }
      }

      // Rotate plaque holograms & challenge beacons
      for (const p of this.plaqueObjects) {
        p.holo.rotation.y += dt * 1.4;
        p.holo.position.y = 1.65 + Math.sin(this.clock * 2.5 + p.data.pos.x) * 0.16;
      }

      for (const ch of this.challengeObjects) {
        ch.beacon.rotation.y += dt * 1.5;
        ch.beacon.rotation.x += dt * 0.7;
        ch.halo.rotation.z += dt * 1.2;
        ch.halo.rotation.x = Math.PI / 2 + Math.sin(this.clock * 2) * 0.35;
      }

      // Monitoring station radar dishes
      for (const st of this.stationScreens) {
        st.dish.rotation.y += dt * 0.8;
      }

      // Gate sensor flash cooldowns
      for (const g of this.corridorGates) {
        if (g.cooldown > 0) g.cooldown -= dt;
        if (g.flashTimer > 0) {
          g.flashTimer -= dt;
          g.topBeam.material.emissiveIntensity = 1.1 + (g.flashTimer / 0.8) * 3.0;
        } else {
          g.topBeam.material.emissiveIntensity = 1.1;
        }
      }

      for (const b of this.stopBarriers) {
        if (b.cooldown > 0) b.cooldown -= dt;
        b.mesh.material.opacity = 0.2 + Math.sin(this.clock * 3.5) * 0.06;
      }
    }
  }

  window.MRUGame.SpaceWorld = SpaceWorld;
})();

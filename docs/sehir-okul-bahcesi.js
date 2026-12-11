'use strict';

window.SehirOkulBahcesi = (() => {
  const yard = { left: -67, right: -13, north: -68, south: -47.35 };
  const target = Object.freeze({ label: 'Okul Bahçesi', x: -40, z: -55 });
  const court = { x: -51, z: -59, width: 25, depth: 12.5 };
  const practice = { x: -26, z: -59.1, width: 12, depth: 10.1 };
  const games = {
    ball: {
      title: 'Arkadaşlarla paslaş',
      lead: 'Ok yeşil alana geldiğinde Ece’ye pas ver. Ece topu sana geri gönderecek.',
      action: 'Pas ver', success: 'Ece pası aldı.', miss: 'Pası kaçırdın.', total: 7,
      speed: .73, sweet: [.59, .83], span: .125, center: court, radius: 13.4,
    },
    spar: {
      title: 'Antrenman maçı',
      lead: 'Arda’yla yedi turluk bir refleks maçı yap. Ok yeşil alandayken dokun ve puanı al.',
      action: 'Karşılık ver', success: 'Puan senin.', miss: 'Puan Arda’nın.', total: 7,
      speed: .89, sweet: [.62, .87], span: .092, center: practice, radius: 10.4,
    },
  };

  const contains = (x, z) => x >= yard.left && x <= yard.right && z >= yard.north && z <= yard.south;

  function random(seed) {
    return () => ((seed = Math.imul(1664525, seed) + 1013904223 | 0) >>> 0) / 4294967296;
  }

  function lawnMap(T) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const brush = canvas.getContext('2d');
    const pixels = brush.createImageData(256, 256);
    const roll = random(18942);
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 256; x++) {
        const scatter = (roll() - .5) * 37;
        const shade = Math.cos(x * Math.PI / 64) * 5 + Math.sin(y * Math.PI / 42) * 6;
        pixels.data.set([75 + scatter + shade, 111 + scatter + shade, 46 + scatter * .58 + shade, 255], (y * 256 + x) * 4);
      }
    }
    brush.putImageData(pixels, 0, 0);
    brush.lineWidth = .8;
    for (let i = 0; i < 1850; i++) {
      const x = roll() * 256, y = roll() * 256;
      brush.strokeStyle = ['#5f8b48b7', '#b1ad687e', '#26492983'][i % 3];
      brush.beginPath();
      brush.moveTo(x, y);
      brush.lineTo(x + roll() * 3 - 1.5, y + 1 + roll() * 4);
      brush.stroke();
    }
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.repeat.set(12.5, 5);
    return texture;
  }

  function shadowMap(T) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const brush = canvas.getContext('2d');
    const shade = brush.createRadialGradient(32, 32, 4, 32, 32, 32);
    shade.addColorStop(0, '#25302073');
    shade.addColorStop(.67, '#26322032');
    shade.addColorStop(1, '#26322000');
    brush.fillStyle = shade;
    brush.fillRect(0, 0, 64, 64);
    return new T.CanvasTexture(canvas);
  }

  function palmTrunk(T) {
    const vertices = [], colors = [], faces = [];
    const sides = 10, rings = 38;
    const roll = random(4723);
    const sand = new T.Color('#82694f');
    const light = new T.Color();
    for (let index = 0; index <= rings; index++) {
      const t = index / rings;
      const radius = .235 + .17 * (1 - t) ** 4 + (index % 3 === 0 ? .032 : -.013);
      for (let side = 0; side < sides; side++) {
        const a = side * Math.PI * 2 / sides;
        vertices.push(Math.sin(a) * radius + t * t * .52, t * 8.25, Math.cos(a) * radius + Math.sin(t * Math.PI) * .2);
        light.copy(sand).multiplyScalar((index % 3 === 0 ? 1.07 : .78) + roll() * .24);
        colors.push(light.r, light.g, light.b);
        if (index < rings) {
          const b = index * sides + side;
          const c = index * sides + (side + 1) % sides;
          faces.push(b, c, b + sides, c, c + sides, b + sides);
        }
      }
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geometry.setIndex(faces);
    geometry.computeVertexNormals();
    return geometry;
  }

  function palmCrown(T) {
    const vertices = [], colors = [];
    const mature = new T.Color('#477642');
    const young = new T.Color('#7b9c53');
    const dry = new T.Color('#9c8355');
    const roll = random(6817);
    const a = new T.Vector3(), b = new T.Vector3(), tip = new T.Vector3();
    function triangle(v1, v2, v3, color, brightness) {
      vertices.push(v1.x, v1.y, v1.z, v2.x, v2.y, v2.z, v3.x, v3.y, v3.z);
      for (const shade of [.91, .96, brightness]) colors.push(color.r * shade, color.g * shade, color.b * shade);
    }
    const base = new T.Vector3(.52, 8.17, 0);
    for (let i = 0; i < 18; i++) {
      const angle = i * 2.399963;
      const droop = i < 4;
      const stalk = 1.13 + roll() * .76;
      const reach = 1.46 + roll() * .69;
      const rise = droop ? -.87 - roll() * .24 : roll() * 1.08 + .26;
      const x = Math.cos(angle), z = Math.sin(angle);
      const center = new T.Vector3(base.x + x * stalk, base.y + rise, base.z + z * stalk);
      const color = droop ? dry : i % 4 === 0 ? young : mature;
      a.set(center.x + z * .037, center.y, center.z - x * .037);
      b.set(center.x - z * .037, center.y, center.z + x * .037);
      triangle(base, a, b, color, 1.1);
      const count = droop ? 11 : 17;
      for (let segment = 0; segment < count; segment++) {
        const tilt = segment / (count - 1) * 2.25 - 1.125;
        const direction = angle + tilt;
        const width = Math.max(.032, .082 + (1 - Math.abs(tilt)) * .063);
        const length = reach * (1 - .37 * Math.abs(tilt)) * (.85 + roll() * .24);
        const dx = Math.cos(direction), dz = Math.sin(direction);
        a.set(center.x + dx * length * .4 + dz * width, center.y + .14, center.z + dz * length * .4 - dx * width);
        b.set(center.x + dx * length * .4 - dz * width, center.y + .14, center.z + dz * length * .4 + dx * width);
        tip.set(center.x + dx * length, center.y - length * (droop ? .91 : .20 + roll() * .17), center.z + dz * length);
        triangle(center, a, b, color, 1.05);
        triangle(a, b, tip, color, 1.16 + roll() * .24);
      }
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    return geometry;
  }

  function makeYard(T, scene) {
    const grounds = new T.Group();
    grounds.name = 'Kıyı Meslek Okulu · Bahçe';
    scene.add(grounds);
    const width = yard.right - yard.left, depth = yard.south - yard.north;
    const lawn = new T.Mesh(new T.PlaneGeometry(width, depth, 20, 8).rotateX(-Math.PI / 2),
      new T.MeshStandardMaterial({ map: lawnMap(T), vertexColors: true, roughness: 1 }));
    const vertices = lawn.geometry.getAttribute('position');
    const lawnTone = [];
    for (let n = 0; n < vertices.count; n++) {
      const x = vertices.getX(n), z = vertices.getZ(n);
      const shade = .94 + Math.sin((x + z * .16) * 1.32) * .041 + Math.cos(z * .71 + x * .17) * .021;
      lawnTone.push(shade, shade, shade * .96);
    }
    lawn.geometry.setAttribute('color', new T.Float32BufferAttribute(lawnTone, 3));
    lawn.position.set((yard.left + yard.right) / 2, .046, (yard.north + yard.south) / 2);
    grounds.add(lawn);
    const bounds = [];
    const surface = (color, properties = {}) => new T.MeshStandardMaterial({ color, roughness: .92, ...properties });
    const stone = surface('#bcab91'), seam = surface('#948872'), terracotta = surface('#8f6655');
    const rubber = surface('#514b50'), ink = surface('#dadcca'), net = surface('#bbbfa9');
    const iron = surface('#434e48'), wood = surface('#805b3d');
    const hedge = surface('#475f38'), hedgeLight = surface('#678349');
    const shadow = new T.MeshBasicMaterial({ map: shadowMap(T), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
    const unit = new T.BoxGeometry(1, 1, 1);
    const shadowPlane = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const rounded = new T.IcosahedronGeometry(.67, 1);
    const transform = new T.Object3D();
    const pieces = new Map();
    function piece(material, x, y, z, w, h, d, geometry = unit, yaw = 0) {
      if (!pieces.has(material)) pieces.set(material, new Map());
      const types = pieces.get(material);
      if (!types.has(geometry)) types.set(geometry, []);
      transform.position.set(x, y, z);
      transform.scale.set(w, h, d);
      transform.rotation.set(0, yaw, 0);
      transform.updateMatrix();
      types.get(geometry).push(transform.matrix.clone());
    }
    function boundsAt(x, z, w, d, height) {
      bounds.push({ x, z, halfWidth: w / 2, halfDepth: d / 2, height });
    }
    function path(x, z, w, d) {
      piece(stone, x, .026, z, w, .081, d);
      if (w > d) {
        for (let dx = -w / 2 + 1; dx < w / 2; dx += 1.1) piece(seam, x + dx, .073, z, .024, .01, d);
      } else {
        for (let dz = -d / 2 + 1; dz < d / 2; dz += 1.1) piece(seam, x, .073, z + dz, w, .01, .024);
      }
    }
    path(-16.8, -44, 3.4, 40);
    path(-41, -49, 46.6, 2.85);
    path(-64.9, -56.9, 3.15, 15.2);
    path(-36, -57, 1.9, 15.8);
    path(-56, -66.2, 16, 1.6);
    const palette = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .91 });
    const trunk = palmTrunk(T), crown = palmCrown(T);
    const palms = [
      [-63.5, -64.1, 1.07, -.4], [-54.9, -67.2, 1.28, .75], [-42.4, -66.7, .98, 2.2],
      [-33, -65.8, 1.11, 3], [-20.3, -65.9, 1.22, -2.1], [-23, -50.8, .95, .72],
      [-60.9, -49.9, .93, -1.9], [-17, -32.7, 1.08, 1.8],
    ];
    for (const [x, z, scale, rotation] of palms) {
      piece(palette, x, .05, z, scale, scale, scale, trunk, rotation);
      piece(palette, x, .05, z, scale, scale, scale, crown, rotation);
      piece(shadow, x + 1.35 * scale, .056, z + .78 * scale, 5.7 * scale, 1, 4.4 * scale, shadowPlane);
      piece(terracotta, x, .061, z, 1.5, .07, 1.5);
      boundsAt(x + .12, z, .68 * scale, .69 * scale, 8.7 * scale);
    }
    for (let x = -65; x < -17; x += 2.38) {
      if (x > -59 && x < -55) continue;
      piece(hedge, x, .44, -67.1, 2.3, .86, 1.2);
      piece(hedgeLight, x + .1, .66, -67.13, 2.25, .59, 1.02, rounded);
    }
    for (let x = -66; x <= -13; x += 3.3) piece(iron, x, .91, -67.8, .083, 1.83, .083);
    for (const h of [.45, 1.1, 1.75]) piece(iron, -40, h, -67.8, 52.2, .047, .045);
    boundsAt(-40, -67.8, 52.15, .095, 1.86);
    for (const [x, z] of [[-58, -65.25], [-57, -50.55], [-30.9, -50.55], [-18.6, -65.15]]) {
      for (const leg of [-.86, .86]) piece(iron, x + leg, .26, z, .12, .53, .46);
      for (const plank of [-.16, 0, .16]) piece(wood, x, .54, z + plank, 2.3, .08, .14);
      piece(wood, x, .87, z - .24, 2.3, .28, .08);
      piece(iron, x - .86, .68, z - .245, .1, .61, .09);
      piece(iron, x + .86, .68, z - .245, .1, .61, .09);
      boundsAt(x, z, 2.27, .55, 1.02);
    }
    const halfW = court.width / 2, halfD = court.depth / 2;
    for (const side of [-1, 1]) {
      piece(ink, court.x, .053, court.z + side * halfD, court.width, .013, .061);
      piece(ink, court.x + side * halfW, .053, court.z, .061, .013, court.depth);
      const goalX = court.x + side * (halfW + .19);
      for (const dz of [-1.25, 1.25]) piece(ink, goalX, .95, court.z + dz, .1, 1.9, .1);
      piece(ink, goalX, 1.89, court.z, .1, .1, 2.6);
      for (let dz = -1.2; dz < 1.23; dz += .185) piece(net, goalX + side * .55, .9, court.z + dz, .021, 1.8, .017);
      for (let y = .13; y < 1.84; y += .18) piece(net, goalX + side * .55, y, court.z, .02, .017, 2.49);
      for (const dz of [-1.25, 1.25]) piece(net, goalX + side * .26, 1.89, court.z + dz, .59, .035, .037);
      boundsAt(goalX, court.z - 1.25, .17, .18, 1.91);
      boundsAt(goalX, court.z + 1.25, .17, .18, 1.91);
    }
    piece(ink, court.x, .053, court.z, .05, .013, court.depth);
    const circle = new T.RingGeometry(1.46, 1.51, 40).rotateX(-Math.PI / 2);
    piece(ink, court.x, .066, court.z, 1, 1, 1, circle);
    const pad = new T.CircleGeometry(practice.width / 2, 28).rotateX(-Math.PI / 2);
    const trim = new T.RingGeometry(practice.width / 2 - .2, practice.width / 2 - .13, 36).rotateX(-Math.PI / 2);
    piece(rubber, practice.x, .063, practice.z, 1, 1, practice.depth / practice.width, pad);
    piece(ink, practice.x, .07, practice.z, 1, 1, practice.depth / practice.width, trim);
    for (const post of [-2, 2]) piece(iron, -17.5 + post * .75, 1.24, -48.58, .08, 2.48, .1);
    const panel = document.createElement('canvas');
    panel.width = 512;
    panel.height = 144;
    const brush = panel.getContext('2d');
    brush.fillStyle = '#23514b';
    brush.fillRect(0, 0, 512, 144);
    brush.strokeStyle = '#d8d4b4';
    brush.lineWidth = 4;
    brush.strokeRect(10, 10, 492, 124);
    brush.fillStyle = '#f9f1d8';
    brush.font = 'bold 48px Arial';
    brush.textAlign = 'center';
    brush.fillText('← OKUL BAHÇESİ', 256, 89, 466);
    const signMap = new T.CanvasTexture(panel);
    signMap.colorSpace = T.SRGBColorSpace;
    const sign = new T.Mesh(new T.PlaneGeometry(3.7, 1.05), new T.MeshBasicMaterial({ map: signMap, side: T.DoubleSide }));
    sign.position.set(-17.5, 2.44, -48.54);
    grounds.add(sign);
    for (const [material, types] of pieces) {
      for (const [geometry, matrices] of types) {
        const mesh = new T.InstancedMesh(geometry, material, matrices.length);
        matrices.forEach((matrix, n) => mesh.setMatrixAt(n, matrix));
        mesh.computeBoundingSphere();
        grounds.add(mesh);
      }
    }
    return { bounds, grounds };
  }

  function create(T, scene, { readState, recessRemaining, onOpen, notify }) {
    const { bounds, grounds } = makeYard(T, scene);
    const cast = [
      [0, -55.7, -58.5, Math.PI / 2], [3, -46.1, -62.2, -1.27],
      [4, -45.1, -53.3, -2.04], [1, -25.4, -61.5, Math.PI], [2, -20.5, -55.5, -1.84],
    ];
    const friends = cast.map(([profile, x, z, heading]) => {
      const person = window.SehirKarakterleri.create(T, window.SehirKarakterleri.civilians[profile]);
      person.position.set(x, .056, z);
      person.rotation.y = heading;
      grounds.add(person);
      return { person, x, z, heading };
    });
    const ballGeometry = new T.IcosahedronGeometry(.203, 1);
    const ballColors = [];
    const white = new T.Color('#e9e6d6'), dark = new T.Color('#3d4140');
    for (let vertex = 0; vertex < ballGeometry.getAttribute('position').count; vertex += 3) {
      const color = Math.floor(vertex / 3) % 7 < 2 ? dark : white;
      for (let i = 0; i < 3; i++) ballColors.push(color.r, color.g, color.b);
    }
    ballGeometry.setAttribute('color', new T.Float32BufferAttribute(ballColors, 3));
    const ball = new T.Mesh(ballGeometry, new T.MeshStandardMaterial({ vertexColors: true, roughness: .65 }));
    const ballStart = new T.Vector3(-51, .25, -58.5);
    ball.position.copy(ballStart);
    grounds.add(ball);
    const signalMaterial = new T.MeshBasicMaterial({ color: '#b1d86c', transparent: true, opacity: .69, depthWrite: false });
    const signal = new T.Mesh(new T.RingGeometry(.6, .72, 28).rotateX(-Math.PI / 2), signalMaterial);
    signal.position.set(friends[3].x, .079, friends[3].z);
    signal.visible = false;
    grounds.add(signal);

    const panel = document.createElement('section');
    panel.className = 'schoolyard-tools';
    panel.setAttribute('aria-label', 'Okul bahçesi oyunları');
    panel.hidden = true;
    panel.innerHTML = `<p class="schoolyard-time"></p><div class="schoolyard-buttons">
      <button type="button" data-yard-game="ball">Top oyunu</button>
      <button type="button" data-yard-game="spar">Antrenman maçı</button></div>`;
    const dialog = document.createElement('dialog');
    dialog.className = 'schoolyard-game';
    dialog.setAttribute('aria-labelledby', 'schoolyardGameName');
    dialog.innerHTML = `<h2 id="schoolyardGameName"></h2><p class="schoolyard-rules"></p>
      <p class="schoolyard-score"></p>
      <div class="schoolyard-meter" aria-hidden="true"><span class="schoolyard-zone"></span><span class="schoolyard-pointer"></span></div>
      <p class="schoolyard-message" role="status"></p>
      <div class="schoolyard-buttons"><button type="button" class="schoolyard-action"></button>
      <button type="button" class="schoolyard-exit">Bahçeye dön</button></div>`;
    document.body.append(panel, dialog);
    const title = dialog.querySelector('h2'), lead = dialog.querySelector('.schoolyard-rules');
    const points = dialog.querySelector('.schoolyard-score'), message = dialog.querySelector('.schoolyard-message');
    const meter = dialog.querySelector('.schoolyard-meter'), windowArea = dialog.querySelector('.schoolyard-zone');
    const needle = dialog.querySelector('.schoolyard-pointer'), action = dialog.querySelector('.schoolyard-action');
    const clock = panel.querySelector('.schoolyard-time');
    const launches = [...panel.querySelectorAll('[data-yard-game]')];
    let session = null;
    let previousSeconds = -1;

    function setScore() {
      const roundNumber = session.round + Number(session.rest <= 0);
      points.textContent = `${Math.min(roundNumber, session.game.total)} / ${session.game.total} tur · ${session.points} puan`;
    }

    const distanceTo = (position, game) => Math.hypot(position.x - game.center.x, position.z - game.center.z);

    function start(key) {
      if (dialog.open) return false;
      const { position, onFoot } = readState();
      const game = games[key];
      if (!onFoot || distanceTo(position, game) > game.radius) return false;
      onOpen();
      session = { game, key, round: 0, points: 0, clock: .12, rest: 0, aim: false, finished: false };
      title.textContent = game.title;
      lead.textContent = game.lead;
      message.textContent = 'İlk tur hazır.';
      action.textContent = game.action;
      action.disabled = false;
      meter.hidden = false;
      windowArea.style.left = `${game.sweet[0] * 100}%`;
      windowArea.style.width = `${(game.sweet[1] - game.sweet[0]) * 100}%`;
      needle.style.left = '12%';
      setScore();
      signal.visible = key === 'spar';
      dialog.showModal();
      action.focus({ preventScroll: true });
      return true;
    }

    function interact() {
      const { position, onFoot } = readState();
      if (!onFoot || !contains(position.x, position.z)) return false;
      const closest = Object.entries(games)
        .map(([key, game]) => ({ key, game, distance: distanceTo(position, game) }))
        .filter(({ game, distance }) => distance <= game.radius)
        .sort((a, b) => a.distance - b.distance)[0];
      return closest ? start(closest.key) : false;
    }

    function respond(scored) {
      if (!session || session.rest > 0 || session.finished) return;
      const { game } = session;
      session.points += Number(scored);
      session.round++;
      session.aim = scored;
      session.rest = 1;
      action.disabled = true;
      message.textContent = scored ? game.success : game.miss;
      setScore();
    }

    function press() {
      if (!session) return;
      if (session.finished) {
        const key = session.key;
        dialog.close();
        start(key);
        return;
      }
      const [near, far] = session.game.sweet;
      respond(session.clock >= near && session.clock <= far);
    }
    action.addEventListener('click', press);
    for (const launch of launches) {
      launch.addEventListener('click', () => {
        const { yardGame } = launch.dataset;
        if (start(yardGame)) return;
        notify(yardGame === 'ball' ? 'Paslaşmak için çim sahaya yaklaş.' : 'Antrenman için Arda’nın yanındaki mindere yaklaş.');
      });
    }
    dialog.querySelector('.schoolyard-exit').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => {
      if (dialog.open) return;
      session = null;
      signal.visible = false;
      ball.position.copy(ballStart);
    });

    function enableAction() {
      action.disabled = false;
      if (document.activeElement === dialog || document.activeElement === document.body) action.focus({ preventScroll: true });
    }

    function round(dt, now) {
      const game = session.game;
      if (session.rest > 0) {
        session.rest = Math.max(0, session.rest - dt);
        if (session.key === 'ball') {
          const wave = Math.sin((1 - session.rest) * Math.PI);
          ball.position.copy(ballStart);
          ball.position.x -= wave * (session.aim ? 4.45 : 2.06);
          ball.position.z += wave * (session.aim ? 0 : 1.3);
          ball.position.y += wave * .9;
          ball.rotation.z += dt * 8;
        }
        if (session.rest > 0) return;
        ball.position.copy(ballStart);
        if (session.round >= game.total) {
          session.finished = true;
          signal.visible = false;
          meter.hidden = true;
          action.textContent = 'Tekrar oyna';
          enableAction();
          message.textContent = session.key === 'ball' ? `Oyun bitti. ${session.points} başarılı pas.`
            : `Maç bitti. Sen ${session.points} – Arda ${game.total - session.points}.`;
          notify('Bahçe oyunu tamamlandı.');
          return;
        }
        session.clock = .06 + (session.round % 3) * .022;
        setScore();
        enableAction();
      }
      session.clock += dt * (game.speed + (session.round % 4) * game.span);
      const [near, far] = game.sweet;
      needle.style.left = `${Math.min(100, session.clock * 100)}%`;
      if (session.key === 'spar') {
        const ready = session.clock >= near && session.clock <= far;
        signalMaterial.color.set(ready ? '#daed86' : '#e5ab68');
        signal.scale.setScalar(1 + Math.sin(now * 4.1) * .09);
      }
      if (session.clock > 1) respond(false);
    }

    function update(dt, elapsed) {
      const { position, onFoot } = readState();
      const nearYard = onFoot && contains(position.x, position.z);
      const nearSchool = onFoot && Math.hypot(position.x - target.x, position.z - target.z) < 90;
      for (const [i, { person, x, z }] of friends.entries()) {
        person.visible = nearSchool;
        if (!nearSchool) continue;
        const activePlayer = session?.key === 'ball' && i === 0 || session?.key === 'spar' && i === 3;
        if (activePlayer && dialog.open) {
          person.rotation.y = Math.atan2(x - position.x, z - position.z);
          if (session.rest > .37 && session.aim) {
            person.userData.pose(0, true);
            continue;
          }
        } else {
          person.rotation.y = friends[i].heading;
        }
        person.userData.idle(elapsed, i * 1.6);
      }
      if (dialog.open) {
        if (session && !session.finished && !document.hidden) round(dt, elapsed);
        return;
      }
      if (panel.hidden === nearYard) {
        panel.hidden = !nearYard;
        document.body.classList.toggle('in-school-yard', nearYard);
      }
      if (!nearYard) return;
      const seconds = Math.max(0, Math.ceil(recessRemaining()));
      if (seconds !== previousSeconds) {
        previousSeconds = seconds;
        clock.textContent = seconds > 0 ? `Teneffüs ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` : 'Okul bahçesi';
      }
    }
    return { update, interact, isModal: () => dialog.open, bounds };
  }

  return { target, contains, create };
})();

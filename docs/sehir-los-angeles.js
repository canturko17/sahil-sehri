'use strict';

window.SehirLosAngeles = (() => {
  const routes = {
    lax: 'LAX Havalimanı',
    downtown: 'Downtown',
    hollywood: 'Hollywood',
    harbor: 'Los Angeles Limanı',
    valley: 'San Fernando Vadisi',
  };

  // Rotate the whole projected map so the primary runway points toward game north.
  function projection(runway) {
    const [[east, north], [farEast, farNorth]] = runway;
    const length = Math.hypot(farEast - east, farNorth - north);
    const alongX = (farEast - east) / length;
    const alongY = (farNorth - north) / length;
    return {
      length,
      point(e, n, y = 0) {
        return [(e - east) * alongY - (n - north) * alongX, y,
          -(e - east) * alongX - (n - north) * alongY];
      },
      coordinates(x, z) {
        return [east + x * alongY - z * alongX, north - x * alongX - z * alongY];
      }
    };
  }

  function terrain(T, scene, data, project, aerialPhoto) {
    const bytes = Uint8Array.from(atob(data.elevation), character => character.charCodeAt(0));
    const samples = new Int16Array(bytes.buffer);
    const { step, width, height } = data;
    const clamp = T.MathUtils.clamp;
    const mix = T.MathUtils.lerp;
    const runwayY = 29.4;
    function elevation(east, north) {
      const ix = (east - data.x) / step;
      const iy = (north - data.north) / step;
      if (ix < 0 || iy < 0 || ix > width - 1 || iy > height - 1) return -35;
      const column = Math.min(Math.floor(ix), width - 2);
      const row = Math.min(Math.floor(iy), height - 2);
      const index = row * width + column;
      return mix(mix(samples[index], samples[index + 1], ix - column),
        mix(samples[index + width], samples[index + width + 1], ix - column), iy - row);
    }
    function heightAt(east, north) {
      const [x, , z] = project.point(east, north);
      const margin = Math.max(Math.abs(x) - 1120, z - 120, -project.length - 400 - z);
      return mix(runwayY, elevation(east, north), T.MathUtils.smoothstep(margin, 0, 580));
    }
    function atWorld(x, z) {
      return heightAt(...project.coordinates(x, z));
    }
    const geometry = new T.BufferGeometry();
    const positions = new Float32Array(width * height * 3);
    const colors = new Float32Array(positions.length);
    const uv = new Float32Array(width * height * 2);
    const indices = [];
    const low = new T.Color(0x95907b);
    const shore = new T.Color(0x9e9375);
    const hill = new T.Color(0x65714f);
    const rock = new T.Color(0x8a7f65);
    const water = new T.Color(0x275b73);
    const tint = new T.Color();
    for (let row = 0; row < height; row++) {
      for (let column = 0; column < width; column++) {
        const east = data.x + column * step;
        const north = data.north + row * step;
        const index = row * width + column;
        const y = heightAt(east, north);
        const noise = .93 + .06 * Math.sin(column * 1.81 + row * 2.63) + .045 * Math.cos(column * .57 - row * .61);
        if (y < 0) tint.copy(water);
        else if (y < 8) tint.copy(shore);
        else tint.copy(low).lerp(hill, clamp((y - 95) / 620, 0, 1)).lerp(rock, clamp((y - 960) / 870, 0, 1));
        tint.multiplyScalar(noise);
        positions.set(project.point(east, north, y), index * 3);
        colors.set([tint.r, tint.g, tint.b], index * 3);
        uv.set([column / (width - 1), row / (height - 1)], index * 2);
        if (column < width - 1 && row < height - 1) {
          indices.push(index, index + 1, index + width, index + 1, index + width + 1, index + width);
        }
      }
    }
    geometry.setAttribute('position', new T.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
    geometry.setAttribute('uv', new T.BufferAttribute(uv, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const land = new T.Mesh(geometry, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
    land.name = 'Los Angeles arazisi';
    scene.add(land);
    aerialPhoto.then(source => {
      if (!source) return;
      new T.TextureLoader().load(source, photo => {
        photo.colorSpace = T.SRGBColorSpace;
        photo.anisotropy = 4;
        land.material.color.setHex(0xd0d0d0);
        land.material.vertexColors = false;
        land.material.map = photo;
        land.material.needsUpdate = true;
      });
    });
    const sea = new T.Mesh(new T.PlaneGeometry(420000, 420000).rotateX(-Math.PI / 2),
      new T.MeshStandardMaterial({ color: 0x247795, roughness: .56 }));
    sea.position.y = -.09;
    scene.add(sea);
    return { heightAt, atWorld, runwayY };
  }

  function airport(T, scene, runwayY, length) {
    const field = new T.Group();
    field.name = 'LAX 07L / 25R';
    scene.add(field);
    const asphalt = new T.MeshStandardMaterial({ color: 0x353a3e, roughness: .91 });
    const concrete = new T.MeshStandardMaterial({ color: 0x777775, roughness: .94 });
    const marking = new T.MeshBasicMaterial({ color: 0xf4f3e0 });
    const yellow = new T.MeshBasicMaterial({ color: 0xe5bd67 });
    const light = new T.MeshBasicMaterial({ color: 0xbadfff });
    const unit = new T.BoxGeometry(1, 1, 1);
    function slab(material, x, y, z, width, height, depth) {
      const mesh = new T.Mesh(unit, material);
      mesh.position.set(x, y, z);
      mesh.scale.set(width, height, depth);
      field.add(mesh);
    }
    slab(asphalt, 0, runwayY + .12, -length / 2, 45.7, .17, length);
    slab(concrete, 63, runwayY + .105, -length / 2 + 100, 23, .16, length - 200);
    slab(concrete, 45, runwayY + .105, -175, 124, .16, 123);
    slab(yellow, 63, runwayY + .197, -length / 2 + 100, .26, .014, length - 204);
    slab(marking, -21.3, runwayY + .217, -length / 2, .28, .016, length - 7);
    slab(marking, 21.3, runwayY + .217, -length / 2, .28, .016, length - 7);
    const transforms = [];
    for (let z = -66; z > -length + 55; z -= 61) {
      transforms.push([marking, 0, runwayY + .217, z, .73, .018, 29]);
      for (const side of [-1, 1]) transforms.push([light, side * 23.7, runwayY + .24, z, .31, .23, .31]);
    }
    for (const threshold of [-14, -length + 14]) {
      for (const side of [-1, 1]) {
        for (let column = 1; column <= 5; column++) transforms.push(
          [marking, side * (1.9 + column * 2.95), runwayY + .219, threshold, 1.48, .02, 19]
        );
      }
    }
    for (const material of [marking, light]) {
      const rows = transforms.filter(row => row[0] === material);
      const batch = new T.InstancedMesh(unit, material, rows.length);
      const pose = new T.Object3D();
      rows.forEach(([, x, y, z, w, h, d], index) => {
        pose.position.set(x, y, z);
        pose.scale.set(w, h, d);
        pose.updateMatrix();
        batch.setMatrixAt(index, pose.matrix);
      });
      batch.computeBoundingSphere();
      field.add(batch);
    }
    return {
      runway: { x: 0, xLimit: 22.85, zMin: -length, zMax: 0, y: runwayY + .207, approachHeight: runwayY + 51,
        entryHeight: runwayY + 29, touchdownZ: -350, stoppingZ: -520 },
      airplane: { x: 0, y: runwayY + .207, z: -154, yaw: 0 },
      helicopter: { x: 61, y: runwayY + .19, z: -191, yaw: 0 },
    };
  }

  function overview(canvas, map, anchors) {
    const layer = document.createElement('canvas');
    const width = layer.width = canvas.width = 280;
    const height = layer.height = canvas.height = 310;
    const ctx = layer.getContext('2d');
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const ring of map.boundary) {
      for (let k = 0; k < ring.length; k += 2) {
        minX = Math.min(minX, ring[k]);
        maxX = Math.max(maxX, ring[k]);
        minY = Math.min(minY, ring[k + 1]);
        maxY = Math.max(maxY, ring[k + 1]);
      }
    }
    const scale = Math.min((width - 23) / (maxX - minX), (height - 28) / (maxY - minY));
    const x0 = (width - (maxX - minX) * scale) / 2;
    const y0 = (height - (maxY - minY) * scale) / 2;
    const point = (x, y) => [x0 + (x - minX) * scale, y0 + (maxY - y) * scale];
    ctx.fillStyle = '#152b36';
    ctx.fillRect(0, 0, width, height);
    ctx.beginPath();
    for (const ring of map.boundary) {
      ctx.moveTo(...point(ring[0], ring[1]));
      for (let index = 2; index < ring.length; index += 2) ctx.lineTo(...point(ring[index], ring[index + 1]));
      ctx.closePath();
    }
    ctx.fillStyle = '#36534c';
    ctx.fill('evenodd');
    ctx.strokeStyle = '#84a99e';
    ctx.lineWidth = .9;
    ctx.stroke();
    ctx.beginPath();
    for (const line of map.roads) {
      if (line[0] < 2) continue;
      ctx.moveTo(...point(line[1], line[2]));
      for (let index = 3; index < line.length; index += 2) ctx.lineTo(...point(line[index], line[index + 1]));
    }
    ctx.strokeStyle = '#d2aa70';
    ctx.lineWidth = .65;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.font = 'bold 9px Arial';
    for (const [key, coordinates] of Object.entries(anchors)) {
      const [x, y] = point(...coordinates);
      ctx.fillStyle = '#e0efe3';
      ctx.fillRect(x - 1.7, y - 1.7, 3.4, 3.4);
      ctx.fillText(key === 'lax' ? 'LAX' : routes[key].split(' ')[0], x + 4, y - 4);
    }
    ctx.fillStyle = '#c0d6d8';
    ctx.fillText('10 km', 14, height - 10);
    ctx.fillRect(14, height - 20, 10000 * scale, 1.4);
    const screen = canvas.getContext('2d');
    return {
      size: [(maxX - minX) / 1000, (maxY - minY) / 1000],
      update(east, north) {
        screen.drawImage(layer, 0, 0);
        const [x, y] = point(east, north);
        screen.beginPath();
        screen.arc(Math.max(6, Math.min(width - 6, x)), Math.max(6, Math.min(height - 6, y)), 4, 0, 2 * Math.PI);
        screen.fillStyle = '#ffd06b';
        screen.fill();
      },
    };
  }

  function start(T, view, aerialPhoto) {
    const map = window.SehirLAHarita;
    const buildingData = window.SehirLABinalar;
    const data = window.SehirLAArazi;
    const project = projection(data.runway);
    const scene = new T.Scene();
    scene.background = new T.Color(0xa8cfec);
    scene.fog = new T.Fog(0xa8cfec, 2400, 13800);
    const camera = new T.PerspectiveCamera(58, innerWidth / innerHeight, .28, 68000);
    const renderer = new T.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, matchMedia('(pointer: coarse)').matches ? 1.2 : 1.6));
    renderer.setSize(innerWidth, innerHeight);
    renderer.outputColorSpace = T.SRGBColorSpace;
    const canvas = renderer.domElement;
    view.prepend(canvas);
    const hemi = new T.HemisphereLight(0xe8f5ff, 0x968573, 1.9);
    const sunlight = new T.DirectionalLight(0xfff1d4, 2.22);
    sunlight.position.set(-45, 160, 79);
    scene.add(hemi, sunlight);

    const ground = terrain(T, scene, data, project, aerialPhoto);
    const sites = airport(T, scene, ground.runwayY, project.length);
    const buildings = window.SehirLAYapilar.create(T, scene, {
      map, buildings: buildingData, point: project.point, terrainAt: ground.heightAt
    });
    const flight = window.SehirUcus.create(T, sites, window.SehirHavaAraclari.create(T, scene), [], (x, z) => {
      const coordinates = project.coordinates(x, z);
      return Math.max(ground.atWorld(x, z), buildings.roofAt(...coordinates) || 0);
    });
    const [plane, helicopter] = flight.vehicles;
    const car = { group: window.BMWAraclari.create(T, { model: 'M4', color: 0x265b78 }), label: 'Otomobil', speed: 0 };
    car.group.position.set(57, ground.runwayY + .19, -145);
    scene.add(car.group);
    const character = window.SehirKarakterleri.create(T, window.SehirKarakterleri.profiles[0]);
    character.visible = false;
    scene.add(character);

    view.insertAdjacentHTML('beforeend', `
      <section class="la-hud" aria-label="Los Angeles uçuş bilgileri">
        <h1>Los Angeles</h1>
        <p id="la-scale"></p>
        <label for="la-route">Rota</label>
        <div class="la-route-row"><select id="la-route"></select><button id="la-visit" type="button">Üzerinde uç</button></div>
        <p id="la-guide"></p>
      </section>
      <details class="la-map"><summary>Şehir haritası</summary><canvas aria-label="Los Angeles kent sınırları haritası"></canvas></details>
      <div class="la-stats"><strong id="la-motion"></strong><span id="la-hint"></span></div>
      <div class="la-actions"><button id="la-land" type="button" hidden>Otomatik iniş (L)</button><button id="la-board" type="button">Araçtan in (F)</button></div>
      <div class="la-touch" aria-label="Hareket düğmeleri">
        <button data-la-key="w" aria-label="İleri veya yüksel">↑</button><button data-la-key="a" aria-label="Sola dön">←</button><button data-la-key="s" aria-label="Geri veya alçal">↓</button><button data-la-key="d" aria-label="Sağa dön">→</button>
      </div>
      <footer class="la-links">
        <a href="?">← Sahil Şehri</a>
        <details class="la-sources"><summary>Harita kaynakları</summary>
          <p><a href="https://catalog.data.gov/dataset/city-boundary-of-los-angeles" target="_blank" rel="noopener noreferrer">Los Angeles Belediyesi</a> · <a href="https://www.census.gov/geographies/mapping-files/time-series/geo/tiger-line-file.html" target="_blank" rel="noopener noreferrer">Census TIGER/Line</a></p>
          <p><a href="https://www.arcgis.com/home/item.html?id=e6a1e375e12a4fe6849d896a26ec028a" target="_blank" rel="noopener noreferrer">Los Angeles County eGIS / LARIAC</a></p>
          <p><a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener noreferrer">Tilezen ve USGS arazi verisi</a> · <a href="https://www.faa.gov/air_traffic/publications/atpubs/aip_html/part3_ad_2.0_california.html" target="_blank" rel="noopener noreferrer">FAA LAX</a></p>
          <p><a href="https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer" target="_blank" rel="noopener noreferrer">USDA ve USGS National Geospatial Program hava fotoğrafları</a></p>
        </details>
      </footer>`);
    const find = selector => view.querySelector(selector);
    const anchors = { lax: data.runway[0], ...data.anchors };
    const mapView = overview(find('.la-map canvas'), map, anchors);
    find('#la-scale').textContent = `Kent sınırları · ${Math.round(mapView.size[1])} × ${Math.round(mapView.size[0])} km · 1:1`;
    const selector = find('#la-route');
    for (const [key, label] of Object.entries(routes)) selector.add(new Option(label, key));
    selector.value = 'downtown';
    const board = find('#la-board');
    const land = find('#la-land');
    const guide = find('#la-guide');
    const motion = find('#la-motion');
    const hint = find('#la-hint');

    const keys = new Set();
    const touch = new Map();
    const aliases = { arrowup: 'w', arrowdown: 's', arrowleft: 'a', arrowright: 'd' };
    const up = new T.Vector3(0, 1, 0);
    const offset = new T.Vector3();
    const look = new T.Vector3();
    const walking = new T.Vector3();
    const distance = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 });
    let current = plane;
    let yaw = 0;
    let phase = 0;
    let last = performance.now();
    let lastHudAt = -Infinity;
    function isAir(vehicle) { return vehicle === plane || vehicle === helicopter; }
    function held(key) { return keys.has(key) || [...touch.values()].includes(key); }
    function setText(node, text) { if (node.textContent !== text) node.textContent = text; }
    function nearest() {
      let best = null;
      let range = 7;
      for (const candidate of [plane, helicopter, car]) {
        const separation = isAir(candidate) ? flight.boardingDistance(candidate, character.position)
          : character.position.distanceTo(candidate.group.position);
        if (separation >= range) continue;
        range = separation;
        best = candidate;
      }
      return best;
    }

    function interact() {
      if (current) {
        if (isAir(current) && !flight.canExit(current)) return;
        const point = current.group.position;
        const heading = current.group.rotation.y;
        character.position.set(point.x + Math.cos(heading) * 3.5, point.y, point.z - Math.sin(heading) * 3.5);
        character.position.y = Math.max(0, ground.atWorld(character.position.x, character.position.z));
        character.rotation.y = yaw = heading;
        character.visible = true;
        current.speed = 0;
        current = null;
      } else {
        current = nearest();
        if (!current) return;
        yaw = current.group.rotation.y;
        character.visible = false;
      }
      keys.clear();
      touch.clear();
      updateCamera(1);
      updateHud();
    }

    function moveOnGround(group, dx, dz) {
      const p = group.position;
      const x = p.x + dx;
      const z = p.z + dz;
      const coordinates = project.coordinates(x, z);
      const floor = ground.heightAt(...coordinates);
      if (floor < -.4 || (buildings.roofAt(...coordinates) || 0) > floor + 1.1) return false;
      p.set(x, Math.max(0, floor) + .035, z);
      return true;
    }

    function update(dt, elapsed) {
      const forward = Number(held('w')) - Number(held('s'));
      const steer = Number(held('d')) - Number(held('a'));
      if (isAir(current)) {
        const old = current.group.rotation.y;
        flight.update(current, dt, forward, steer);
        yaw += current.group.rotation.y - old;
      } else if (current) {
        current.speed = T.MathUtils.lerp(current.speed, forward > 0 ? 32 : forward < 0 ? -7 : 0, 1 - Math.exp(-dt * 1.42));
        current.group.rotation.y -= steer * dt * Math.min(Math.abs(current.speed) / 4, 1.68) * Math.sign(current.speed);
        yaw = current.group.rotation.y;
        if (!moveOnGround(current.group, -Math.sin(yaw) * current.speed * dt, -Math.cos(yaw) * current.speed * dt)) current.speed = 0;
      } else {
        walking.set(steer, 0, -forward).normalize().applyAxisAngle(up, yaw);
        if (forward || steer) {
          moveOnGround(character, walking.x * 7 * dt, walking.z * 7 * dt);
          character.rotation.y = Math.atan2(-walking.x, -walking.z);
          phase += dt * 9.2;
        }
        character.userData.pose(forward || steer ? Math.sin(phase) * .45 : 0);
      }
      for (const aircraft of flight.vehicles) aircraft.model.update(elapsed, aircraft.power, current === aircraft);
    }

    function updateCamera(smoothing) {
      const p = current?.group.position || character.position;
      const airborne = isAir(current) && current.airborne;
      const radius = current === plane ? 32 : current === helicopter ? 23 : current ? 15 : 8;
      offset.set(0, airborne ? 10 : current ? 7 : 4.6, radius).applyAxisAngle(up, yaw).add(p);
      camera.position.lerp(offset, smoothing);
      const floor = ground.atWorld(camera.position.x, camera.position.z);
      camera.position.y = Math.max(camera.position.y, floor + 1.9);
      look.set(0, airborne ? -.7 : 1.1, airborne ? -13 : -2).applyAxisAngle(up, yaw).add(p);
      camera.lookAt(look);
      const altitude = Math.max(0, p.y - ground.atWorld(p.x, p.z));
      scene.fog.near = 1800 + altitude * 4;
      scene.fog.far = Math.min(64000, 10700 + altitude * 18);
    }

    function updateHud() {
      const p = current?.group.position || character.position;
      const [east, north] = project.coordinates(p.x, p.z);
      const target = anchors[selector.value];
      const remaining = Math.hypot(target[0] - east, target[1] - north);
      const relative = project.point(...target);
      const bearing = Math.atan2(p.x - relative[0], p.z - relative[2]);
      const arrow = ['↑', '↖', '←', '↙', '↓', '↘', '→', '↗'][((Math.round((yaw - bearing) * 4 / Math.PI) % 8) + 8) % 8];
      setText(guide, `${arrow} ${routes[selector.value]} · ${remaining < 1000 ? Math.round(remaining) + ' m' : distance.format(remaining / 1000) + ' km'}`);
      setText(motion, current
        ? `${current.label} · ${Math.round(Math.abs(current.speed) * 3.6)} km/sa${isAir(current) ? ' · ' + Math.round(p.y) + ' m irtifa' : ''}`
        : 'Yaya');
      setText(hint, isAir(current) ? current.approach ? 'LAX inişi sürüyor'
        : current.airborne ? 'W / ↑ yüksel · S / ↓ alçal · A / D dön' : 'W / ↑ basılı tutarak kalk'
        : 'WASD / ok tuşlarıyla hareket et');
      const near = current ? null : nearest();
      setText(board, current ? 'Araçtan in (F)' : near ? `${near.label} · Bin (F)` : 'Araca yaklaş');
      board.disabled = current ? isAir(current) && !flight.canExit(current) : !near;
      land.hidden = !isAir(current) || !current.airborne;
      land.disabled = Boolean(current?.approach);
      mapView.update(east, north);
    }

    function visit() {
      const [east, north] = anchors[selector.value];
      const target = project.point(east, north);
      const arrival = [east - 700, north - 1280];
      current = plane;
      character.visible = false;
      plane.approach = null;
      plane.airborne = true;
      plane.speed = 41;
      plane.vertical = 0;
      plane.power = .78;
      plane.group.position.set(...project.point(...arrival, Math.max(0, ground.heightAt(...arrival)) + 495));
      yaw = Math.atan2(plane.group.position.x - target[0], plane.group.position.z - target[2]);
      plane.group.rotation.set(0, yaw, 0, 'YXZ');
      keys.clear();
      updateCamera(1);
      updateHud();
    }

    function requestLanding() {
      if (isAir(current) && flight.startLanding(current)) keys.clear();
      updateHud();
    }
    board.addEventListener('click', interact);
    land.addEventListener('click', requestLanding);
    find('#la-visit').addEventListener('click', visit);
    selector.addEventListener('change', () => { selector.blur(); updateHud(); });
    addEventListener('keydown', event => {
      const original = event.key.toLowerCase();
      const key = aliases[original] || original;
      if (event.target === selector) return;
      if (aliases[original]) event.preventDefault();
      if (['w', 'a', 's', 'd'].includes(key)) keys.add(key);
      if (event.repeat) return;
      if (key === 'f') interact();
      if (key === 'l') requestLanding();
      if (key === 'r') location.reload();
    });
    addEventListener('keyup', event => {
      const key = event.key.toLowerCase();
      keys.delete(aliases[key] || key);
    });
    addEventListener('blur', () => { keys.clear(); touch.clear(); });
    for (const button of view.querySelectorAll('[data-la-key]')) {
      button.addEventListener('pointerdown', event => {
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        touch.set(event.pointerId, button.dataset.laKey);
      });
      for (const type of ['pointercancel', 'pointerup', 'lostpointercapture']) {
        button.addEventListener(type, event => touch.delete(event.pointerId));
      }
    }
    canvas.addEventListener('pointerdown', event => {
      if (event.pointerType === 'mouse' && document.pointerLockElement !== canvas) {
        Promise.resolve(canvas.requestPointerLock?.()).catch(() => {});
      }
    });
    addEventListener('mousemove', event => {
      if (document.pointerLockElement === canvas) yaw -= event.movementX * .0027;
    });
    addEventListener('resize', () => {
      camera.aspect = innerWidth / innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(innerWidth, innerHeight);
    });

    function frame(now) {
      const dt = Math.min(.05, Math.max(0, (now - last) / 1000));
      last = now;
      update(dt, now / 1000);
      updateCamera(1 - Math.exp(-dt * 9));
      const p = current?.group.position || character.position;
      const coordinates = project.coordinates(p.x, p.z);
      buildings.update(...coordinates, p.y);
      if (now - lastHudAt > 185) {
        updateHud();
        lastHudAt = now;
      }
      renderer.render(scene, camera);
      requestAnimationFrame(frame);
    }

    updateCamera(1);
    updateHud();
    const initial = current.group.position;
    buildings.update(...project.coordinates(initial.x, initial.z), initial.y);
    renderer.render(scene, camera);
    find('.la-loading')?.remove();
    requestAnimationFrame(frame);
  }

  return { start };
})();

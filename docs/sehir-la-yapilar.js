'use strict';

window.SehirLAYapilar = (() => {
  const tileSize = 1500;
  const collisionSize = 160;
  const buildingLayer = 3;
  const roadWidths = [5.8, 10.2, 15.6];
  const sampleSteps = [32, 30, 26];
  const blockKey = (x, z) => `${x},${z}`;
  const cell = (distance, size) => Math.floor(distance / size);
  const finite = Number.isFinite;

  function makeFacade(T, style) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const { wall, reveal, trim, glass, industrial } = style;
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = trim;
    ctx.fillRect(0, 0, 128, industrial ? 9 : 6);
    ctx.fillRect(0, 119, 128, 9);
    ctx.fillStyle = reveal;
    ctx.fillRect(15, 19, 98, 83);
    const reflection = ctx.createLinearGradient(25, 26, 105, 96);
    reflection.addColorStop(0, glass[0]);
    reflection.addColorStop(.55, glass[1]);
    reflection.addColorStop(1, glass[2]);
    ctx.fillStyle = reflection;
    ctx.fillRect(19, 23, 90, 75);
    ctx.fillStyle = 'rgba(216,229,233,.27)';
    ctx.beginPath();
    ctx.moveTo(21, 24);
    ctx.lineTo(76, 24);
    ctx.lineTo(48, 96);
    ctx.lineTo(21, 96);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = industrial ? trim : reveal;
    ctx.fillRect(61, 22, industrial ? 7 : 4, 78);
    ctx.fillRect(19, 78, 90, industrial ? 4 : 3);
    ctx.fillStyle = trim;
    ctx.fillRect(10, 101, 108, 5);
    if (industrial) {
      ctx.fillStyle = 'rgba(191,206,209,.21)';
      for (let x = 3; x < 128; x += 7) ctx.fillRect(x, 108, 1, 10);
    }
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = 4;
    return new T.MeshStandardMaterial({ map, roughness: .83, metalness: .055, vertexColors: true });
  }

  const facadeStyles = [
    { wall: '#e2d6ba', reveal: '#827668', trim: '#c6b797', glass: ['#a5bac0','#76909a','#526977'], bay: 3.45, floor: 3.05 },
    { wall: '#c6af9e', reveal: '#6a5d55', trim: '#ddd0bd', glass: ['#a7b1b5','#6e8790','#475966'], bay: 3.8, floor: 3.30 },
    { wall: '#72828a', reveal: '#4e5e66', trim: '#aab4b4', glass: ['#a1b9c6','#6c8c9e','#4a6774'], bay: 4.2, floor: 3.58 },
    { wall: '#c8c9c1', reveal: '#798682', trim: '#b7baae', glass: ['#bac7bd','#94a7a0','#70867e'], bay: 6.9, floor: 5.1, industrial: true },
  ];

  function geometryData() { return { position: [], color: [], uv: [], index: [] }; }

  function addVertex(data, point, color, u = 0, v = 0) {
    data.position.push(...point);
    data.color.push(color.r, color.g, color.b);
    data.uv.push(u, v);
  }

  function meshFrom(T, data, material) {
    if (!data.index.length) return null;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(data.position, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(data.color, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(data.uv, 2));
    g.setIndex(data.index);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return new T.Mesh(g, material);
  }

  function contains(ring, east, north) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [a, b] = ring[i], [c, d] = ring[j];
      if ((b > north) !== (d > north) && east < (c - a) * (north - b) / (d - b) + a) inside = !inside;
    }
    return inside;
  }

  function create(T, scene, { map, buildings, point, terrainAt }) {
    const layer = new T.Group();
    layer.name = 'Los Angeles · yollar ve yapılar';
    scene.add(layer);
    const tiles = new Map();
    const collisionBins = new Map();
    const facadeMaterials = facadeStyles.map(style => makeFacade(T, style));
    const roofMaterial = new T.MeshStandardMaterial({ roughness: .92, vertexColors: true });
    const roadMaterial = new T.MeshStandardMaterial({
      roughness: .99, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    });
    const roadColors = [0x4a4b49, 0x50514e, 0x555653].map(color => new T.Color(color));
    const edgeColor = new T.Color(0x88847b);
    const stripeColor = new T.Color(0xb4ac8f);
    const roofColors = [0x9c8874, 0xaca69b, 0x83898b, 0xa7aa9d];
    const ground = (east, north) => {
      const height = terrainAt(east, north);
      return finite(height) ? height : 0;
    };

    function tileAt(east, north) {
      const x = cell(east, tileSize), z = cell(north, tileSize);
      const key = blockKey(x, z);
      if (!tiles.has(key)) tiles.set(key, { x, z, roads: [[], [], []], buildings: [], chunks: [], wanted: 0 });
      return tiles.get(key);
    }

    function roadPoint(row, index) {
      return finite(row[index]) && finite(row[index + 1]) ? [row[index], row[index + 1]] : null;
    }

    function normal(a, b) {
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const d = Math.hypot(dx, dz);
      return d > .01 ? [-dz / d, dx / d] : null;
    }

    function join(a, b) {
      if (!a || !b) return a || b;
      const x = a[0] + b[0], z = a[1] + b[1];
      const scale = x * b[0] + z * b[1];
      return scale > .69 ? [x / scale, z / scale] : b;
    }

    const lerp = (a, b, ratio) => a + (b - a) * ratio;
    for (const row of map?.roads || []) {
      const type = Math.floor(row[0]);
      if (type < 0 || type > 2 || !finite(type)) continue;
      let previous = null, distance = 0;
      for (let i = 1; i + 3 < row.length; i += 2) {
        const a = roadPoint(row, i), b = roadPoint(row, i + 2);
        if (!a || !b) { previous = null; continue; }
        const cross = normal(a, b);
        if (!cross) continue;
        const following = i + 5 < row.length ? roadPoint(row, i + 4) : null;
        const start = join(previous, cross), end = join(cross, following && normal(b, following));
        const meters = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const splits = Math.ceil(meters / (tileSize * .45));
        for (let part = 0; part < splits; part++) {
          const f0 = part / splits, f1 = (part + 1) / splits;
          const east0 = lerp(a[0], b[0], f0), north0 = lerp(a[1], b[1], f0);
          const east1 = lerp(a[0], b[0], f1), north1 = lerp(a[1], b[1], f1);
          const tile = tileAt((east0 + east1) * .5, (north0 + north1) * .5);
          tile.roads[type].push({ east0, north0, east1, north1, start: part ? cross : start,
            end: part === splits - 1 ? end : cross, distance: distance + meters * f0 });
        }
        previous = cross;
        distance += meters;
      }
    }

    for (const row of buildings?.buildings || []) {
      if (!finite(row[0]) || row[0] <= 0) continue;
      const ring = [];
      let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
      for (let i = 1; i + 1 < row.length; i += 2) {
        const east = row[i], north = row[i + 1];
        if (!finite(east) || !finite(north)) continue;
        if (ring.at(-1)?.[0] === east && ring.at(-1)?.[1] === north) continue;
        ring.push([east, north]);
        minX = Math.min(minX, east); maxX = Math.max(maxX, east);
        minZ = Math.min(minZ, north); maxZ = Math.max(maxZ, north);
      }
      if (ring[0]?.[0] === ring.at(-1)?.[0] && ring[0]?.[1] === ring.at(-1)?.[1]) ring.pop();
      if (ring.length < 3 || maxX - minX < .6 || maxZ - minZ < .6) continue;
      const x = (minX + maxX) * .5, z = (minZ + maxZ) * .5;
      const height = Math.min(row[0], 480);
      const area = (maxX - minX) * (maxZ - minZ);
      const style = height > 34 ? 2 : area > 850 && height < 20 ? 3 : height > 12 ? 1 : 0;
      const building = { ring, minX, minZ, maxX, maxZ, x, z, height, style, roof: null };
      tileAt(x, z).buildings.push(building);
      for (let binX = cell(minX, collisionSize); binX <= cell(maxX, collisionSize); binX++) {
        for (let binZ = cell(minZ, collisionSize); binZ <= cell(maxZ, collisionSize); binZ++) {
          const key = blockKey(binX, binZ);
          if (!collisionBins.has(key)) collisionBins.set(key, []);
          collisionBins.get(key).push(building);
        }
      }
    }

    function roofHeight(building) {
      if (building.roof === null) {
        let base = ground(building.x, building.z);
        for (const [east, north] of building.ring) base = Math.max(base, ground(east, north));
        building.roof = base + building.height;
      }
      return building.roof;
    }

    function roofAt(east, north) {
      let height = ground(east, north);
      const bin = collisionBins.get(blockKey(cell(east, collisionSize), cell(north, collisionSize)));
      for (const item of bin || []) {
        if (east < item.minX || east > item.maxX || north < item.minZ || north > item.maxZ) continue;
        if (contains(item.ring, east, north)) height = Math.max(height, roofHeight(item));
      }
      return height;
    }

    function addUp(data, a, b, c) {
      const p = data.position;
      const ax = p[a * 3], az = p[a * 3 + 2];
      const heightAxis = (p[b * 3 + 2] - az) * (p[c * 3] - ax) - (p[b * 3] - ax) * (p[c * 3 + 2] - az);
      if (heightAxis > 0) data.index.push(a, b, c);
      else data.index.push(a, c, b);
    }

    function buildBuildings(tile) {
      const walls = facadeStyles.map(() => geometryData());
      const roofs = geometryData();
      for (const building of tile.buildings) {
        const { ring, style } = building;
        const roofY = roofHeight(building);
        const contour = ring.map(([x, z]) => new T.Vector2(x, z));
        const triangles = T.ShapeUtils.triangulateShape(contour, []);
        if (!triangles.length) continue;
        const upper = ring.map(([east, north]) => point(east, north, roofY));
        const lower = ring.map(([east, north]) => point(east, north, ground(east, north) - .22));
        const seed = Math.abs(Math.sin(building.x * .0193 + building.z * .0731));
        const tint = new T.Color().setScalar(.78 + seed * .22);
        const roofTint = new T.Color(roofColors[style]).multiplyScalar(.8 + seed * .25);
        const roofOffset = roofs.position.length / 3;
        for (const vertex of upper) addVertex(roofs, vertex, roofTint);
        for (const [a, b, c] of triangles) addUp(roofs, roofOffset + a, roofOffset + b, roofOffset + c);

        let winding = 0;
        for (let i = 0; i < upper.length; i++) {
          const a = upper[i], b = upper[(i + 1) % upper.length];
          winding += a[0] * b[2] - b[0] * a[2];
        }
        const { bay, floor } = facadeStyles[style];
        const wall = walls[style];
        for (let i = 0; i < upper.length; i++) {
          const j = (i + 1) % upper.length;
          const a = upper[i], b = upper[j];
          const u = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / bay));
          const floors = Math.max(1, Math.round(building.height / floor));
          const index = wall.position.length / 3;
          addVertex(wall, lower[i], tint, 0, floors - (roofY - lower[i][1]) / building.height * floors);
          addVertex(wall, lower[j], tint, u, floors - (roofY - lower[j][1]) / building.height * floors);
          addVertex(wall, a, tint, 0, floors);
          addVertex(wall, b, tint, u, floors);
          if (winding > 0) wall.index.push(index, index + 2, index + 1, index + 1, index + 2, index + 3);
          else wall.index.push(index, index + 1, index + 2, index + 1, index + 3, index + 2);
        }
      }
      const group = new T.Group();
      walls.forEach((wall, index) => {
        const mesh = meshFrom(T, wall, facadeMaterials[index]);
        if (mesh) group.add(mesh);
      });
      const roof = meshFrom(T, roofs, roofMaterial);
      if (roof) group.add(roof);
      return group;
    }

    function buildRoads(tile, type) {
      const data = geometryData();
      const roadHeight = .13 + type * .032;
      for (const { east0, north0, east1, north1, start, end, distance } of tile.roads[type]) {
        const length = Math.hypot(east1 - east0, north1 - north0);
        const steps = Math.ceil(length / sampleSteps[type]);
        const roadPoint = (along, lateral, extra) => {
          const x = lerp(east0, east1, along) + lerp(start[0], end[0], along) * lateral;
          const z = lerp(north0, north1, along) + lerp(start[1], end[1], along) * lateral;
          return point(x, z, ground(x, z) + roadHeight + extra);
        };
        function rectangle(from, to, left, right, extra, tint) {
          const offset = data.position.length / 3;
          addVertex(data, roadPoint(from, left, extra), tint);
          addVertex(data, roadPoint(from, right, extra), tint);
          addVertex(data, roadPoint(to, left, extra), tint);
          addVertex(data, roadPoint(to, right, extra), tint);
          addUp(data, offset, offset + 1, offset + 2);
          addUp(data, offset + 1, offset + 3, offset + 2);
        }
        const half = roadWidths[type] * .5;
        for (let i = 0; i < steps; i++) {
          const begin = i / steps, end = (i + 1) / steps;
          rectangle(begin, end, -half, half, 0, roadColors[type]);
          if (type) {
            const shoulder = type === 2 ? .58 : .31;
            rectangle(begin, end, -half - shoulder, -half, 0, edgeColor);
            rectangle(begin, end, half, half + shoulder, 0, edgeColor);
          }
        }
        if (type && length > .02) {
          for (let s = Math.floor(distance / 14) * 14; s < distance + length; s += 14) {
            const a = Math.max(0, s - distance), b = Math.min(length, s + 5 - distance);
            if (b - a > .12) rectangle(a / length, b / length, -.095, .095, .025, stripeColor);
          }
        }
      }
      return meshFrom(T, data, roadMaterial) || new T.Group();
    }

    let previousEast = Infinity, previousNorth = Infinity, previousBand = -1;
    let wantedTiles = [];
    let queue = [];
    const cached = new Set();

    function setView(east, north, altitude) {
      const band = Math.floor(Math.max(0, (altitude || 0) - ground(east, north)) / 250);
      if (Math.hypot(east - previousEast, north - previousNorth) < 260 && band === previousBand) return;
      previousEast = east; previousNorth = north; previousBand = band;
      for (const tile of wantedTiles) {
        tile.wanted = 0;
        tile.chunks.forEach(chunk => { chunk.visible = false; });
      }
      wantedTiles = [];
      queue = [];
      const radii = [2300, Math.min(9700, 5200 + band * 450), Math.min(18000, 11600 + band * 780), Math.min(5600, 3000 + band * 260)];
      const span = Math.max(...radii);
      for (let x = cell(east - span, tileSize); x <= cell(east + span, tileSize); x++) {
        for (let z = cell(north - span, tileSize); z <= cell(north + span, tileSize); z++) {
          const tile = tiles.get(blockKey(x, z));
          if (!tile) continue;
          const dx = Math.max(x * tileSize - east, east - (x + 1) * tileSize, 0);
          const dz = Math.max(z * tileSize - north, north - (z + 1) * tileSize, 0);
          const distance = Math.hypot(dx, dz);
          radii.forEach((radius, level) => {
            const features = level === buildingLayer ? tile.buildings : tile.roads[level];
            if (!features.length || distance > radius) return;
            tile.wanted |= 1 << level;
            const chunk = tile.chunks[level];
            if (chunk) chunk.visible = true;
            else queue.push({ tile, level, score: distance + [130, 60, 0, 45][level] });
          });
          if (tile.wanted) wantedTiles.push(tile);
        }
      }
      queue.sort((a, b) => a.score - b.score);
      if (cached.size > 140) {
        for (const tile of cached) {
          if (tile.wanted) continue;
          tile.chunks.forEach(chunk => {
            layer.remove(chunk);
            chunk.traverse(node => node.geometry?.dispose());
          });
          tile.chunks.length = 0;
          cached.delete(tile);
          if (cached.size <= 140) break;
        }
      }
    }

    function update(east, north, altitude) {
      if (!finite(east) || !finite(north)) return;
      setView(east, north, altitude);
      const started = performance.now();
      for (let i = 0; i < 3 && queue.length && (i === 0 || performance.now() - started < 5); i++) {
        const { tile, level } = queue.shift();
        if (!(tile.wanted & (1 << level)) || tile.chunks[level]) continue;
        const chunk = level === buildingLayer ? buildBuildings(tile) : buildRoads(tile, level);
        chunk.name = `LA ${tile.x},${tile.z} · ${level === buildingLayer ? 'yapılar' : 'yol ' + level}`;
        tile.chunks[level] = chunk;
        layer.add(chunk);
        cached.add(tile);
      }
    }

    return { update, roofAt };
  }

  return { create };
})();

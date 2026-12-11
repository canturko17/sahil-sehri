'use strict';

window.SehirLosAngeles = (() => {
  const routes = {
    square: 'Aktarma Meydanı',
    lax: 'Körfez Havalimanı',
    downtown: 'Şehir Merkezi',
    hollywood: 'Stüdyo Mahallesi',
    ridge: 'Seyir Tepesi',
    civic: 'Bölge İdaresi',
    harbor: 'Yük Limanı',
    valley: 'Kuzey Vadisi',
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
    const surfaceHeights = new Float32Array(width * height);
    for (let row = 0; row < height; row += 1) {
      for (let column = 0; column < width; column += 1) {
        const [x, , z] = project.point(data.x + column * step, data.north + row * step);
        const margin = Math.max(Math.abs(x) - 1120, z - 120, -project.length - 400 - z);
        const index = row * width + column;
        surfaceHeights[index] = mix(runwayY, samples[index], T.MathUtils.smoothstep(margin, 0, 580));
      }
    }
    function heightAt(east, north) {
      const ix = (east - data.x) / step;
      const iy = (north - data.north) / step;
      if (ix < 0 || iy < 0 || ix > width - 1 || iy > height - 1) return -35;
      const column = Math.min(Math.floor(ix), width - 2);
      const row = Math.min(Math.floor(iy), height - 2);
      const dx = ix - column, dy = iy - row;
      const index = row * width + column;
      const a = surfaceHeights[index], b = surfaceHeights[index + 1];
      const c = surfaceHeights[index + width], d = surfaceHeights[index + width + 1];
      // Match the rendered triangle under the sample, including the diagonal split.
      if (dx + dy <= 1) return a + (b - a) * dx + (c - a) * dy;
      return d + (c - d) * (1 - dx) + (b - d) * (1 - dy);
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
        const y = surfaceHeights[index];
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
    const taxiLight = new T.MeshBasicMaterial({ color: 0x62cae2 });
    const metal = new T.MeshStandardMaterial({ color: 0xa8aeaa, roughness: .64, metalness: .08 });
    const tintedGlass = new T.MeshStandardMaterial({ color: 0x496671, roughness: .24, metalness: .32 });
    const roof = new T.MeshStandardMaterial({ color: 0x616966, roughness: .80 });
    const rubber = new T.MeshStandardMaterial({ color: 0x262d31, roughness: .9 });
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
    slab(asphalt, 0, runwayY + .074, -length / 2, 61, .12, length);
    slab(concrete, -129, runwayY + .105, -337, 193, .16, 309);
    slab(concrete, -52, runwayY + .102, -287, 65, .16, 23);
    slab(concrete, -54, runwayY + .102, -430, 63, .16, 25);
    slab(yellow, -92, runwayY + .197, -287, 143, .013, .22);
    slab(yellow, -92, runwayY + .197, -430, 143, .013, .22);
    slab(yellow, -95, runwayY + .197, -360, .22, .013, 147);
    slab(concrete, 56, runwayY + .203, -188, 17, .026, 17);
    for (const side of [-1, 1]) {
      slab(marking, 56 + side * 1.9, runwayY + .225, -188, .34, .013, 5.2);
      slab(rubber, side * 1.12, runwayY + .208, -365, 1.3, .006, 176);
    }
    slab(marking, 56, runwayY + .225, -188, 3.8, .013, .34);

    slab(concrete, -201, runwayY + 2.62, -344, 17, 5.23, 175);
    slab(tintedGlass, -201, runwayY + 6.9, -344, 19.5, 3.32, 175);
    slab(roof, -201, runwayY + 8.63, -344, 20.4, .51, 177);
    slab(metal, -201, runwayY + 5.42, -344, 20.15, .32, 175.2);
    for (let z = -425; z < -258; z += 4) {
      slab(metal, -191.18, runwayY + 6.92, z, .13, 3.41, .18);
    }
    for (const [index, z] of [-303, -361, -412].entries()) {
      slab(metal, -181, runwayY + 5.12, z - 3.2, 22, 2.45, 3.12);
      slab(tintedGlass, -180.5, runwayY + 5.28, z - 1.6, 15.5, 1.35, .15);
      slab(concrete, -175, runwayY + 2.26, z - 3.25, .48, 4.5, .48);
      const jet = window.SehirHavaAraclari.createParkedJet(T, [0x3e687e, 0x506e64, 0xb57244][index], [0x2d4356, 0x375747, 0xa05d34][index]);
      jet.position.set(-149, runwayY + .2, z);
      jet.rotation.y = Math.PI / 2;
      field.add(jet);
      for (const offset of [-19, 19]) {
        slab(yellow, -149, runwayY + .197, z + offset, 35, .014, .22);
      }
    }
    const controlX = -205, controlZ = -244;
    slab(concrete, controlX, runwayY + 13.5, controlZ, 7.5, 27, 7.2);
    slab(metal, controlX, runwayY + 26.5, controlZ, 11, 1.9, 9.5);
    slab(tintedGlass, controlX, runwayY + 28.3, controlZ, 10.6, 2.6, 9.1);
    slab(roof, controlX, runwayY + 30, controlZ, 11.5, .95, 10.1);
    slab(metal, controlX, runwayY + 31.3, controlZ, .12, 2.9, .12);
    slab(yellow, 63, runwayY + .197, -length / 2 + 100, .26, .014, length - 204);
    slab(marking, -21.3, runwayY + .217, -length / 2, .28, .016, length - 7);
    slab(marking, 21.3, runwayY + .217, -length / 2, .28, .016, length - 7);
    const transforms = [];
    for (let z = -66; z > -length + 55; z -= 61) {
      transforms.push([marking, 0, runwayY + .217, z, .73, .018, 29]);
      for (const side of [-1, 1]) transforms.push([light, side * 23.7, runwayY + .24, z, .31, .23, .31]);
    }
    for (let z = -201; z > -487; z -= 14) {
      transforms.push([taxiLight, -33, runwayY + .24, z, .22, .105, .22]);
    }
    for (const threshold of [-14, -length + 14]) {
      for (const side of [-1, 1]) {
        for (let column = 1; column <= 5; column++) transforms.push(
          [marking, side * (1.9 + column * 2.95), runwayY + .219, threshold, 1.48, .02, 19]
        );
      }
    }
    for (const material of [marking, light, taxiLight]) {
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
      apron: { x: -75, z: -304 },
      roofAt(x, z) {
        if (Math.abs(x - controlX) < 5.8 && Math.abs(z - controlZ) < 5.1) return runwayY + 31;
        if (Math.abs(x + 201) < 10.3 && Math.abs(z + 344) < 88.5) return runwayY + 9;
        if (Math.abs(x + 149) < 17 && [-303, -361, -412].some(gate => Math.abs(z - gate) < 14.5)) return runwayY + 10;
        return 0;
      },
      runway: { x: 0, xLimit: 22.85, zMin: -length, zMax: 0, y: runwayY + .207, approachHeight: runwayY + 51,
        entryHeight: runwayY + 29, touchdownZ: -350, stoppingZ: -520 },
      airplane: { x: 0, y: runwayY + .207, z: -154, yaw: 0 },
      helicopter: { x: 61, y: runwayY + .19, z: -191, yaw: 0 },
    };
  }

  function sign(T, text, width, height, color, background = null) {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 128;
    const c = canvas.getContext('2d');
    if (background) {
      c.fillStyle = background;
      c.fillRect(0, 0, 1024, 128);
    }
    c.font = '800 91px Arial';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = color;
    c.fillText(text, 512, 67, 975);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    return new T.Mesh(new T.PlaneGeometry(width, height),
      new T.MeshBasicMaterial({ map, transparent: !background, alphaTest: .3, side: T.DoubleSide }));
  }

  function arrivalSquare(T, scene, runwayY) {
    const plaza = new T.Group();
    plaza.name = 'Aktarma Meydanı';
    plaza.position.set(77, runwayY + .19, -160);
    scene.add(plaza);
    const unit = new T.BoxGeometry(1, 1, 1);
    const material = (color, roughness = .88) => new T.MeshStandardMaterial({ color, roughness });
    const asphalt = material(0x3c4548);
    const paving = material(0xb1a48c);
    const cream = material(0xe0d0ac);
    const metal = material(0x273b39, .54);
    const glass = material(0x31545d, .27);
    const paint = material(0xf0deae);
    const wood = material(0x936248);
    const leaves = material(0x3f654e);
    const crown = new T.SphereGeometry(1, 9, 6);
    const trunk = new T.CylinderGeometry(.14, .25, 1, 8);
    const objects = [];
    function block(surface, x, y, z, width, height, depth) {
      const mesh = new T.Mesh(unit, surface);
      mesh.position.set(x, y, z);
      mesh.scale.set(width, height, depth);
      plaza.add(mesh);
    }
    function obstacle(x, z, w, d, top) {
      objects.push({ x, z, halfWidth: w / 2, halfDepth: d / 2, top });
    }
    block(asphalt, -14, .039, -1, 13, .07, 47);
    block(paving, 8.25, .14, -1, 30, .26, 38);
    block(cream, -6.42, .16, -1, .5, .29, 38);
    for (let z = -19; z < 20; z += 5.8) block(paint, -14, .081, z, .13, .011, 2.4);
    for (let x = -19; x <= -9; x += 1.05) block(paint, x, .084, 13, .43, .012, 3.65);
    block(cream, 8.8, 1.9, -11, 16.2, 3.76, 8.3);
    block(glass, 8.8, 1.75, -6.8, 12.8, 2.55, .08);
    for (const x of [2.55, 5.7, 8.8, 11.9, 15.05]) block(metal, x, 1.76, -6.72, .12, 2.62, .13);
    block(metal, 8.8, 3.99, -9.7, 17.8, .37, 11.4);
    for (const x of [1, 16.6]) block(metal, x, 1.92, -4.27, .26, 3.81, .26);
    const title = sign(T, 'GÜNBATIMI KÖRFEZİ', 13.7, 1.18, '#f6e6bc', '#233b37');
    title.position.set(8.8, 3.57, -6.655);
    plaza.add(title);
    obstacle(8.8, -11, 16.5, 8.4, 4.19);
    for (const [x, z] of [[-2, 5.5], [20, 5.5], [21, -22], [14, -39]]) {
      block(cream, x, .39, z, 2.8, .75, 2.8);
      const stem = new T.Mesh(trunk, wood);
      stem.position.set(x, 2.21, z);
      stem.scale.y = 3.1;
      plaza.add(stem);
      for (const [dx, y, dz, size] of [[-.65, 4.02, .1, 1.03], [.54, 4.11, .25, 1.04], [.12, 4.62, -.31, 1.13]]) {
        const foliage = new T.Mesh(crown, leaves);
        foliage.position.set(x + dx, y, z + dz);
        foliage.scale.set(size, size * .9, size);
        plaza.add(foliage);
      }
      obstacle(x, z, 2.8, 2.8, 5.65);
    }
    const plaster = material(0xb29c87);
    block(paving, 13.5, .105, -50, 25.5, .19, 39.7);
    for (const [x, z, height, finish] of [[11.2, -55, 9.6, plaster], [13.2, -37, 7.3, cream]]) {
      block(finish, x, height / 2, z, 13.6, height, 10.4);
      block(metal, x, height + .12, z, 14.3, .3, 11.07);
      for (const y of [2.18, 5.2]) {
        block(glass, x, y, z + 5.24, 10.5, 1.83, .08);
        for (const dx of [-3.6, -.9, 1.8, 4.4]) block(finish, x + dx, y, z + 5.3, .19, 1.9, .12);
        block(cream, x, y - .98, z + 5.36, 10.8, .18, .30);
      }
      obstacle(x, z, 13.6, 10.4, height + .27);
    }
    for (const z of [1.4, 11]) {
      block(metal, 16.1, .36, z, 3.5, .46, .91);
      block(wood, 16.1, .62, z, 3.75, .11, 1);
      block(wood, 16.1, .96, z - .45, 3.75, .55, .12);
      obstacle(16.1, z, 3.75, 1, 1.24);
    }
    return {
      x: 63,
      z: -132,
      yaw: -.48,
      roofAt(x, z) {
        const object = objects.find(item => Math.abs(x - plaza.position.x - item.x) < item.halfWidth &&
          Math.abs(z - plaza.position.z - item.z) < item.halfDepth);
        return object ? plaza.position.y + object.top : 0;
      },
    };
  }

  function cityLandmarks(T, scene, project, ground) {
    const ridge = [-6100, 11275];
    const civic = [1950, 220];
    const concrete = new T.MeshStandardMaterial({ color: 0xacaa9f, roughness: .84 });
    const stone = new T.MeshStandardMaterial({ color: 0xc7c3b1, roughness: .88 });
    const panel = new T.MeshStandardMaterial({ color: 0x5d6360, roughness: .71 });
    const glazing = new T.MeshStandardMaterial({ color: 0x395a6b, roughness: .27, metalness: .38 });
    const unit = new T.BoxGeometry(1, 1, 1);
    const heading = Math.atan2(project.point(0, -1)[0] - project.point(0, 0)[0], project.point(0, -1)[2] - project.point(0, 0)[2]);
    const hill = new T.Group();
    hill.name = 'Seyir Tepesi tabelası';
    hill.rotation.y = heading;
    const [hx, , hz] = project.point(...ridge);
    hill.position.set(hx, 0, hz);
    const span = 146;
    const height = Math.max(...[-73, -37, 0, 37, 73].map(delta => ground.heightAt(ridge[0] + delta, ridge[1]))) + 4;
    const base = new T.Mesh(unit, panel);
    base.position.set(0, height + .12, 0);
    base.scale.set(span, 1.08, 1.16);
    hill.add(base);
    const letters = sign(T, 'SEYİR TEPESİ', span - 2, 16, '#ede6cb');
    letters.position.set(0, height + 6.5, .62);
    hill.add(letters);
    for (let x = -67; x <= 67; x += 22.3) {
      const y = ground.heightAt(ridge[0] + x, ridge[1]);
      const post = new T.Mesh(unit, panel);
      post.position.set(x, (height + y) * .5, 0);
      post.scale.set(.65, height - y, .72);
      hill.add(post);
    }
    scene.add(hill);

    const office = new T.Group();
    office.name = 'Bölge İdaresi';
    office.position.set(...project.point(...civic, ground.heightAt(...civic)));
    office.rotation.y = heading;
    scene.add(office);
    const batches = new Map();
    function block(material, x, y, z, width, height, depth) {
      if (!batches.has(material)) batches.set(material, []);
      batches.get(material).push([x, y, z, width, height, depth]);
    }
    block(concrete, 0, .2, 1, 75, 1.4, 62);
    block(stone, 0, 5.8, 0, 60, 11.8, 41);
    block(concrete, 0, 41.5, -4, 37.5, 80, 30);
    block(concrete, -10, 83.5, -4, 16, 7, 28.8);
    block(panel, 2.5, 82.1, -4, 31, 2.5, 29.8);
    block(glazing, 0, 4.6, 20.53, 35, 7.8, .2);
    block(panel, 0, 8.9, 23.3, 38.5, .52, 6);
    block(stone, 0, 1.1, 23.4, 25.8, .35, 5.7);
    for (const x of [-17.8, -11.9, -6, 0, 6, 11.9, 17.8]) block(stone, x, 4.78, 24.7, .81, 7.69, .91);
    for (let row = 0; row < 18; row += 1) {
      const y = 13.6 + row * 3.68;
      for (const side of [-1, 1]) {
        block(glazing, 0, y, -4 + side * 15.03, 32.7, 1.86, .1);
        block(glazing, side * 18.8, y, -4, .1, 1.86, 25);
        block(stone, 0, y - 1.25, -4 + side * 15.12, 36.7, .28, .28);
      }
    }
    for (const x of [-16.35, -9.8, -3.3, 3.3, 9.8, 16.35]) {
      for (const side of [-1, 1]) block(stone, x, 45.2, -4 + side * 15.18, .43, 65.7, .38);
    }
    for (const [material, rows] of batches) {
      const mesh = new T.InstancedMesh(unit, material, rows.length);
      const pose = new T.Object3D();
      rows.forEach(([x, y, z, width, height, depth], index) => {
        pose.position.set(x, y, z);
        pose.scale.set(width, height, depth);
        pose.updateMatrix();
        mesh.setMatrixAt(index, pose.matrix);
      });
      mesh.computeBoundingSphere();
      office.add(mesh);
    }
    const label = sign(T, 'BÖLGE İDARESİ', 22, 2.45, '#ede8dc', '#515b58');
    label.position.set(0, 10.2, 20.59);
    office.add(label);
    function roofAt(east, north) {
      const dx = Math.abs(east - civic[0]);
      const dz = north - civic[1];
      if (dx < 19 && dz > -11 && dz < 20) return office.position.y + 87;
      if (dx < 30.5 && Math.abs(dz) < 21) return office.position.y + 12;
      return 0;
    }
    return { anchors: { ridge, civic }, roofAt };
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
      ctx.fillText(routes[key].split(' ')[0], x + 4, y - 4);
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
    const carCamera = window.SehirAracKamerasi.create(T, scene);
    scene.background = new T.Color(0xa8cfec);
    scene.fog = new T.Fog(0xa8cfec, 2400, 13800);
    const camera = new T.PerspectiveCamera(58, innerWidth / innerHeight, .28, 68000);
    const renderer = new T.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, matchMedia('(pointer: coarse)').matches ? 1.2 : 1.6));
    renderer.setSize(innerWidth, innerHeight);
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    window.SehirIsik?.reflect(T, renderer, scene);
    const canvas = renderer.domElement;
    view.prepend(canvas);
    const hemi = new T.HemisphereLight(0xe8f5ff, 0x968573, 1.9);
    const sunlight = new T.DirectionalLight(0xfff1d4, 2.22);
    sunlight.position.set(-45, 160, 79);
    scene.add(hemi, sunlight);

    const ground = terrain(T, scene, data, project, aerialPhoto);
    const landmarks = cityLandmarks(T, scene, project, ground);
    const sites = airport(T, scene, ground.runwayY, project.length);
    const square = arrivalSquare(T, scene, ground.runwayY);
    const buildings = window.SehirLAYapilar.create(T, scene, {
      map, buildings: buildingData, point: project.point, terrainAt: ground.heightAt
    });
    const flight = window.SehirUcus.create(T, sites, window.SehirHavaAraclari.create(T, scene), [], (x, z) => {
      const coordinates = project.coordinates(x, z);
      return Math.max(ground.atWorld(x, z), buildings.roofAt(...coordinates), landmarks.roofAt(...coordinates), sites.roofAt(x, z), square.roofAt(x, z));
    });
    const [plane, helicopter] = flight.vehicles;
    function vehicle(model, color, x, z, heading) {
      const group = window.BMWAraclari.create(T, { model, color });
      group.position.set(x, ground.runwayY + .19, z);
      group.rotation.y = heading;
      scene.add(group);
      return { group, label: group.userData.label || group.name, speed: 0 };
    }
    const car = vehicle('M4', 0x265b78, square.x, square.z, square.yaw);
    const cars = [
      car,
      vehicle('crossover', 0x8f8c7b, sites.apron.x - 6, sites.apron.z - 3.1, Math.PI / 2),
      vehicle('wagon', 0x7f4b47, sites.apron.x - 1.9, sites.apron.z + 7, Math.PI / 2),
    ];
    const character = window.SehirKarakterleri.create(T, window.SehirKarakterleri.profiles[0]);
    character.visible = false;
    scene.add(character);

    view.insertAdjacentHTML('beforeend', `
      <section class="la-hud" aria-label="Günbatımı Körfezi rota bilgileri">
        <h1>Günbatımı Körfezi</h1>
        <p id="la-scale"></p>
        <label for="la-route">Rota</label>
        <div class="la-route-row"><select id="la-route"></select><button id="la-ground-visit" type="button">Rotaya geç</button><button id="la-visit" type="button">Havadan bak</button></div>
        <p id="la-guide"></p>
      </section>
      <details class="la-map"><summary>Şehir haritası</summary><canvas aria-label="Günbatımı Körfezi bölge haritası"></canvas></details>
      <div class="la-stats">
        <div id="la-speed-gauge" class="speed-gauge" aria-label="Araç hızı" hidden><strong id="la-speed">0</strong><span class="speed-unit">km/sa</span></div>
        <strong id="la-motion"></strong><span id="la-hint"></span>
      </div>
      <div class="la-actions">
        <button id="la-camera" type="button" aria-pressed="false" hidden>İç kamera (C)</button>
        <button id="la-land" type="button" hidden>Otomatik iniş (L)</button>
        <button id="la-board" type="button">Araçtan in (F)</button>
      </div>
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
    const anchors = { square: project.coordinates(square.x, square.z - 25), lax: data.runway[0], ...data.anchors, ...landmarks.anchors };
    const mapView = overview(find('.la-map canvas'), map, anchors);
    const metres = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 });
    find('#la-scale').textContent = `${Math.round(mapView.size[1])} × ${Math.round(mapView.size[0])} km · Ana pist: ${metres.format(project.length)} m`;
    const selector = find('#la-route');
    for (const [key, label] of Object.entries(routes)) selector.add(new Option(label, key));
    selector.value = 'square';
    const board = find('#la-board');
    const land = find('#la-land');
    const guide = find('#la-guide');
    const motion = find('#la-motion');
    const hint = find('#la-hint');
    const speedGauge = find('#la-speed-gauge');
    const speedValue = find('#la-speed');
    const cameraToggle = find('#la-camera');
    const coarsePointer = matchMedia('(pointer: coarse)');

    const keys = new Set();
    const touch = new Map();
    const aliases = { arrowup: 'w', arrowdown: 's', arrowleft: 'a', arrowright: 'd' };
    const up = new T.Vector3(0, 1, 0);
    const offset = new T.Vector3();
    const look = new T.Vector3();
    const walking = new T.Vector3();
    const distance = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 });
    let current = car;
    let yaw = square.yaw;
    let phase = 0;
    let stepWeight = 0;
    let running = 0;
    let last = performance.now();
    let lastHudAt = -Infinity;
    function isAir(vehicle) { return vehicle === plane || vehicle === helicopter; }
    function held(key) { return keys.has(key) || [...touch.values()].includes(key); }
    function setText(node, text) { if (node.textContent !== text) node.textContent = text; }
    function nearest() {
      let best = null;
      let range = 7;
      for (const candidate of [plane, helicopter, ...cars]) {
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
        carCamera.activate(null);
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
      const ceiling = Math.max(buildings.roofAt(...coordinates), landmarks.roofAt(...coordinates), sites.roofAt(x, z), square.roofAt(x, z));
      if (floor < -.4 || ceiling > floor + 1.1) return false;
      if (cars.some(({ group: other }) => other !== group && Math.hypot(other.position.x - x, other.position.z - z) < 2.6)) return false;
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
        current.group.userData.roll?.(current.speed * dt, steer, dt);
      } else {
        walking.set(steer, 0, -forward).normalize().applyAxisAngle(up, yaw);
        let travelled = 0;
        if (forward || steer) {
          const step = T.MathUtils.lerp(1.95, 5.15, running) * dt;
          if (moveOnGround(character, walking.x * step, walking.z * step)) travelled = step;
          const heading = Math.atan2(-walking.x, -walking.z);
          const turn = Math.atan2(Math.sin(heading - character.rotation.y), Math.cos(heading - character.rotation.y));
          character.rotation.y += turn * (1 - Math.exp(-dt * 15));
        }
        const moved = travelled > .002;
        running += (Number(held('shift') && moved) - running) * (1 - Math.exp(-dt * 5.8));
        phase = (phase + travelled * T.MathUtils.lerp(5.8, 3.74, running)) % (Math.PI * 2);
        stepWeight += (Number(moved) - stepWeight) * (1 - Math.exp(-dt * 11));
        character.userData.walk(phase, stepWeight, false, running);
      }
      for (const aircraft of flight.vehicles) aircraft.model.update(elapsed, aircraft.power, current === aircraft);
    }

    function updateCamera(smoothing) {
      const p = current?.group.position || character.position;
      const altitude = Math.max(0, p.y - ground.atWorld(p.x, p.z));
      scene.fog.near = 1800 + altitude * 4;
      scene.fog.far = Math.min(64000, 10700 + altitude * 18);
      const firstPerson = carCamera.isActive();
      const fov = firstPerson ? carCamera.fieldOfView(camera.aspect) : 58;
      const near = firstPerson ? .04 : .28;
      if (fov !== camera.fov || near !== camera.near) {
        camera.fov = fov;
        camera.near = near;
        camera.updateProjectionMatrix();
      }
      if (firstPerson) {
        carCamera.update(camera, Math.abs(current.speed) * 3.6, Number(held('d')) - Number(held('a')));
        return;
      }
      const airborne = isAir(current) && current.airborne;
      const radius = current === plane ? 32 : current === helicopter ? 23 : current ? 15 : 8;
      offset.set(0, airborne ? 10 : current ? 7 : 4.6, radius).applyAxisAngle(up, yaw).add(p);
      camera.position.lerp(offset, smoothing);
      const floor = ground.atWorld(camera.position.x, camera.position.z);
      camera.position.y = Math.max(camera.position.y, floor + 1.9);
      look.set(0, airborne ? -.7 : current && !isAir(current) ? 2.5 : 1.1, airborne ? -13 : -2).applyAxisAngle(up, yaw).add(p);
      camera.lookAt(look);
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
      speedGauge.hidden = !current;
      if (current) setText(speedValue, String(Math.round(Math.abs(current.speed) * 3.6)));
      setText(motion, current ? current.label + (isAir(current) ? ' · ' + Math.round(p.y) + ' m irtifa' : '') : 'Yaya');
      cameraToggle.hidden = !current || isAir(current);
      const firstPerson = carCamera.isActive();
      const pressed = String(firstPerson);
      if (cameraToggle.getAttribute('aria-pressed') !== pressed) cameraToggle.setAttribute('aria-pressed', pressed);
      setText(cameraToggle, `${firstPerson ? 'Dış kamera' : 'İç kamera'}${coarsePointer.matches ? '' : ' (C)'}`);
      setText(hint, isAir(current) ? current.approach ? 'Piste iniş sürüyor'
        : current.airborne ? 'W / ↑ yüksel · S / ↓ alçal · A / D dön' : 'W / ↑ basılı tutarak kalk'
        : coarsePointer.matches ? 'Hareket için ok düğmelerini kullan' : 'WASD / ok tuşlarıyla hareket et');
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
      carCamera.activate(null);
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

    function exploreGround() {
      const [east, north] = anchors[selector.value];
      let entry = selector.value === 'square' ? square : sites.apron;
      if (!['lax', 'square'].includes(selector.value)) {
        entry = null;
        const distances = ['civic', 'ridge'].includes(selector.value) ? [135, 155, 185, 220, 105] : [52, 75, 105, 140, 180];
        for (const south of distances) {
          for (const lateral of [0, 14, -14, 32, -32, 54, -54]) {
            const e = east + lateral, n = north - south;
            const y = ground.heightAt(e, n);
            if (y < .3 || Math.max(buildings.roofAt(e, n), landmarks.roofAt(e, n)) > y + 1) continue;
            const [x, , z] = project.point(e, n);
            entry = { x, z };
            break;
          }
          if (entry) break;
        }
        if (!entry) {
          setText(guide, 'Burada yerden varış noktası bulunamadı. Başka bir rota seç.');
          return;
        }
      }
      if (current && !isAir(current)) current.speed = 0;
      carCamera.activate(null);
      const target = project.point(east, north);
      yaw = selector.value === 'square' ? square.yaw
        : selector.value === 'lax' ? Math.PI / 2 : Math.atan2(entry.x - target[0], entry.z - target[2]);
      const y = Math.max(0, ground.atWorld(entry.x, entry.z)) + .08;
      car.group.position.set(entry.x, y, entry.z);
      car.group.rotation.y = yaw;
      car.speed = 0;
      character.visible = false;
      current = car;
      keys.clear();
      touch.clear();
      updateCamera(1);
      updateHud();
    }

    function toggleCamera() {
      if (!current || isAir(current)) return;
      carCamera.activate(carCamera.isActive() ? null : current.group);
      if (!carCamera.isActive()) yaw = current.group.rotation.y;
      updateCamera(1);
      updateHud();
    }

    function requestLanding() {
      if (isAir(current) && flight.startLanding(current)) keys.clear();
      updateHud();
    }
    board.addEventListener('click', interact);
    cameraToggle.addEventListener('click', toggleCamera);
    land.addEventListener('click', requestLanding);
    find('#la-visit').addEventListener('click', visit);
    find('#la-ground-visit').addEventListener('click', exploreGround);
    selector.addEventListener('change', () => { selector.blur(); updateHud(); });
    addEventListener('keydown', event => {
      const original = event.key.toLowerCase();
      const key = aliases[original] || original;
      if (event.target === selector) return;
      if (aliases[original]) event.preventDefault();
      if (['w', 'a', 's', 'd', 'shift'].includes(key)) keys.add(key);
      if (event.repeat) return;
      if (key === 'f') interact();
      if (key === 'c') toggleCamera();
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
    function aim(dx, dy) {
      if (carCamera.isActive()) carCamera.aim(dx, dy);
      else yaw -= dx * .0027;
    }

    let drag = null;
    canvas.addEventListener('pointerdown', event => {
      if (event.button !== 0 || document.pointerLockElement === canvas) return;
      if (event.pointerType === 'mouse') Promise.resolve(canvas.requestPointerLock?.()).catch(() => {});
      canvas.setPointerCapture(event.pointerId);
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    });
    canvas.addEventListener('pointermove', event => {
      if (event.pointerId !== drag?.id || document.pointerLockElement === canvas) return;
      aim(event.clientX - drag.x, event.clientY - drag.y);
      drag.x = event.clientX;
      drag.y = event.clientY;
    });
    canvas.addEventListener('lostpointercapture', event => {
      if (event.pointerId === drag?.id) drag = null;
    });
    addEventListener('mousemove', event => {
      if (document.pointerLockElement === canvas) aim(event.movementX, event.movementY);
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
      if (current) setText(speedValue, String(Math.round(Math.abs(current.speed) * 3.6)));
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

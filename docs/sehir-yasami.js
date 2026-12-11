'use strict';

window.SehirYasami = (() => {
  const places = {
    school: { name: 'Kıyı Meslek Okulu', x: -40, z: -37, face: 1, width: 36, depth: 20, height: 6.4, accent: '#345d57', prompt: 'Giriş kontrolü' },
    work: { name: 'Liman Market', x: 40, z: -37, face: 1, width: 28, depth: 18, height: 4.9, accent: '#6e4937', prompt: 'Markete gir' },
    home: { name: 'Çınar Evi', x: -40, z: 38, face: -1, width: 18, depth: 15, height: 4.5, accent: '#665a48', prompt: 'Satılık evi incele' },
    custody: { name: 'Adliye ve Nezarethane', x: 40, z: 39, face: -1, width: 32, depth: 21, height: 7.4, accent: '#404e5e', prompt: 'Adliyeye gir' },
  };
  const storageKey = 'sahil-sehri-yasam-v1';
  const homePrice = 2400;
  const recessSeconds = 10 * 60;
  const schoolSeat = { x: 3.6, deskZ: -2.8, z: -2.03, aisleX: 2.25 };
  const questions = [
    { expression: '23 + 66', answer: 89 },
    { expression: '94 − 38', answer: 56 },
    { expression: '7 × 9', answer: 63 },
  ];
  const money = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 });
  const formatMoney = amount => money.format(amount);

  function read() {
    const defaults = { balance: 1000, trained: false, ownsHome: false, mathAnswered: 0, recessUntil: 0 };
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (!saved) return defaults;
      return {
        balance: Number.isSafeInteger(saved.balance) && saved.balance >= 0 ? saved.balance : defaults.balance,
        trained: saved.trained === true,
        ownsHome: saved.ownsHome === true,
        mathAnswered: Number.isInteger(saved.mathAnswered) && saved.mathAnswered >= 0 && saved.mathAnswered <= questions.length ? saved.mathAnswered : 0,
        recessUntil: Number.isSafeInteger(saved.recessUntil) && saved.recessUntil > 0 ? saved.recessUntil : 0,
      };
    } catch {
      return defaults;
    }
  }

  function sign(T, text, background, width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 128;
    const context = canvas.getContext('2d');
    context.fillStyle = background;
    context.fillRect(0, 0, 1024, 128);
    context.fillStyle = '#eee9dd';
    context.fillRect(26, 98, 972, 2);
    context.font = '700 52px Arial';
    context.textAlign = 'center';
    context.fillText(text.toLocaleUpperCase('tr-TR'), 512, 76, 970);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    return new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshBasicMaterial({ map }));
  }

  function architecture(T) {
    const geometry = new T.BoxGeometry(1, 1, 1);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const context = canvas.getContext('2d');
    const pixels = context.createImageData(128, 128);
    let seed = 431;
    for (let i = 0; i < pixels.data.length; i += 4) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      const value = 232 + (seed >>> 28);
      pixels.data.set([value, value, value, 255], i);
    }
    context.putImageData(pixels, 0, 0);
    const grain = new T.CanvasTexture(canvas);
    grain.colorSpace = T.SRGBColorSpace;
    function patternedMap(paint) {
      const surface = document.createElement('canvas');
      surface.width = surface.height = 512;
      const brush = surface.getContext('2d');
      brush.fillStyle = '#ddd7cd';
      brush.fillRect(0, 0, 512, 512);
      paint(brush);
      brush.globalAlpha = .16;
      brush.drawImage(canvas, 0, 0, 512, 512);
      const map = new T.CanvasTexture(surface);
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 4;
      return map;
    }

    const brick = patternedMap(brush => {
      const colors = ['#b7a79b', '#c1b2a8', '#c7b9ab', '#bca99b', '#c9bbb1'];
      for (let row = 0; row < 22; row++) {
        for (let column = -1; column < 14; column++) {
          brush.fillStyle = colors[((row * 17 + (column + 1) * 13) % colors.length)];
          brush.fillRect(column * 39 + (row % 2) * 19, row * 24, 37, 21);
        }
      }
    });
    const timber = patternedMap(brush => {
      const colors = ['#dbbe9e', '#c7a585', '#d4af8f', '#b99a78', '#dfbf9e'];
      for (let row = 0; row < 28; row++) {
        for (let column = -1; column < 5; column++) {
          const x = column * 128 + row % 4 * 32;
          const y = row * 19;
          brush.fillStyle = colors[(row * 13 + (column + 1) * 7) % colors.length];
          brush.fillRect(x, y, 127, 18);
          brush.fillStyle = '#6e4b3338';
          brush.fillRect(x + 2, y + 4, 123, 1);
          brush.fillRect(x + 4, y + 13, 105, 1);
        }
      }
    });
    const terrazzo = patternedMap(brush => {
      brush.fillStyle = '#bdbab0';
      brush.fillRect(0, 0, 512, 512);
      const aggregate = ['#817e76', '#99958c', '#cfcabe', '#e4dfd3', '#a89988'];
      for (let speck = 0; speck < 5400; speck++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const x = seed >>> 23;
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const y = seed >>> 23;
        brush.fillStyle = aggregate[speck % aggregate.length];
        brush.fillRect(x, y, 1 + speck % 3, speck % 11 === 0 ? 2 : 1);
      }
    });
    const classroomView = patternedMap(brush => {
      const sky = brush.createLinearGradient(0, 0, 0, 512);
      sky.addColorStop(0, '#71a4c2');
      sky.addColorStop(.68, '#d3e3e1');
      sky.addColorStop(.69, '#80928a');
      sky.addColorStop(1, '#c3b99a');
      brush.fillStyle = sky;
      brush.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 7; i++) {
        const x = i * 85;
        const y = 223 + i % 3 * 18;
        brush.fillStyle = ['#adb1ad', '#beb6a7', '#c6ccd0'][i % 3];
        brush.fillRect(x, y, 68, 169);
        brush.fillStyle = '#6d868b';
        for (const offset of [7, 25, 43]) {
          for (const floor of [14, 41, 68, 95, 122]) brush.fillRect(x + offset, y + floor, 11, 16);
        }
      }
      for (const [x, y, size] of [[53, 356, 52], [195, 366, 58], [378, 338, 72], [468, 366, 46]]) {
        brush.fillStyle = '#63574b';
        brush.fillRect(x - 3, y, 7, 130);
        for (let branch = 0; branch < 24; branch++) {
          const angle = branch * 2.4;
          const radius = size * (branch / 23) ** .5;
          brush.fillStyle = ['#506e4e', '#687c52', '#798957'][branch % 3];
          brush.beginPath();
          brush.arc(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius * .75, size * .31, 0, Math.PI * 2);
          brush.fill();
        }
      }
    });
    const materials = new Map();
    function block(parent, color, x, y, z, width, height, depth, finish = 'stone') {
      const key = color + finish;
      if (!materials.has(key)) {
        const properties = { map: grain, roughness: .89 };
        if (finish === 'glass') Object.assign(properties, { map: null, metalness: .24, roughness: .24 });
        if (finish === 'brick') properties.map = brick;
        if (finish === 'timber') properties.map = timber;
        if (finish === 'terrazzo') Object.assign(properties, { map: terrazzo, roughness: .69 });
        if (finish === 'view') Object.assign(properties, { map: classroomView, emissive: 0xffffff, emissiveMap: classroomView, emissiveIntensity: .3 });
        if (finish === 'pane') Object.assign(properties, { map: null, opacity: .24, transparent: true, depthWrite: false, roughness: .26 });
        if (finish === 'lamp') Object.assign(properties, { emissive: color, emissiveIntensity: .6 });
        materials.set(key, new T.MeshStandardMaterial({ color, ...properties }));
      }
      const mesh = new T.Mesh(geometry, materials.get(key));
      mesh.position.set(x, y, z);
      mesh.scale.set(width, height, depth);
      parent.add(mesh);
      return mesh;
    }
    function batch(parent) {
      const partsByMaterial = new Map();
      for (const part of parent.children) {
        if (part.geometry !== geometry || part.material.transparent) continue;
        if (!partsByMaterial.has(part.material)) partsByMaterial.set(part.material, []);
        partsByMaterial.get(part.material).push(part);
      }
      for (const [material, parts] of partsByMaterial) {
        if (parts.length < 3) continue;
        const meshes = new T.InstancedMesh(geometry, material, parts.length);
        parts.forEach((part, index) => {
          part.updateMatrix();
          meshes.setMatrixAt(index, part.matrix);
        });
        meshes.computeBoundingSphere();
        parent.remove(...parts);
        parent.add(meshes);
      }
    }
    return { block, batch };
  }

  function person(T, parent, profile, x, z, heading) {
    const anchor = new T.Group();
    anchor.position.set(x, 0, z);
    anchor.rotation.y = heading;
    const model = SehirKarakterleri.create(T, profile);
    anchor.add(model);
    parent.add(anchor);
    return model;
  }

  function facade(T, scene, building, bounds, place, key) {
    const { block, batch } = building;
    const { width, height, depth, x, z, face, accent } = place;
    const group = new T.Group();
    group.name = place.name;
    group.position.set(x, 0, z);
    group.rotation.y = face === 1 ? 0 : Math.PI;
    scene.add(group);
    const part = (color, ...args) => block(group, color, ...args);
    const front = depth / 2;
    const concrete = key === 'school' ? '#e0d7cb' : '#c1b8a7';
    part('#868781', 0, .028, 1.4, width + 7, .12, depth + 12);
    part('#a5a49b', 0, .035, front + 5.25, 4.4, .13, 5.8);
    part(concrete, 0, height / 2, 0, width, height, depth);
    part('#333a3a', 0, height, 0, width + .45, .32, depth + .45);
    if (key === 'school') {
      part('#c1846d', 0, 1.62, front + .016, width, 3.22, .065, 'brick');
      part('#b3aca0', 0, 3.31, front + .13, width, .19, .37);
      part('#a79c8b', 0, 5.94, front + .15, width, .16, .45);
      part('#b2a899', 0, height + .22, 0, width + .65, .13, depth + .65);
      part('#c1846d', 0, 1.62, -front, width, 3.22, .065, 'brick');
      part('#877e70', 0, .19, -front, width + .1, .38, .12);
      for (const side of [-1, 1]) {
        part('#c5b8a7', side * (width / 2 - .48), 4.42, front + .14, .65, 3.85, .37);
        part('#ccbca7', side * 2.97, 1.52, front + 1.46, .28, 3.04, .28);
        part('#b8aea0', side * 2.97, .12, front + 1.46, .43, .24, .43);
        part('#716b61', side * 2.97, 3.11, front + .86, .19, .16, 1.91);
        part('#c1846d', side * width / 2, 1.62, 0, .065, 3.22, depth, 'brick');
        part('#b3aca0', side * (width / 2 + .07), 3.31, 0, .23, .19, depth + .23);
        part('#877e70', side * width / 2, .19, 0, .12, .38, depth);
        for (const z of [-front + .85, front - .85]) {
          const x = side * (width / 2 + .1);
          part('#777e7a', x, 3.29, z, .085, 6.13, .09);
          for (const y of [1.05, 2.72, 4.38, 5.85]) part('#565f5e', x, y, z, .12, .039, .11);
        }
      }
      for (const step of [0, 1, 2]) {
        part('#a39d90', 0, .045 + step * .071, front + 2.94 - step * .31, 7.07, .09, .36);
      }
      for (const x of [-11, 10]) {
        part('#999d98', x, height + .49, -.9, 3.05, .82, 2.17);
        part('#6e7775', x, height + .91, -.9, 3.11, .12, 2.23);
        for (let grille = -.92; grille < 1; grille += .25) {
          part('#565958', x + grille, height + .52, .22, .13, .42, .038);
        }
      }
      part('#696e68', 0, 3.11, front + 1.64, 7.13, .13, .08);
      part('#bab0a0', 0, 2.92, front + .86, 6.54, .06, 1.46);
      for (const x of [-1.82, 1.82]) {
        part('#696e68', x, 2.87, front + .99, 1.04, .075, .27);
        part('#ede2c7', x, 2.825, front + .99, .91, .028, .2, 'lamp');
      }
      part('#474c49', 0, .227, front + 1.82, 2.98, .017, .76);
      for (let rib = -1.36; rib <= 1.36; rib += .17) part('#737971', rib, .239, front + 1.82, .014, .009, .7);
      for (const offset of [3.55, 4.68, 5.81, 6.94]) part('#787c76', 0, .106, front + offset, 4.36, .005, .028);
      for (const x of [-1.45, 0, 1.45]) part('#787c76', x, .106, front + 5.26, .028, .005, 4.78);
    }
    part(accent, 0, .42, front + .035, width + .05, .84, .08);
    part('#9b9788', 0, .11, front + 1.55, 6.8, .22, 3.25);
    part('#343b3b', 0, 1.41, front + .07, 3.35, 2.82, .14);
    for (const side of [-1, 1]) {
      part('#54727c', side * .77, 1.43, front + .16, 1.43, 2.54, .1, 'glass');
      part('#b9bdba', side * .22, 1.36, front + .225, .065, .37, .045);
      if (key === 'school') {
        part('#2f494e', side * .77, .42, front + .216, 1.42, .48, .031);
        part('#788b89', side * .77, 1.04, front + .221, 1.42, .06, .042);
        part('#aac1c7', side * .77, 2.22, front + .215, 1.35, .29, .012);
      }
      part('#f4d6a3', side * 2.63, 2.34, front + .16, .25, .42, .22, 'lamp');
      part('#3e4542', side * (width / 2 - 1.5), .34, front + 1.5, 2.18, .68, 1.14);
      for (const offset of [-.65, 0, .65]) {
        part('#526349', side * (width / 2 - 1.5) + offset, .83, front + 1.5, .65, .48, .74);
      }
    }
    part(accent, 0, 3.05, front + .77, 7.1, .24, 1.68);
    const label = sign(T, place.name, accent, Math.min(width - 2, 13), 1.12);
    label.position.set(0, 3.8, front + .095);
    group.add(label);
    for (const row of height >= 6 ? [1.83, 5.1] : [1.83]) {
      for (let wx = -width / 2 + 2.4; wx <= width / 2 - 1.8; wx += 3.25) {
        if (Math.abs(wx) < (row > 4 ? 2.1 : 4)) continue;
        part('#3a4242', wx, row, front + .047, 2.48, 1.7, .11);
        if (key === 'school') {
          part('#c6ba9f', wx, row, front + .114, 2.3, 1.52, .065);
          part('#f2dfb4', wx, row + .59, front + .155, 1.89, .085, .024, 'lamp');
          const blindBottom = row + (Math.round(wx * 10) % 3) * .13 + .19;
          for (let slat = row + .65; slat > blindBottom; slat -= .081) {
            part('#dcd5c5', wx, slat, front + .162, 2.19, .033, .035);
          }
          part('#83a4b3', wx, row, front + .18, 2.27, 1.49, .012, 'pane');
        } else {
          part('#597581', wx, row, front + .112, 2.3, 1.51, .065, 'glass');
        }
        part('#a4b2ad', wx, row + .2, front + .156, 2.3, .055, .028);
        part('#465358', wx, row, front + .156, .065, 1.52, .028);
        part('#97998e', wx, row - .87, front + .15, 2.6, .12, .3);
      }
    }
    for (const side of [-1, 1]) {
      for (const dz of [-depth / 3, 0, depth / 3]) {
        part('#667e84', side * (width / 2 + .038), 2.14, dz, .08, 1.5, 2.6, 'glass');
        part(accent, side * (width / 2 + .09), 1.27, dz, .19, .17, 2.75);
        if (key === 'school') {
          const x = side * (width / 2 + .045);
          part('#667e84', x, 5.02, dz, .09, 1.53, 2.6, 'glass');
          for (const y of [2.14, 5.02]) {
            part('#465358', x + side * .057, y, dz, .035, 1.53, .062);
            part('#a4b2ad', x + side * .057, y + .21, dz, .035, .047, 2.58);
            part('#97998e', x + side * .048, y - .82, dz, .25, .09, 2.72);
          }
        }
      }
    }
    if (key === 'school') {
      person(T, group, SehirKarakterleri.staff?.security ?? { name: 'Giriş görevlisi', jacket: 0x384651, pants: 0x2b303a }, 3.83, front + 2.95, Math.PI + .2);
    }
    if (key === 'home') {
      const roofProfile = new T.Shape();
      roofProfile.moveTo(-width / 2 - .55, 0);
      roofProfile.lineTo(0, 2.85);
      roofProfile.lineTo(width / 2 + .55, 0);
      roofProfile.closePath();
      const roofGeometry = new T.ExtrudeGeometry(roofProfile, { depth: depth + .95, bevelEnabled: false });
      const roof = new T.Mesh(roofGeometry, new T.MeshStandardMaterial({ color: 0x67534b, roughness: .87 }));
      roof.position.set(0, height + .05, -depth / 2 - .46);
      group.add(roof);
      const pitch = Math.atan2(2.85, width / 2 + .55);
      for (const side of [-1, 1]) {
        const eave = part('#4b4945', side * (width / 4 + .27), height + 1.51, 0, 10.16, .15, depth + 1.32);
        eave.rotation.z = -side * pitch;
      }
      part('#9a8a79', -4.75, height + 2.3, -2.15, .77, 1.29, .8, 'brick');
      part('#504b43', -4.75, height + 2.99, -2.15, .94, .16, .93);
    }
    batch(group);
    bounds.push({ x, z, halfWidth: width / 2, halfDepth: depth / 2, height: height + (key === 'home' ? 2.95 : .2) });
  }

  function crosswalks(scene, block) {
    const white = '#c9c7b4';
    for (const edge of [-13.1, 13.1]) {
      for (let lane = -8.5; lane <= 8.5; lane += 1.7) {
        block(scene, white, edge, .04, lane, 2.5, .018, .78);
        block(scene, white, lane, .04, edge, .78, .018, 2.5);
      }
    }
    for (const x of [-11.4, 11.4]) {
      for (const z of [-17.1, 17.1]) {
        block(scene, '#393e40', x, 1.61, z, .13, 3.2, .13);
        block(scene, '#393e40', x, 3.19, z, .93, .13, .2);
        block(scene, '#d9cdaa', x, 3.115, z, .54, .055, .16, 'lamp');
      }
    }
  }

  function windowFrame(part, x, height, width) {
    part('#555b58', x, height, -6.816, width + .12, 1.65, .11);
    part('#fafafa', x, height, -6.745, width, 1.52, .037, 'view');
    part('#e7e0d2', x, height - .81, -6.65, width + .22, .085, .29);
    for (const offset of [-width / 3, 0, width / 3]) {
      part('#747875', x + offset, height, -6.71, .047, 1.55, .058);
    }
    part('#777c77', x, height + .28, -6.71, width, .042, .058);
  }

  function classroomBoard(T) {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 288;
    const context = canvas.getContext('2d');
    const enamel = context.createLinearGradient(0, 0, 1024, 288);
    enamel.addColorStop(0, '#f2f2e9');
    enamel.addColorStop(1, '#d8dfd6');
    context.fillStyle = enamel;
    context.fillRect(0, 0, 1024, 288);
    context.fillStyle = '#324943';
    context.font = '600 38px Arial';
    context.fillText('Matematik dersi', 46, 62);
    context.fillRect(44, 78, 922, 3);
    context.font = '29px Arial';
    context.fillText('1. Toplama', 48, 130);
    context.fillText('2. Çıkarma', 48, 176);
    context.fillText('3. Çarpma', 48, 222);
    context.strokeStyle = '#75494d';
    context.lineWidth = 4;
    context.strokeRect(735, 111, 231, 116);
    context.fillStyle = '#75494d';
    context.font = '600 26px Arial';
    context.fillText('Uygulama', 761, 151);
    context.font = '20px Arial';
    context.fillText('23 + 66 = ?', 788, 195);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const board = new T.Mesh(new T.PlaneGeometry(5.1, 1.43), new T.MeshBasicMaterial({ map }));
    board.position.set(0, 1.83, -6.658);
    return board;
  }

  function classroomDaylight(T, group) {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 256;
    const context = canvas.getContext('2d');
    const glow = context.createLinearGradient(0, 0, 0, 256);
    glow.addColorStop(0, '#e8e4ce00');
    glow.addColorStop(.22, '#e5e9dc50');
    glow.addColorStop(.74, '#e1e8e026');
    glow.addColorStop(1, '#e1e8e000');
    context.fillStyle = glow;
    context.beginPath();
    context.moveTo(10, 0);
    context.lineTo(105, 0);
    context.lineTo(126, 256);
    context.lineTo(0, 256);
    context.fill();
    context.globalCompositeOperation = 'destination-out';
    context.fillStyle = '#0008';
    for (const x of [35, 65, 95]) context.fillRect(x, 0, 2, 256);
    context.fillRect(0, 100, 128, 3);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const geometry = new T.PlaneGeometry(3.27, 3.8);
    const material = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
    for (const x of [-6.4, 6.4]) {
      const patch = new T.Mesh(geometry, material);
      patch.rotation.x = -Math.PI / 2;
      patch.position.set(x, .01, -4.8);
      group.add(patch);
    }
  }

  function lessonDialog(onAnswer, onDismiss) {
    const dialog = document.createElement('dialog');
    dialog.id = 'schoolQuiz';
    dialog.setAttribute('aria-labelledby', 'schoolQuizTitle');
    dialog.setAttribute('aria-describedby', 'schoolQuizQuestion');
    dialog.innerHTML = `
      <form novalidate>
        <h2 id="schoolQuizTitle">Matematik dersi</h2>
        <p class="school-quiz-progress" aria-live="polite"></p>
        <p id="schoolQuizQuestion" aria-live="polite"></p>
        <label for="schoolQuizAnswer">Cevabın</label>
        <input id="schoolQuizAnswer" name="answer" type="text" inputmode="numeric" pattern="[0-9]+" maxlength="3" autocomplete="off" aria-describedby="schoolQuizFeedback">
        <p id="schoolQuizFeedback" role="status"></p>
        <div class="school-quiz-actions">
          <button type="button" data-dismiss>Şimdilik kapat</button>
          <button type="submit">Yanıtla</button>
        </div>
      </form>`;
    document.body.append(dialog);
    const form = dialog.querySelector('form');
    const input = dialog.querySelector('input');
    const progress = dialog.querySelector('.school-quiz-progress');
    const prompt = dialog.querySelector('#schoolQuizQuestion');
    const feedback = dialog.querySelector('#schoolQuizFeedback');
    function showQuestion(index) {
      progress.textContent = `${index + 1} / ${questions.length}. soru`;
      prompt.textContent = `${questions[index].expression} = ?`;
      feedback.textContent = '';
      input.value = '';
      input.removeAttribute('aria-invalid');
      if (dialog.open) input.focus();
    }
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!dialog.open) return;
      const message = onAnswer(input.value.trim());
      if (!message) return;
      feedback.textContent = message;
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      input.select();
    });
    dialog.querySelector('[data-dismiss]').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', onDismiss);
    return {
      showQuestion,
      open(index) {
        if (dialog.open) return;
        showQuestion(index);
        document.exitPointerLock?.();
        dialog.showModal();
        input.focus();
      },
      close: () => dialog.close(),
      isOpen: () => dialog.open,
    };
  }

  function rooms(T, { block, batch }) {
    const scene = new T.Scene();
    scene.background = new T.Color('#222627');
    scene.add(new T.HemisphereLight(0xf6f2e9, 0xc1b4a1, 2.3));
    const light = new T.DirectionalLight(0xfff1d9, 1.2);
    light.position.set(-2, 7, 4);
    scene.add(light);
    const layouts = {};
    const solid = '#e2dccf';
    const steel = '#4a5557';
    const wood = '#967055';
    for (const key of Object.keys(places)) {
      const group = new T.Group();
      group.name = places[key].name + ' iç mekân';
      group.visible = false;
      scene.add(group);
      const obstacles = [];
      const actors = [];
      const part = (color, ...args) => block(group, color, ...args);
      function inhabitant(profile, x, z, heading, sit = false) {
        const model = person(T, group, profile, x, z, heading);
        if (sit) model.userData.sit?.();
        actors.push(model);
      }
      function furniture(color, x, y, z, w, h, d, finish) {
        part(color, x, y, z, w, h, d, finish);
        obstacles.push({ x, z, w, d });
      }
      function plaque(title, x, height, width) {
        const board = sign(T, title, places[key].accent, width, .65);
        board.position.set(x, height, -6.8);
        group.add(board);
      }
      const floor = key === 'home' ? ['#e4c5a6', 'timber'] : key === 'school' ? ['#f0ebdf', 'terrazzo'] : ['#a6a79f', 'stone'];
      part(floor[0], 0, -.12, 0, 19, .24, 15, floor[1]);
      part(solid, 0, 1.8, -7, 19, 3.6, .3);
      part('#d0c8ba', 0, 3.67, 1.35, 19, .14, 17);
      if (key !== 'home') {
        for (let x = -8; x <= 8; x += 2) part('#888a82', x, .003, 0, .018, .006, 14);
        for (let z = -6; z <= 6; z += 2) part('#888a82', 0, .003, z, 18, .006, .018);
      }
      for (const side of [-1, 1]) {
        part(solid, side * 9.2, 1.8, 0, .26, 3.6, 14);
        part(steel, side * 9.04, .1, 0, .085, .2, 14);
      }
      part(steel, 0, .12, -6.81, 18.25, .24, .06);
      part('#333f42', 0, .006, 5.4, 3.4, .012, 1.44);
      const exit = sign(T, 'Çıkış', '#3f5950', 1.6, .3);
      exit.rotation.x = -Math.PI / 2;
      exit.position.set(0, .024, 5.4);
      group.add(exit);
      for (const row of [-4, 0, 4]) {
        if (key === 'home' || key === 'school') continue;
        part('#ece0c9', 0, 3.36, row, 3.6, .08, .32, 'lamp');
      }
      if (key === 'school') {
        plaque('Sınıf', 0, 2.9, 5.5);
        part('#67706c', 0, 1.83, -6.78, 5.23, 1.54, .18);
        group.add(classroomBoard(T));
        part('#aab0a8', 0, 1.04, -6.68, 5.2, .07, .21);
        part('#384044', .82, 1.09, -6.61, .21, .041, .04);
        part('#843f47', 1.09, 1.09, -6.61, .21, .041, .04);
        part('#b2a988', -.56, 1.101, -6.61, .23, .061, .078);
        classroomDaylight(T, group);
        for (const x of [-6.4, 6.4]) {
          windowFrame(part, x, 2.18, 3.1);
          part('#a5a890', x, 3.015, -6.69, 3.18, .13, .17);
          part('#b9b8aa', x, .61, -6.65, 2.8, .55, .24);
          for (let vent = -1.23; vent <= 1.24; vent += .16) part('#989b93', x + vent, .61, -6.537, .031, .43, .021);
        }
        part('#a9b2a2', 0, .68, -6.805, 18.08, 1.15, .028);
        part('#c4c4b7', 0, 1.265, -6.786, 18.08, .043, .035);
        for (const side of [-1, 1]) {
          part('#a9b2a2', side * 9.04, .68, 0, .035, 1.15, 13.68);
          part('#c4c4b7', side * 9.02, 1.265, 0, .04, .043, 13.68);
          for (const z of [-4.2, 0, 4.2]) {
            const x = side * 3.5;
            part('#a3a89f', x, 3.54, z, 3.05, .11, .32);
            part('#e7ece3', x, 3.474, z, 2.9, .025, .23, 'lamp');
          }
        }
        furniture(wood, -4.75, .52, -4.6, 2.25, 1.04, 1);
        part('#d4c5aa', -4.75, 1.06, -4.6, 2.34, .07, 1.07, 'timber');
        for (const y of [.34, .57, .8]) {
          part('#a98667', -4.02, y, -4.088, .62, .20, .03);
          part(steel, -4.02, y + .05, -4.055, .16, .024, .047);
        }
        part('#6d5650', -4.48, 1.115, -4.71, .32, .041, .28);
        part('#dbd5c4', -4.47, 1.145, -4.71, .31, .027, .24);
        part(steel, -5.3, 1.14, -4.65, .44, .09, .3);
        const screen = part('#333d3e', -5.3, 1.28, -4.45, .44, .26, .036);
        screen.rotation.x = -.24;
        for (const z of [-2.8, -.35, 2.1]) {
          for (const x of [-4.7, 3.6, 6.6]) {
            const reservedSeat = x === schoolSeat.x && z === schoolSeat.deskZ;
            furniture('#cdb495', x, .69, z, 1.28, .075, .68, 'timber');
            part('#9a7c66', x, .685, z + .345, 1.28, .057, .018);
            part(reservedSeat ? '#f2d394' : '#e1dbcc', x - .17, .739, z, .34, .021, .24);
            part('#b0aea0', x - .17, .751, z, .012, .005, .228);
            part('#476477', x + .27, .739, z - .13, .16, .014, .073);
            for (const side of [-1, 1]) {
              for (const foot of [-.24, .24]) part(steel, x + side * .51, .328, z + foot, .058, .656, .055);
              part(steel, x + side * .51, .18, z, .05, .043, .52);
              for (const offset of [-.17, .17]) {
                part(steel, x + side * .21, .22, z + .77 + offset, .045, .44, .045);
              }
            }
            furniture(reservedSeat ? '#557a70' : wood, x, .45, z + .77, .48, .07, .42);
            part(reservedSeat ? '#557a70' : wood, x, .73, z + .97, .48, .21, .055);
            part(steel, x, .61, z + .97, .39, .035, .04);
            if (reservedSeat) {
              const nameplate = sign(T, 'Senin sıran', places.school.accent, .69, .13);
              nameplate.rotation.x = -.32;
              nameplate.position.set(x, .81, z + .28);
              group.add(nameplate);
            }
          }
        }
        inhabitant(SehirKarakterleri.staff?.instructor ?? { name: 'Eğitmen', jacket: 0x625c4c, pants: 0x333738 }, -2.85, -5.16, Math.PI);
        const adults = SehirKarakterleri.civilians ?? SehirKarakterleri.profiles;
        inhabitant(adults[0], -4.7, -2.08, .08, true);
        inhabitant(adults[1], 3.6, .33, -.04, true);
        inhabitant(adults[2], 6.6, -2.08, -.24, true);
        inhabitant(adults[3] ?? adults[0], -4.7, .42, -.04, true);
        inhabitant(adults[4] ?? adults[1], 6.6, 2.87, .08, true);
        part('#bcae91', -9.055, 1.92, -3.25, .07, 1.17, 2.45);
        for (const [paper, z] of [['#d7ccad', -4], ['#f0ead6', -3.33], ['#b9ccc9', -2.67]]) {
          part(paper, -9.005, 1.94, z, .025, .68, .45);
        }
      }
      if (key === 'work') {
        plaque('Personel ve kasa', 0, 2.65, 8);
        furniture(wood, 2.8, .55, -4.65, 5.5, 1.1, 1.04);
        part(steel, 1, 1.28, -4.6, .6, .35, .32);
        inhabitant(SehirKarakterleri.civilians?.[5] ?? SehirKarakterleri.profiles[0], 1.7, -5.52, Math.PI - .07);
        for (const x of [-6, 5.8]) {
          furniture(steel, x, .95, .35, 1.1, 1.9, 5.8);
          for (const level of [.5, .98, 1.47]) {
            part(wood, x, level, .35, 1.45, .13, 5.85);
            for (let z = -2.15; z < 3.05; z += .47) {
              const shade = ['#c09d6b', '#697d58', '#a57256'][Math.round((z + 2.15) / .47) % 3];
              part(shade, x + .52, level + .18, z, .39, .25, .32);
            }
          }
        }
      }
      if (key === 'home') {
        plaque('Çınar Evi', 0, 2.75, 6);
        part('#858b76', -3.4, .018, -1, 5.7, .036, 4.2);
        for (const offset of [-2.61, 2.61]) part('#b8aa8d', -3.4 + offset, .041, -1, .055, .012, 3.91);
        furniture('#767b70', -4.2, .22, -3.75, 4.2, .44, 1.24);
        part('#697165', -4.2, .63, -4.325, 4.2, .74, .34);
        for (const side of [-1, 1]) {
          part('#6d7567', -4.2 + side * 1.91, .58, -3.75, .38, .33, 1.24);
          const cushion = part(side === -1 ? '#bea983' : '#ae9389', -4.2 + side * 1.46, .69, -4.04, .42, .45, .21);
          cushion.rotation.z = side * .21;
        }
        for (const x of [-5.4, -4.2, -3]) part('#a3a491', x, .47, -3.67, 1.14, .13, 1.02);
        furniture('#c3a080', -4.2, .52, -1.55, 2.1, .075, 1.12);
        for (const x of [-5.05, -3.35]) part('#665b51', x, .245, -1.55, .07, .49, 1.02);
        part('#37474a', -4.53, .568, -1.57, .35, .029, .22);
        part('#d6c8ae', -3.71, .59, -1.61, .15, .08, .144);
        furniture('#a28b72', 5.8, .51, -5.84, 4.7, 1.02, 1.1);
        part('#3e4746', 5.8, 1.05, -5.84, 4.9, .09, 1.24);
        part('#abb1aa', 6.5, 1.1, -5.82, .75, .03, .46);
        part('#a9a8a1', 6.5, 1.19, -6.07, .052, .25, .053);
        part('#a9a8a1', 6.5, 1.31, -5.985, .055, .048, .19);
        for (const x of [4.25, 5.25, 6.25, 7.25]) {
          part('#b3997c', x, .53, -5.27, .89, .76, .058);
          part('#696a65', x, .76, -5.22, .21, .04, .045);
        }
        furniture('#ada69b', 6.2, .35, .1, 3.1, .7, 2.7);
        part('#687368', 6.2, .72, .46, 3.06, .12, 1.91);
        part('#8b7863', 6.2, .66, -1.36, 3.14, 1.13, .18, 'timber');
        for (const x of [5.45, 6.95]) part('#ded5c5', x, .77, -.83, .96, .16, .53);
        windowFrame(part, -6.3, 2.2, 2.95);
        windowFrame(part, 5.1, 2.2, 2.95);
        inhabitant(SehirKarakterleri.civilians?.[3] ?? SehirKarakterleri.profiles[1], -4.72, -3.72, Math.PI - .19, true);
      }
      if (key === 'custody') {
        plaque('İşlem bankosu', 0, 2.78, 8.5);
        furniture(steel, 0, .54, -4.45, 6.3, 1.08, 1.22);
        part('#929f99', 0, 1.22, -4.48, 6.4, .12, 1.29);
        part(steel, 0, 2.79, -5.42, 6.4, .11, .12);
        for (let x = -3.15; x <= 3.16; x += .35) {
          part(steel, x, 1.43, -5.42, .055, 2.7, .055);
        }
        furniture(steel, -6.15, .5, -5.45, 3.42, 1, .82);
        furniture(steel, 6.15, .5, -5.45, 3.42, 1, .82);
        for (const x of [-7, -6, 6, 7]) part('#b3c1c0', x, 2.45, -6.8, .38, .55, .07, 'glass');
      }
      batch(group);
      layouts[key] = { group, obstacles, actors };
    }
    return { scene, layouts };
  }

  function create(T, scene, bounds, { moveTo, notify, route, coarse, onRecess }) {
    const state = read();
    const building = architecture(T);
    const targets = {};
    for (const [key, place] of Object.entries(places)) {
      facade(T, scene, building, bounds, place, key);
      targets[key] = { label: place.name, x: place.x, z: place.z + place.face * (place.depth / 2 + 4.2) };
    }
    const streetFurniture = new T.Group();
    scene.add(streetFurniture);
    crosswalks(streetFurniture, building.block);
    building.batch(streetFurniture);
    const interior = rooms(T, building);
    const summary = document.querySelector('#cityLifeSummary');
    const status = document.querySelector('#lifeArea');
    const action = document.querySelector('#lifeAction');
    const confirmation = document.querySelector('#homePurchase');
    const buyButton = confirmation.querySelector('[value="buy"]');
    const recessCounter = document.createElement('p');
    recessCounter.id = 'schoolRecess';
    recessCounter.setAttribute('role', 'timer');
    status.after(recessCounter);
    const seatExit = document.createElement('button');
    seatExit.id = 'schoolStand';
    seatExit.type = 'button';
    seatExit.textContent = 'Ayağa kalk';
    seatExit.addEventListener('click', () => standUp());
    action.after(seatExit);
    let inside = null;
    let nearby = null;
    let task = null;
    let seated = false;
    let handRaised = false;
    let inRecess = recessRemaining() > 0;
    const quiz = lessonDialog(answerQuestion, () => {
      handRaised = false;
      nearby = seated ? seatedAction() : null;
      paint();
    });

    function save() {
      try {
        localStorage.setItem(storageKey, JSON.stringify(state));
      } catch {
        notify('Bu tarayıcı ilerlemeyi kaydedemedi.');
      }
    }

    function credit(amount) {
      if (!Number.isSafeInteger(amount) || amount <= 0) return;
      state.balance = Math.min(Number.MAX_SAFE_INTEGER, state.balance + amount);
      save();
      paint();
    }

    function lessonComplete() {
      return state.mathAnswered === questions.length;
    }

    function recessRemaining() {
      return Math.max(0, Math.ceil((state.recessUntil - Date.now()) / 1000));
    }

    function answerQuestion(answer) {
      if (!seated || lessonComplete()) return;
      if (!/^\d+$/.test(answer)) return 'Cevabını sayı olarak yaz.';
      if (Number(answer) !== questions[state.mathAnswered].answer) return 'Bu cevap doğru değil. Bir daha dene.';
      state.mathAnswered++;
      if (!lessonComplete()) {
        save();
        quiz.showQuestion(state.mathAnswered);
        return;
      }
      state.trained = true;
      state.recessUntil = Date.now() + recessSeconds * 1000;
      inRecess = true;
      handRaised = false;
      save();
      quiz.close();
      nearby = seatedAction();
      if (onRecess) onRecess(recessSeconds);
      else route('work');
      notify('Matematik dersini tamamladın. 10 dakikalık teneffüs başladı.');
      paint();
    }

    function sitDown() {
      seated = true;
      handRaised = false;
      moveTo({ x: schoolSeat.x, z: schoolSeat.z, yaw: 0, interior: true });
      nearby = seatedAction();
      paint();
    }

    function standUp() {
      if (!seated || quiz.isOpen()) return false;
      seated = false;
      handRaised = false;
      moveTo({ x: schoolSeat.aisleX, z: schoolSeat.z, yaw: 0, interior: true });
      nearby = indoorAction({ x: schoolSeat.aisleX, z: schoolSeat.z });
      paint();
      return true;
    }

    function seatedAction() {
      if (lessonComplete()) return { label: 'Ayağa kalk', run: standUp };
      if (handRaised) return { label: 'Soruyu yanıtla', run: () => quiz.open(state.mathAnswered) };
      return { label: 'Parmak kaldır', run() {
        handRaised = true;
        nearby = seatedAction();
        paint();
      } };
    }

    const keyHint = coarse ? '' : ' (E)';
    function description() {
      if (inside === 'school') {
        if (lessonComplete()) return recessRemaining() ? 'Teneffüs başladı. Çıkış okul bahçesine açılır.' : 'Matematik dersini tamamladın.';
        if (handRaised) return 'Öğretmen sana söz verdi.';
        return seated ? 'Hazır olduğunda parmak kaldır.' : 'Matematik dersi için yeşil sandalyeli sırana yaklaş.';
      }
      if (inside === 'work') return 'Vardiya için kasaya yaklaş.';
      if (inside === 'home') return 'Evin artık sana ait.';
      if (inside === 'custody') return 'Adliye ve Nezarethane';
      return '';
    }

    function paint() {
      const statusText = task ? task.label + ' · ' + Math.max(1, Math.ceil((task.until - performance.now()) / 1000)) + ' sn' : description();
      if (status.textContent !== statusText) status.textContent = statusText;
      const overview = formatMoney(state.balance) + ' · ' + (state.ownsHome ? 'Ev sahibi' : state.trained ? 'Sertifikalı' : 'Şehir sakini');
      if (summary.textContent !== overview) summary.textContent = overview;
      const seconds = recessRemaining();
      const hideRecess = seconds === 0;
      if (recessCounter.hidden !== hideRecess) recessCounter.hidden = hideRecess;
      if (!hideRecess) {
        const time = `Teneffüs · ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
        if (recessCounter.textContent !== time) recessCounter.textContent = time;
      }
      seatExit.hidden = !seated || lessonComplete();
      action.hidden = !nearby;
      if (nearby) {
        const label = nearby.label + keyHint;
        if (action.textContent !== label) action.textContent = label;
        action.disabled = Boolean(nearby.disabled);
      }
    }

    function enter(key) {
      task = null;
      nearby = null;
      inside = key;
      interior.layouts[key].group.visible = true;
      moveTo({ x: 0, z: 4.65, yaw: 0, interior: true });
      paint();
    }

    function leave() {
      const key = inside;
      const place = places[key];
      const toSchoolYard = key === 'school' && recessRemaining() > 0;
      task = null;
      nearby = null;
      seated = false;
      handRaised = false;
      interior.layouts[key].group.visible = false;
      inside = null;
      const exit = toSchoolYard ? { x: place.x, z: -54.5, yaw: 0 } : {
        x: targets[key].x, z: targets[key].z, yaw: place.face === 1 ? Math.PI : 0,
      };
      moveTo(exit);
      paint();
    }

    function openHome() {
      confirmation.querySelector('form').reset();
      confirmation.querySelector('p').textContent = 'Tek seferlik fiyat ' + formatMoney(homePrice) + '. Bakiyen ' + formatMoney(state.balance) + '.';
      buyButton.disabled = state.balance < homePrice;
      document.exitPointerLock?.();
      confirmation.showModal();
    }
    confirmation.addEventListener('close', () => { confirmation.returnValue = ''; });
    confirmation.querySelector('form').addEventListener('submit', event => {
      if (event.submitter !== buyButton) return;
      event.preventDefault();
      if (state.ownsHome || state.balance < homePrice) return;
      state.balance -= homePrice;
      state.ownsHome = true;
      save();
      confirmation.close();
      enter('home');
      notify('Çınar Evi artık senin. Tapu kaydedildi.');
    });

    function begin(label, seconds, complete) {
      task = { label, until: performance.now() + seconds * 1000, complete };
      paint();
    }

    function enterPlace(key) {
      if (key === 'school') {
        begin('Okul giriş kontrolü', 2, () => {
          enter('school');
          notify('Giriş kontrolü tamamlandı. Yeşil sandalyeli sıranı bul.');
        });
      } else if (key === 'home' && !state.ownsHome) {
        openHome();
      } else {
        enter(key);
      }
    }

    function interact() {
      if (!nearby || nearby.disabled || confirmation.open || quiz.isOpen()) return;
      nearby.run();
    }
    action.addEventListener('click', interact);
    action.addEventListener('click', () => action.blur());

    function indoorAction(position) {
      if (seated) return seatedAction();
      if (position.z > 4 && Math.abs(position.x) < 2.7) {
        return { label: inside === 'school' && recessRemaining() ? 'Bahçeye çık' : 'Dışarı çık', run: leave };
      }
      if (inside === 'school') {
        if (Math.hypot(position.x - schoolSeat.aisleX, position.z - schoolSeat.z) < 2.2) {
          return { label: 'Sırama otur', run: sitDown };
        }
      }
      if (inside === 'work' && Math.abs(position.z + 2.65) <= 1.35 && Math.abs(position.x) <= 2.7) {
        return {
          label: 'Vardiyaya başla',
          disabled: Boolean(task),
          run: () => begin('Market vardiyası', 8, () => {
            const wage = state.trained ? 750 : 450;
            credit(wage);
            if (!state.ownsHome && state.balance >= homePrice) route('home');
            notify('Vardiya bitti. ' + formatMoney(wage) + ' hesabına yatırıldı.');
          }),
        };
      }
      return null;
    }

    function update(position, onFoot) {
      if (inside) {
        nearby = indoorAction(position);
        const elapsed = performance.now() / 1000;
        for (const [index, model] of interior.layouts[inside].actors.entries()) model.userData.idle?.(elapsed, index * 1.7);
      }
      else {
        const key = onFoot && Object.keys(targets).find(id => {
          const target = targets[id];
          return Math.hypot(position.x - target.x, position.z - target.z) < 4.25;
        });
        nearby = key ? {
          label: key === 'home' && state.ownsHome ? 'Evine gir' : places[key].prompt,
          disabled: Boolean(task),
          run: () => enterPlace(key),
        } : null;
      }
      if (task && (!nearby || (inside && position.z > 4))) {
        task = null;
        notify('İşlemi tamamlamak için bulunduğun noktada kal.');
      } else if (task && performance.now() >= task.until) {
        const complete = task.complete;
        task = null;
        complete();
        if (inside) nearby = indoorAction(position);
      }
      if (inRecess && !recessRemaining()) {
        inRecess = false;
        notify('Teneffüs bitti.');
      }
      paint();
    }

    function canWalk(x, z) {
      return Math.abs(x) < 8.75 && z > -6.5 && z < 6.55 &&
        !interior.layouts[inside].obstacles.some(o => Math.abs(o.x - x) < o.w / 2 + .36 && Math.abs(o.z - z) < o.d / 2 + .36);
    }

    paint();
    return {
      targets, scene: interior.scene, interact, update, canWalk, credit, standUp, recessRemaining,
      isInside: () => Boolean(inside),
      isModal: () => confirmation.open || quiz.isOpen(),
      isSeated: () => seated,
      isHandRaised: () => handRaised,
      nextDestination: () => state.ownsHome || state.balance >= homePrice ? 'home' : state.trained ? 'work' : 'school',
      objective: () => recessRemaining() > 0 ? 'Bahçede arkadaşlarınla oyna.'
        : state.ownsHome ? 'Sahil Şehri’ni keşfet.'
        : state.trained ? 'Markette çalış ve ev için para biriktir.' : 'Okula uğra ve meslek sertifikanı al.',
    };
  }

  const reserved = (x, z) => Math.abs(x) === 40 && Math.abs(z) === 40;
  return { create, reserved };
})();

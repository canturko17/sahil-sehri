'use strict';

window.SehirKarakterleri = (() => {
  const profiles = [
    { name: 'Deniz', skin: 0xa66f4f, hair: 0x292520, eye: 0x53402e, jacket: 0x327666, shirt: 0xddd9c6, pants: 0x263641, shoes: 0x393b37, height: 1.04, build: .99, style: 'field', hairStyle: 'waves' },
    { name: 'Mert', skin: 0xd0a187, hair: 0x594030, eye: 0x54706d, jacket: 0x54758e, shirt: 0xc5d3d8, pants: 0x343949, shoes: 0xb4ada3, height: .98, build: 1.05, style: 'denim', hairStyle: 'part', jaw: 1.12, beard: true },
    { name: 'Baran', skin: 0xb28463, hair: 0x302c2f, eye: 0x47382d, jacket: 0x937049, shirt: 0x4c5149, pants: 0x3b3a33, shoes: 0x332e28, height: 1.10, build: .93, style: 'bomber', hairStyle: 'crop', jaw: .94, glasses: true },
  ];
  const civilians = [
    { name: 'Ece', skin: 0xbe876c, hair: 0x362722, eye: 0x665249, jacket: 0x8c694e, shirt: 0xddd2bd, pants: 0x4b5056, shoes: 0x4c4140, height: .91, build: .88, style: 'denim', hairStyle: 'bob', jaw: .88 },
    { name: 'Arda', skin: 0x8d583d, hair: 0x211d19, eye: 0x392b24, jacket: 0x5c5f53, shirt: 0xb8ac94, pants: 0x2c3c44, height: 1.06, build: 1.03, style: 'field', hairStyle: 'crop', jaw: 1.05 },
    { name: 'Selin', skin: 0xd4a78b, hair: 0x6f5033, eye: 0x617061, jacket: 0x44545d, shirt: 0xccbead, pants: 0x343a48, shoes: 0x4a3d35, height: .94, build: .91, style: 'bomber', hairStyle: 'tied', jaw: .91, glasses: true },
    { name: 'Cem', skin: 0xb68067, hair: 0x4d423c, eye: 0x5e4937, jacket: 0x48484a, shirt: 0xbebcb4, pants: 0x3f3b37, height: 1.02, build: 1.13, style: 'blazer', hairStyle: 'part', jaw: 1.08, beard: true },
    { name: 'Ada', skin: 0xa66a53, hair: 0x292222, eye: 0x4c3027, jacket: 0x735657, shirt: 0xd2c3a6, pants: 0x3b3b40, shoes: 0x342f33, height: .97, build: .89, style: 'field', hairStyle: 'tied', jaw: .92 },
    { name: 'Emir', skin: 0xc99b7e, hair: 0x342c2a, eye: 0x5c6b61, jacket: 0x3e5263, shirt: 0xbdb4a2, pants: 0x4f4b45, shoes: 0x453d36, height: 1.03, build: .95, style: 'denim', hairStyle: 'waves', jaw: .95 },
    { name: 'Leyla', skin: 0xa87356, hair: 0x34241e, eye: 0x644530, jacket: 0x8b524a, shirt: 0xd4c5ae, pants: 0x394955, shoes: 0x383e43, height: .93, build: .93, style: 'hoodie', hairStyle: 'curls', jaw: .90 },
    { name: 'Kenan', skin: 0xb48773, hair: 0x86817a, eye: 0x625344, jacket: 0x6d7257, shirt: 0xada499, pants: 0x575049, shoes: 0x4c3b30, height: .99, build: 1.09, style: 'coat', hairStyle: 'swept', jaw: .98, glasses: true, relaxed: true },
  ];
  const staff = {
    instructor: { ...civilians[2], name: 'Eğitmen', height: .96, jacket: 0x555049, style: 'blazer' },
    security: { ...civilians[1], name: 'Güvenlik görevlisi', jacket: 0x414d59, shirt: 0x667d8c, pants: 0x343e48, uniform: true },
  };

  const modelAssets = new WeakMap();
  function sharedAssets(T) {
    if (modelAssets.has(T)) return modelAssets.get(T);
    const weave = new Uint8Array(32 * 32 * 4);
    for (let y = 0; y < 32; y += 1) {
      for (let x = 0; x < 32; x += 1) {
        const tone = 128 + 9 * (x % 2) + 7 * (y % 2) + ((x * 59 + y * 47) % 13);
        weave.set([tone, tone, tone, 255], (y * 32 + x) * 4);
      }
    }
    const fabric = new T.DataTexture(weave, 32, 32);
    fabric.wrapS = fabric.wrapT = T.RepeatWrapping;
    fabric.magFilter = fabric.minFilter = T.LinearFilter;
    fabric.repeat.set(3, 4);
    fabric.needsUpdate = true;
    const assets = {
      sphere: new T.SphereGeometry(1, 14, 10),
      detail: new T.SphereGeometry(1, 8, 6),
      box: new T.BoxGeometry(1, 1, 1),
      shoe: footwearGeometry(T, false),
      sole: footwearGeometry(T, true),
      garments: new Map([
        ['upperSleeve', garmentGeometry(T, [[.045, -.274], [.046, -.239], [.054, -.169], [.063, -.081], [.068, -.011], [.057, .028], [.036, .041], [.001, .044]])],
        ['lowerSleeve', garmentGeometry(T, [[.037, -.222], [.039, -.186], [.046, -.117], [.052, -.033], [.049, .014], [.031, .032], [.001, .038]])],
        ['trouserThigh', garmentGeometry(T, [[.067, -.445], [.068, -.410], [.074, -.319], [.083, -.192], [.087, -.089], [.081, -.019], [.062, .024], [.001, .036]])],
        ['trouserShin', garmentGeometry(T, [[.047, -.432], [.050, -.385], [.057, -.286], [.064, -.156], [.069, -.044], [.066, .016], [.045, .033], [.001, .042]])],
      ]),
      capsules: new Map(),
      faces: new Map(),
      hairstyles: new Map(),
      fabric,
    };
    modelAssets.set(T, assets);
    return assets;
  }

  function surface(T, rows, columns, dimensions) {
    const points = [];
    const shades = [];
    const faces = [];
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const angle = column / columns * 2 * Math.PI;
        const [x, y, z, shade] = dimensions(row, angle);
        points.push(x, y, z);
        shades.push(shade, shade, shade);
        if (row < rows - 1) {
          const a = row * columns + column;
          const b = row * columns + (column + 1) % columns;
          faces.push(a, a + columns, b, b, a + columns, b + columns);
        }
      }
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3));
    geometry.setAttribute('color', new T.Float32BufferAttribute(shades, 3));
    geometry.setIndex(faces);
    geometry.computeVertexNormals();
    return geometry;
  }

  function footwearGeometry(T, sole) {
    const outline = sole ? [
      [-.114, .001, .001], [-.114, .069, .138], [-.108, .078, .145], [-.089, .081, .145], [-.079, .076, .139],
    ] : [
      [-.086, .076, .139], [-.060, .077, .140], [-.030, .071, .127],
      [.004, .063, .104], [.036, .049, .069], [.045, .024, .026], [.048, .001, .001],
    ];
    return surface(T, outline.length, 18, (row, angle) => {
      const [height, halfWidth, length] = outline[row];
      const front = Math.cos(angle);
      const width = halfWidth * (front > 0 ? 1 + .12 * front : 1 + .19 * front);
      const curve = front > 0 ? front * front : -.60 * front * front;
      const shade = .85 + .12 * row / outline.length;
      return [Math.sin(angle) * width, height + Math.max(0, front) * .008, -.037 - length * curve, shade];
    });
  }

  function garmentGeometry(T, rows) {
    return new T.LatheGeometry(rows.map(([radius, y]) => new T.Vector2(radius, y)), 16);
  }

  function faceGeometry(T, jaw) {
    const rings = [
      [1.596, .035, .041, .037, -.006],
      [1.616, .049, .077, .042, -.015],
      [1.635, .067, .088, .055, -.012],
      [1.659, .080, .096, .061, -.01],
      [1.685, .087, .105, .077, -.003],
      [1.711, .091, .102, .089, -.002],
      [1.737, .101, .109, .096, 0],
      [1.759, .095, .104, .094, .001],
      [1.781, .095, .108, .094, .004],
      [1.804, .094, .108, .096, .006],
      [1.830, .084, .087, .092, .01],
      [1.853, .062, .055, .068, .015],
      [1.867, .029, .022, .027, .012],
      [1.87, .001, .001, .001, .012],
    ];
    return surface(T, rings.length, 36, (row, angle) => {
      const [y, radius, front, back, offset] = rings[row];
      const facing = Math.cos(angle);
      const width = radius * (1 + (jaw - 1) * Math.max(0, (1.742 - y) / .146));
      const x = Math.sin(angle) * width;
      const cheekDistance = (Math.abs(x) - .057) / .019;
      const eyeDistance = (Math.abs(x) - .038) / .023;
      const forward = Math.max(0, facing);
      const cheek = Math.exp(-(cheekDistance ** 2) - ((y - 1.73) / .030) ** 2) * forward * .009;
      const socket = Math.exp(-(eyeDistance ** 2) - ((y - 1.759) / .016) ** 2) * forward * .009;
      const z = offset - facing * (facing >= 0 ? front : back) - cheek + socket;
      const shade = .90 + (y - 1.59) * .30 + .035 * forward - socket * 4;
      return [x, y, z, shade];
    });
  }

  function hairGeometry(T, style) {
    const rows = 15;
    return surface(T, rows, 40, (row, angle) => {
      const forward = Math.cos(angle);
      const side = Math.sin(angle);
      const region = Math.max(0, forward);
      const textured = style === 'waves' || style === 'curls';
      const height = style === 'curls' ? .149 : textured ? .142 : style === 'crop' ? .131 : .136;
      const flow = style === 'bob' || style === 'tied' ? .14 : 0;
      const parted = style === 'part' || style === 'swept';
      const temples = region * .045 * Math.sin(angle * 3 + (parted ? .8 : 0));
      const hairline = 1.56 - region * .38 + .53 * Math.max(0, -forward) + flow * (1 - region) + temples;
      const pitch = (1 - row / (rows - 1)) * hairline + .008;
      const sweep = parted ? .006 * Math.sin(angle * 2 + pitch * 4) : 0;
      const ripple = Math.sin((textured ? 11 : 17) * angle + pitch * 3);
      const grain = style === 'curls' ? Math.sin(angle * 23 - pitch * 12) * .0019 : 0;
      const texture = ripple * Math.sin(pitch * 4) * (textured ? .0037 : .0018) + grain;
      const radius = Math.sin(pitch) * (.117 + texture);
      const x = side * radius + sweep;
      const y = 1.749 + Math.cos(pitch) * height + texture * 1.9;
      const z = .009 - forward * radius * 1.1;
      const shade = .78 + .15 * (1 - row / rows) + .07 * ripple;
      return [x, y, z, shade];
    });
  }

  function create(T, look = {}) {
    const profile = { ...profiles[0], ...look };
    const model = new T.Group();
    model.name = profile.name;
    const assets = sharedAssets(T);
    const { sphere, detail, box: unitBox, fabric, garments } = assets;
    const material = (color, metalness = 0, extra) => new T.MeshStandardMaterial({ color, roughness: .78, metalness, ...extra });
    const skin = material(profile.skin, 0, { roughness: .71 });
    const hair = material(profile.hair);
    const cloth = { roughness: .94, bumpMap: fabric, bumpScale: .013 };
    const jacket = material(profile.jacket, 0, cloth);
    const shirt = material(profile.shirt);
    const pants = material(profile.pants, 0, cloth);
    const black = material(0x232b2d);
    const shoe = material(profile.uniform ? 0x232b2d : profile.shoes, 0, { vertexColors: true, roughness: .82 });
    const sole = material(profile.style === 'denim' || profile.style === 'hoodie' ? 0xcfc5b3 : 0x77736c, 0, { vertexColors: true });
    const iris = material(profile.eye);
    const eyeWhite = material(0xd3c9ba, 0, { roughness: .34 });
    const pupil = material(0x211c17, 0, { roughness: .24 });
    const skinWarm = material(new T.Color(profile.skin).lerp(new T.Color(0x63463f), .24));
    const seam = material(new T.Color(profile.jacket).multiplyScalar(.69));
    const trim = material(new T.Color(profile.jacket).lerp(new T.Color(0xe9ddc7), .22));
    const metal = material(0xa69983, .32);
    function shape(group, geometry, surface, x, y, z, sx, sy, sz) {
      const mesh = new T.Mesh(geometry, surface);
      mesh.position.set(x, y, z);
      mesh.scale.set(sx, sy, sz);
      group.add(mesh);
      return mesh;
    }
    function oval(group, mat, x, y, z, sx, sy, sz) {
      return shape(group, Math.max(sx, sy, sz) < .073 ? detail : sphere, mat, x, y, z, sx, sy, sz);
    }
    function capsule(group, mat, x, y, z, radius, length, depth) {
      const key = radius + ':' + length;
      if (!assets.capsules.has(key)) assets.capsules.set(key, new T.CapsuleGeometry(radius, length, 5, 12));
      return shape(group, assets.capsules.get(key), mat, x, y, z, 1, 1, depth);
    }
    const torsoPivot = new T.Group();
    torsoPivot.position.y = .986;
    const body = new T.Group();
    body.position.y = -.986;
    torsoPivot.add(body);
    model.add(torsoPivot);

    const overcoat = profile.style === 'coat';
    const hooded = profile.style === 'hoodie';
    const relaxed = profile.relaxed ? 1.12 : 1;
    if (!garments.has(profile.style)) {
      const hem = overcoat ? -.31 : hooded ? -.238 : -.216;
      const waist = hooded || overcoat ? .169 : .149;
      garments.set(profile.style, garmentGeometry(T, [
        [overcoat ? .175 : .14, hem], [overcoat ? .182 : .158, hem + .022], [waist, -.119], [.166, -.058],
        [.188, .066], [.203, .145], [.218, .183], [.195, .216], [.111, .235], [.047, .228],
      ]));
    }
    shape(body, garments.get(profile.style), jacket, 0, 1.30, .005, profile.build, 1, overcoat ? .66 : hooded ? .62 : .57);
    if (hooded) {
      const hood = oval(body, jacket, 0, 1.493, .089, .112, .094, .105);
      hood.rotation.x = -.34;
      oval(body, seam, 0, 1.545, .116, .084, .024, .052);
    }
    if (profile.style === 'denim' || profile.style === 'field') {
      const yoke = oval(body, seam, 0, 1.442, .102, .169 * profile.build, .006, .019);
      yoke.rotation.x = -.11;
    }
    if (profile.style === 'blazer') {
      oval(body, seam, 0, 1.271, .088, .004, .137, .012);
    }
    const hips = capsule(model, pants, 0, 1.005, .002, .148, .075, .67);
    const neckline = new T.Shape();
    neckline.moveTo(-.065, .101);
    neckline.quadraticCurveTo(0, .067, .065, .101);
    neckline.lineTo(.039, -.098);
    neckline.lineTo(-.039, -.098);
    neckline.closePath();
    const collarOpening = shape(body, new T.ShapeGeometry(neckline), shirt, 0, 1.419, overcoat || hooded ? -.134 : -.125, profile.style === 'denim' ? 1.03 : .85, 1, 1);
    collarOpening.rotation.y = Math.PI;
    shape(body, unitBox, seam, 0, overcoat ? 1.166 : 1.226, -.103, .013, overcoat ? .322 : .211, .017);
    if (hooded) {
      shape(body, unitBox, seam, 0, 1.187, -.111, .164, .056, .014);
      for (const side of [-1, 1]) {
        const cord = shape(body, unitBox, trim, side * .035, 1.425, -.124, .007, .101, .009);
        cord.rotation.z = side * .18;
      }
    }
    capsule(body, skin, 0, 1.59, -.008, .055, .067, .94);
    const headPivot = new T.Group();
    headPivot.position.y = 1.617;
    const head = new T.Group();
    head.position.y = -headPivot.position.y;
    headPivot.add(head);
    body.add(headPivot);
    const motorEye = new T.Object3D();
    model.add(motorEye);
    model.userData.motorEye = motorEye;
    const jaw = profile.jaw ?? 1;
    if (!assets.faces.has(jaw)) assets.faces.set(jaw, faceGeometry(T, jaw));
    const faceMaterial = material(profile.skin, 0, { vertexColors: true, roughness: .72 });
    shape(head, assets.faces.get(jaw), faceMaterial, 0, 0, 0, 1, 1, 1);
    const hairStyle = profile.hairStyle ?? 'crop';
    if (!assets.hairstyles.has(hairStyle)) assets.hairstyles.set(hairStyle, hairGeometry(T, hairStyle));
    const styledHair = material(profile.hair, 0, { vertexColors: true, roughness: .86 });
    shape(head, assets.hairstyles.get(hairStyle), styledHair, 0, 0, 0, 1, 1, 1);
    if (hairStyle === 'tied') oval(head, hair, 0, 1.716, .106, .051, .057, .052);
    if (hairStyle === 'bob') {
      for (const side of [-1, 1]) {
        const end = oval(head, hair, side * .076, 1.689, .057, .043, .093, .069);
        end.rotation.z = side * .11;
      }
    }
    const nose = oval(head, skin, .001, 1.733, -.103, .0155, .035, .019);
    nose.rotation.x = -.22;
    oval(head, skin, .001, 1.712, -.121, .015, .012, .016);
    const eyelids = [];
    const lips = material(new T.Color(profile.skin).lerp(new T.Color(0x6f433b), .46));
    const mouth = material(profile.beard ? 0x402b23 : 0x6a4139);
    if (profile.beard) {
      const stubble = material(new T.Color(profile.skin).lerp(new T.Color(profile.hair), .66));
      oval(head, stubble, 0, 1.649, -.081, .057, .021, .028);
      oval(head, stubble, 0, 1.696, -.103, .031, .008, .011);
      for (const side of [-1, 1]) oval(head, stubble, side * .063, 1.670, -.066, .021, .027, .023);
    }
    oval(head, lips, 0, 1.679, -.109, .029, .008, .009);
    oval(head, mouth, 0, 1.682, -.116, .028, .0026, .004);
    for (const side of [-1, 1]) {
      const ear = oval(head, skin, side * .100, 1.739, .004, .017, .030, .020);
      ear.rotation.z = side * -.16;
      oval(head, skinWarm, side * .106, 1.743, -.010, .007, .016, .009);
      oval(head, skin, side * .099, 1.715, -.001, .011, .012, .013);
      oval(head, skin, side * .020, 1.707, -.113, .010, .010, .013);
      oval(head, skinWarm, side * .013, 1.705, -.125, .005, .003, .003);
      const eye = new T.Group();
      eye.position.set(side * .039, 1.759, -.091);
      eye.rotation.y = side * -.12;
      head.add(eye);
      eyelids.push(eye);
      oval(eye, eyeWhite, 0, 0, 0, .018, .0063, .008);
      oval(eye, iris, -.001, .0008, -.0069, .0061, .0059, .004);
      oval(eye, pupil, -.001, .0008, -.0105, .0028, .003, .002);
      oval(head, skinWarm, side * .039, 1.765, -.092, .019, .0019, .006);
      const brow = oval(head, hair, side * .041, 1.779, -.098, .022, .0046, .007);
      brow.rotation.z = side * -.1;
      if (profile.glasses) {
        const x = side * .04;
        for (const edge of [-1, 1]) {
          shape(head, unitBox, black, x, 1.764 + edge * .015, -.109, .067, .006, .009);
          shape(head, unitBox, black, x + edge * .03, 1.764, -.108, .006, .027, .008);
        }
        shape(head, unitBox, black, side * .076, 1.766, -.067, .008, .009, .067);
      }
    }
    if (profile.glasses) shape(head, unitBox, black, 0, 1.768, -.116, .023, .009, .008);
    if (profile.uniform) {
      const badge = material(0xc6af63, .3);
      shape(body, unitBox, badge, -.101, 1.437, -.114, .041, .05, .012);
      oval(head, jacket, 0, 1.843, .003, .109, .055, .103);
      oval(head, black, 0, 1.838, -.069, .113, .013, .096);
      shape(head, unitBox, badge, 0, 1.871, -.082, .028, .025, .012);
    } else {
      for (const side of [-1, 1]) {
        const collar = shape(body, unitBox, trim, side * .055, 1.510, -.107, .045, .082, .018);
        collar.rotation.z = side * -.32;
        if (profile.style === 'field' || profile.style === 'denim') {
          const y = profile.style === 'field' ? 1.258 : 1.407;
          shape(body, unitBox, jacket, side * .109, y, -.1, .075, .067, .018);
          shape(body, unitBox, trim, side * .109, y + .035, -.111, .078, .009, .014);
        }
      }
      if (profile.style === 'field') {
        shape(body, unitBox, metal, -.106, 1.436, -.108, .046, .008, .008);
      } else if (profile.style === 'denim') {
        for (const y of [1.18, 1.225, 1.27, 1.315]) oval(body, metal, .008, y, -.11, .008, .008, .005);
      } else if (profile.style === 'blazer' || overcoat) {
        for (const side of [-1, 1]) {
          const lapel = shape(body, unitBox, trim, side * .053, 1.421, -.121, .032, .139, .011);
          lapel.rotation.z = side * -.21;
        }
        for (const y of [1.205, 1.251, 1.297]) oval(body, black, .007, y, -.107, .007, .007, .005);
      } else if (!hooded) {
        oval(body, seam, 0, 1.106, 0, .154, .026, .088);
        shape(body, unitBox, metal, 0, 1.339, -.122, .014, .025, .009);
      }
    }

    let helmet = null;
    function createHelmet() {
      const gear = new T.Group();
      gear.name = 'Motosiklet kaskı';
      gear.position.y = -headPivot.position.y;
      headPivot.add(gear);
      const shell = material(0x343e42, .33, { roughness: .29 });
      const edge = material(0x181c1e, .12, { roughness: .63 });
      const panel = material(0xb7a58c, .27, { roughness: .34 });
      const visor = new T.MeshPhysicalMaterial({
        color: 0x6d8790, metalness: .18, roughness: .13, clearcoat: .68,
        transparent: true, opacity: .66, depthWrite: false, side: T.DoubleSide,
      });
      const pi = Math.PI;
      function section(surface, start, width, top, height, scale = 1) {
        const geometry = new T.SphereGeometry(1, 22, 9, start * pi, width * pi, top, height);
        return shape(gear, geometry, surface, 0, 1.766, .018, .137 * scale, .154 * scale, .173 * scale);
      }
      section(shell, 0, 2, 0, 1.27);
      section(shell, -.18, 1.36, 1.24, 1.40);
      section(shell, 1.16, .68, 1.94, .70);
      section(visor, 1.16, .68, 1.24, .73, 1.015);
      section(edge, 1.16, .68, 1.22, .055, 1.020);
      section(edge, 1.16, .68, 1.94, .055, 1.020);
      for (const side of [-1, 1]) {
        oval(gear, edge, side * .134, 1.767, -.028, .013, .027, .029);
        oval(gear, panel, side * .144, 1.767, -.028, .007, .012, .014);
      }
      oval(gear, edge, 0, 1.682, -.124, .041, .014, .009);
      return gear;
    }

    model.userData.setHelmet = (worn) => {
      if (worn && !helmet) helmet = createHelmet();
      if (helmet) helmet.visible = Boolean(worn);
    };

    const armLength = .255;
    const forearmLength = .249;
    const thighLength = .418;
    const shinLength = .45;
    const limbs = [];
    for (const side of [-1, 1]) {
      const arm = new T.Group();
      arm.position.set(side * .218 * profile.build, 1.49, 0);
      arm.rotation.z = side * .099;
      const upperSleeve = shape(arm, garments.get('upperSleeve'), jacket, 0, 0, 0, profile.build, 1, 1.055);
      const forearm = new T.Group();
      forearm.position.y = -armLength;
      if (side === 1) {
        const phoneAnchor = new T.Group();
        phoneAnchor.name = 'Telefon tutuşu';
        phoneAnchor.position.set(.008, -.261, -.026);
        forearm.add(phoneAnchor);
        model.userData.phoneAnchor = phoneAnchor;
      }
      shape(forearm, garments.get('lowerSleeve'), jacket, 0, 0, 0, profile.build, 1, 1.045);
      oval(forearm, seam, 0, -.210, 0, .041 * profile.build, .014, .042);
      oval(forearm, skin, 0, -forearmLength, 0, .032, .043, .029);
      const thumb = oval(forearm, skin, side * -.029, -.26, -.018, .012, .029, .014);
      thumb.rotation.z = -side * .33;
      for (const [index, length] of [.025, .029, .027, .022].entries()) {
        oval(forearm, skin, -.024 + index * .016, -.293, -.012, .009, length, .012);
      }
      if (!profile.uniform && side < 0 && profile.style === 'field') {
        shape(forearm, unitBox, black, 0, -.222, -.031, .067, .019, .012);
        shape(forearm, unitBox, metal, 0, -.222, -.04, .025, .026, .009);
      }
      arm.add(forearm);
      body.add(arm);
      const leg = new T.Group();
      leg.position.set(side * .107, .986, 0);
      shape(leg, garments.get('trouserThigh'), pants, 0, 0, 0, profile.build, 1, .96);
      if (!profile.uniform && profile.style === 'bomber') {
        const pocket = material(new T.Color(profile.pants).lerp(new T.Color(0xd4bd98), .12));
        shape(leg, unitBox, pocket, side * .075, -.197, -.001, .029, .126, .116);
      }
      const shin = new T.Group();
      shin.position.y = -thighLength;
      shape(shin, garments.get('trouserShin'), pants, 0, 0, .004, profile.build, 1, .99);
      const foot = new T.Group();
      foot.position.y = -shinLength;
      shape(foot, assets.shoe, shoe, 0, 0, 0, 1, 1, 1);
      shape(foot, assets.sole, sole, 0, 0, 0, 1, 1, 1);
      if (!profile.uniform && (profile.style === 'denim' || hooded)) {
        for (const [y, z] of [[.006, -.075], [-.002, -.097], [-.014, -.120]]) {
          shape(foot, unitBox, sole, 0, y, z, .081, .006, .009);
        }
      }
      shin.add(foot);
      leg.add(shin);
      model.add(leg);
      limbs.push({ side, arm, forearm, upperSleeve, leg, shin, foot, armPole: new T.Vector3(side * .65, -1, .08), kneePole: new T.Vector3(side * .18, .06, -1) });
    }
    model.scale.setScalar(profile.height);
    const expressionOffset = Array.from(profile.name).reduce((sum, letter) => sum + letter.charCodeAt(0), 0) * .037;
    const blinkInterval = 3.8 + profile.height * 1.17;
    function animateEyes(time) {
      const moment = T.MathUtils.euclideanModulo(time + expressionOffset, blinkInterval);
      const blink = Math.max(0, 1 - Math.abs(moment - .10) / .10);
      const openness = 1 - T.MathUtils.smoothstep(blink, 0, 1) * .94;
      for (const eye of eyelids) eye.scale.y = openness;
    }

    let motorCockpit = false;
    let positionWasOffset = false;
    const standingPosition = new T.Vector2();
    function rememberStandingPosition() {
      if (positionWasOffset) return;
      standingPosition.set(model.position.y, model.position.z);
      positionWasOffset = true;
    }

    function setMotorCockpit(enabled) {
      if (motorCockpit === enabled) return;
      motorCockpit = enabled;
      headPivot.visible = !enabled;
      hips.visible = !enabled;
      for (const part of body.children) {
        if (part.isMesh) part.visible = !enabled;
      }
      for (const { leg, upperSleeve } of limbs) {
        leg.visible = !enabled;
        upperSleeve.visible = !enabled;
      }
    }

    function resetGroundPose() {
      torsoPivot.position.set(0, .986, 0);
      hips.position.set(0, 1.005, .002);
      hips.rotation.y = 0;
      for (const { side, leg } of limbs) leg.position.set(side * .107, .986, 0);
    }

    function resetRide() {
      if (positionWasOffset) {
        model.position.y = standingPosition.x;
        model.position.z = standingPosition.y;
        positionWasOffset = false;
      }
      model.rotation.x = 0;
      model.rotation.z = 0;
      resetGroundPose();
      torsoPivot.rotation.set(0, 0, 0);
      headPivot.rotation.set(0, 0, 0);
      setMotorCockpit(false);
      for (const { forearm, leg, shin, foot } of limbs) {
        leg.rotation.set(0, 0, 0);
        forearm.rotation.set(0, 0, 0);
        shin.rotation.set(0, 0, 0);
        foot.rotation.set(0, 0, 0);
      }
    }

    model.userData.pose = (stride = 0, wave = false) => {
      resetRide();
      torsoPivot.rotation.set(.038 * Math.abs(stride), -.17 * stride, .052 * stride);
      headPivot.rotation.set(0, .10 * stride, -.034 * stride);
      for (const { side, arm, forearm, leg, shin, foot } of limbs) {
        const step = stride * side;
        leg.rotation.x = step;
        shin.rotation.x = -Math.max(0, -step) * .74;
        foot.rotation.x = -(step + shin.rotation.x) * .51;
        arm.rotation.set(-step * .62, 0, wave && side === 1 ? 2.1 : side * .087);
        forearm.rotation.x = wave && side === 1 ? .56 : .08 + Math.max(0, -step) * .34;
      }
    };
    model.userData.sit = (seatHeight = .45, handRaised = false) => {
      resetRide();
      rememberStandingPosition();
      model.position.y += seatHeight - .91 * profile.height;
      torsoPivot.rotation.x = .07;
      for (const { side, arm, forearm, leg, shin, foot } of limbs) {
        const raised = handRaised && side === 1;
        arm.rotation.set(raised ? .12 : .28, 0, raised ? 2.65 : side * .09);
        forearm.rotation.x = raised ? .22 : .67;
        leg.rotation.set(1.5, side * .095, 0);
        shin.rotation.x = -1.44;
        foot.rotation.x = -.06;
      }
    };
    model.userData.idle = (time, phase = 0) => {
      const variation = phase + expressionOffset;
      const breath = Math.sin(time * 1.67 + variation);
      torsoPivot.rotation.z = breath * .010;
      torsoPivot.rotation.y = Math.sin(time * .44 + variation) * .031;
      headPivot.rotation.set(.021 + breath * .023, Math.sin(time * .53 + variation) * .14, -breath * .014);
      animateEyes(time + phase);
    };
    model.userData.swim = (phase, power, immersion) => {
      resetRide();
      rememberStandingPosition();
      model.position.z = .91 * profile.height * immersion;
      model.rotation.x = -1.36 * immersion;
      model.rotation.z = Math.sin(phase) * .14 * power * immersion;
      for (const { side, arm, leg } of limbs) {
        const stroke = phase + (side > 0 ? Math.PI : 0);
        const angle = Math.sin(stroke) * 1.64 + Math.sin(stroke * 2) * .48;
        const armPitch = T.MathUtils.lerp(.15 + Math.sin(stroke) * .47, angle, power) * immersion;
        arm.rotation.set(armPitch, 0, side * (.1 + (.24 + Math.cos(stroke) * .13) * immersion));
        leg.rotation.set(Math.sin(stroke * 2.5) * (.12 + power * .19) * side * immersion, 0, 0);
      }
    };

    const towardFoot = new T.Vector3();
    const towardGrip = new T.Vector3();
    const down = new T.Vector3(0, -1, 0);
    const direction = new T.Vector3();
    const bend = new T.Vector3();
    const joint = new T.Vector3();
    const up = new T.Vector3(0, 1, 0);
    // Match the steering pivot and footwell measured from the jet ski saddle.
    const steeringPivot = new T.Vector3(0, .21, -.732);
    const footwellY = -.305;
    // Contact points on the sport motorcycle, in metres from its ground-level origin.
    const motorSeatY = 1;
    const motorSeatZ = .34;
    const motorGrip = new T.Vector3(.398, 1.264, -.357);
    const motorPeg = new T.Vector3(.225, .421, .155);
    const motorKneePole = new T.Vector3();
    const torsoInverse = new T.Quaternion();
    const rotation = new T.Quaternion();
    function reach(upper, lower, delta, pole, upperLength, lowerLength) {
      const distance = T.MathUtils.clamp(delta.length(), Math.abs(upperLength - lowerLength) + .005, upperLength + lowerLength - .002);
      direction.copy(delta).normalize();
      // Locate the elbow or knee on the triangle between the shoulder or hip and its target.
      const along = (upperLength * upperLength - lowerLength * lowerLength + distance * distance) / (2 * distance);
      bend.copy(pole).addScaledVector(direction, -direction.dot(pole)).normalize();
      joint.copy(direction).multiplyScalar(along).addScaledVector(bend, Math.sqrt(Math.max(0, upperLength * upperLength - along * along)));
      upper.quaternion.setFromUnitVectors(down, bend.copy(joint).normalize());
      bend.copy(direction).multiplyScalar(distance).sub(joint).normalize().applyQuaternion(rotation.copy(upper.quaternion).invert());
      lower.quaternion.setFromUnitVectors(down, bend);
    }

    const toeRotation = new T.Quaternion();
    const toeAxis = new T.Vector3(1, 0, 0);
    model.userData.walk = (phase = 0, weight = 0, wave = false, running = 0) => {
      resetRide();
      const effort = T.MathUtils.clamp(weight, 0, 1);
      const run = T.MathUtils.clamp(running, 0, 1);
      const stride = Math.sin(phase);
      const opposite = Math.cos(phase);
      const time = performance.now() / 1000;
      const rest = 1 - effort;
      const breath = Math.sin(time * 1.67 + expressionOffset) * rest;
      animateEyes(time);
      const hipDrop = effort * (.031 + .052 * Math.abs(opposite));
      const stance = T.MathUtils.lerp(.62, .47, run);
      const strideSpan = T.MathUtils.lerp(.335, .395, run) * effort;
      const bob = run * effort * .03 * Math.abs(stride);
      torsoPivot.position.set(stride * -.014 * effort + breath * .003, .986 - hipDrop + bob, 0);
      hips.position.x = torsoPivot.position.x;
      hips.position.y = torsoPivot.position.y + .019;
      hips.rotation.y = -.068 * stride * effort;
      torsoPivot.rotation.set((-.023 - .13 * run) * effort + breath * .014, stride * effort * .092, stride * effort * .025 + breath * .008);
      headPivot.rotation.set(.022 * effort - breath * .014, -.068 * stride * effort + Math.sin(time * .53 + expressionOffset) * .075 * rest, -.019 * stride * effort);

      for (const { side, arm, forearm, leg, shin, foot, kneePole } of limbs) {
        const cycle = T.MathUtils.euclideanModulo(phase / (Math.PI * 2) + (side > 0 ? 0 : .5), 1);
        const contact = cycle < stance;
        const travel = contact ? cycle / stance : (cycle - stance) / (1 - stance);
        let rise, offset, pitch;
        if (contact) {
          const heel = 1 - T.MathUtils.smoothstep(travel, 0, .21);
          const toe = T.MathUtils.smoothstep(travel, .72, 1);
          rise = (.017 * heel + .035 * toe) * effort;
          offset = T.MathUtils.lerp(-strideSpan, strideSpan, travel);
          pitch = (.20 * heel - .24 * toe) * effort;
        } else {
          const arc = Math.sin(Math.PI * travel);
          rise = ((.066 + .109 * run) * arc + T.MathUtils.lerp(.035, .017, travel)) * effort;
          offset = T.MathUtils.lerp(strideSpan, -strideSpan, T.MathUtils.smoothstep(travel, 0, 1));
          pitch = T.MathUtils.lerp(-.24, .20, travel) * effort;
        }
        leg.position.x += torsoPivot.position.x;
        leg.position.y = torsoPivot.position.y;
        towardFoot.set(side * .108 - leg.position.x, .118 + rise - leg.position.y, offset);
        reach(leg, shin, towardFoot, kneePole, thighLength, shinLength);
        foot.quaternion.copy(leg.quaternion).multiply(shin.quaternion).invert()
          .multiply(toeRotation.setFromAxisAngle(toeAxis, pitch));
        const armSwing = -Math.cos(cycle * Math.PI * 2) * (.26 + run * .27) * effort / relaxed;
        const waving = wave && side === 1;
        arm.rotation.set(waving ? .16 : armSwing + breath * .024, 0, waving ? 1.83 : side * (.084 + .013 * profile.build));
        forearm.rotation.x = waving ? .75 : .13 + run * .57 * effort + Math.max(0, armSwing) * .23;
      }
    };

    const phoneAttitude = new T.Quaternion().setFromEuler(new T.Euler(-.26, -.16, -.035));
    const liftedArm = new T.Quaternion().setFromEuler(new T.Euler(.71, -.08, .075));
    const bentArm = new T.Quaternion().setFromEuler(new T.Euler(1.09, .10, -.16));
    const right = limbs[1];
    model.userData.holdPhone = (progress = 1) => {
      const lift = T.MathUtils.clamp(progress, 0, 1);
      if (lift === 0) return;
      right.arm.quaternion.slerp(liftedArm, lift);
      right.forearm.quaternion.slerp(bentArm, lift);
      const anchor = model.userData.phoneAnchor;
      anchor.quaternion.copy(right.arm.quaternion).multiply(right.forearm.quaternion).invert().multiply(phoneAttitude);
      headPivot.rotation.x += .19 * lift;
    };

    model.userData.ride = (steer = 0) => {
      resetGroundPose();
      rememberStandingPosition();
      const turn = T.MathUtils.clamp(steer, -1, 1);
      const height = profile.height;
      const hipHeight = .116;
      model.position.y = hipHeight - torsoPivot.position.y * height;
      model.position.z = 0;
      model.rotation.x = 0;
      model.rotation.z = 0;
      torsoPivot.rotation.set(-.69 - .085 * Math.abs(turn), -.06 * turn, -.07 * turn);
      headPivot.rotation.set(.59, -.13 * turn, .05 * turn);
      setMotorCockpit(false);
      torsoInverse.copy(torsoPivot.quaternion).invert();
      const barTurn = -.26 * turn;
      for (const { side, arm, forearm, leg, shin, foot, armPole, kneePole } of limbs) {
        towardGrip.set(side * .3, -.013, .044).applyAxisAngle(up, barTurn).add(steeringPivot);
        towardGrip.y -= model.position.y;
        towardGrip.divideScalar(height).sub(torsoPivot.position).applyQuaternion(torsoInverse).add(torsoPivot.position).sub(arm.position);
        reach(arm, forearm, towardGrip, armPole, armLength, forearmLength);

        towardFoot.set(side * .395, footwellY + .114 * height - model.position.y, .028).divideScalar(height).sub(leg.position);
        reach(leg, shin, towardFoot, kneePole, thighLength, shinLength);
        foot.quaternion.copy(leg.quaternion).multiply(shin.quaternion).invert()
          .multiply(rotation.setFromAxisAngle(up, side * -.095));
      }
    };

    model.userData.rideMotor = (steer = 0, firstPerson = false) => {
      resetGroundPose();
      rememberStandingPosition();
      const turn = T.MathUtils.clamp(steer, -1, 1);
      const height = profile.height;
      model.position.y = motorSeatY + (.137 - torsoPivot.position.y) * height;
      model.position.z = motorSeatZ;
      model.rotation.x = 0;
      model.rotation.z = 0;
      torsoPivot.rotation.set(-.72 - .035 * Math.abs(turn), -.045 * turn, -.09 * turn);
      headPivot.rotation.set(.64, -.095 * turn, .06 * turn);
      // Pull the camera back to keep both grips in frame. Only the arms are visible from here.
      motorEye.position.set(0, (1.69 - model.position.y) / height, (.38 - motorSeatZ) / height);
      setMotorCockpit(firstPerson);
      torsoInverse.copy(torsoPivot.quaternion).invert();

      for (const { side, arm, forearm, leg, shin, foot, armPole } of limbs) {
        towardGrip.set(side * motorGrip.x, motorGrip.y, motorGrip.z);
        towardGrip.sub(model.position).divideScalar(height).sub(torsoPivot.position)
          .applyQuaternion(torsoInverse).add(torsoPivot.position).sub(arm.position);
        reach(arm, forearm, towardGrip, armPole, armLength, forearmLength);

        // The ankle sits above and slightly behind the peg, under the sole's arch.
        towardFoot.set(side * motorPeg.x, motorPeg.y + .112 * height, motorPeg.z + .072 * height);
        towardFoot.sub(model.position).divideScalar(height).sub(leg.position);
        motorKneePole.set(side * .72, .08, -1);
        reach(leg, shin, towardFoot, motorKneePole, thighLength, shinLength);
        foot.quaternion.copy(leg.quaternion).multiply(shin.quaternion).invert()
          .multiply(rotation.setFromAxisAngle(up, side * -.09));
      }
    };

    function batchDetails(group) {
      const byGeometry = new Map();
      for (const part of group.children) {
        if (!part.isMesh) continue;
        if (!byGeometry.has(part.geometry)) byGeometry.set(part.geometry, new Map());
        const byMaterial = byGeometry.get(part.geometry);
        if (!byMaterial.has(part.material)) byMaterial.set(part.material, []);
        byMaterial.get(part.material).push(part);
      }
      for (const [geometry, byMaterial] of byGeometry) {
        for (const [surface, parts] of byMaterial) {
          if (parts.length < 3) continue;
          const batch = new T.InstancedMesh(geometry, surface, parts.length);
          parts.forEach((part, index) => {
            part.updateMatrix();
            batch.setMatrixAt(index, part.matrix);
          });
          group.remove(...parts);
          group.add(batch);
        }
      }
    }

    batchDetails(body);
    batchDetails(head);
    for (const { forearm, foot } of limbs) {
      batchDetails(forearm);
      batchDetails(foot);
    }
    return model;
  }

  return { profiles, civilians, staff, create };
})();

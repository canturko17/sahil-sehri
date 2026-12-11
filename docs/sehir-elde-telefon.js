'use strict';

window.SehirEldeTelefon = (() => {
  const handsets = new WeakMap();
  const gripOffset = .033;

  function roundedRectangle(path, x, y, width, height, radius) {
    path.moveTo(x + radius, y);
    path.lineTo(x + width - radius, y);
    path.quadraticCurveTo(x + width, y, x + width, y + radius);
    path.lineTo(x + width, y + height - radius);
    path.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    path.lineTo(x + radius, y + height);
    path.quadraticCurveTo(x, y + height, x, y + height - radius);
    path.lineTo(x, y + radius);
    path.quadraticCurveTo(x, y, x + radius, y);
    path.closePath();
  }

  function displayTexture(T) {
    const canvas = document.createElement('canvas');
    canvas.width = 224;
    canvas.height = 448;
    const ctx = canvas.getContext('2d');
    ctx.beginPath();
    roundedRectangle(ctx, 1, 1, 222, 446, 18);
    ctx.clip();

    const wallpaper = ctx.createLinearGradient(0, 0, 224, 448);
    wallpaper.addColorStop(0, '#214052');
    wallpaper.addColorStop(.51, '#48727b');
    wallpaper.addColorStop(1, '#152833');
    ctx.fillStyle = wallpaper;
    ctx.fillRect(0, 0, 224, 448);

    ctx.fillStyle = '#f5f0de';
    ctx.font = '700 25px Arial';
    ctx.fillText('Sahil Şehri', 16, 70);
    ctx.fillStyle = '#142831';
    ctx.beginPath();
    roundedRectangle(ctx, 13, 96, 198, 247, 12);
    ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.strokeStyle = '#405562';
    ctx.lineWidth = 7;
    for (let y = 127; y < 343; y += 40) {
      ctx.beginPath();
      ctx.moveTo(12, y + 19);
      ctx.lineTo(216, y - 28);
      ctx.stroke();
    }
    for (let x = 28; x < 240; x += 44) {
      ctx.beginPath();
      ctx.moveTo(x - 29, 93);
      ctx.lineTo(x + 25, 349);
      ctx.stroke();
    }
    ctx.strokeStyle = '#edce84';
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(62, 254);
    ctx.lineTo(105, 245);
    ctx.lineTo(85, 158);
    ctx.lineTo(137, 146);
    ctx.stroke();
    ctx.fillStyle = '#f6de99';
    ctx.beginPath();
    ctx.arc(62, 254, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = '#f5f0de';
    ctx.lineWidth = 4;
    for (const x of [49, 112, 175]) {
      ctx.beginPath();
      ctx.arc(x, 382, 15, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#eef3e7';
    ctx.fillRect(76, 432, 72, 4);
    ctx.fillStyle = '#14212a';
    ctx.beginPath();
    roundedRectangle(ctx, 86, 8, 52, 13, 6);
    ctx.fill();

    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }

  function build(T) {
    const group = new T.Group();
    group.name = 'Elde tutulan telefon';
    const metal = new T.MeshStandardMaterial({ color: 0x576476, roughness: .32, metalness: .62 });
    const caseBack = new T.MeshStandardMaterial({ color: 0x283b4a, roughness: .42, metalness: .23 });
    const frame = new T.MeshStandardMaterial({ color: 0x161e24, roughness: .49, metalness: .38 });
    const lens = new T.MeshStandardMaterial({ color: 0x18242e, roughness: .23, metalness: .54 });
    const lensGlass = new T.MeshStandardMaterial({ color: 0x446778, roughness: .28, metalness: .55 });
    const flash = new T.MeshStandardMaterial({ color: 0xded3b1, roughness: .41 });

    function shell(width, height, depth, radius, z, material) {
      const outline = new T.Shape();
      roundedRectangle(outline, -width / 2, -height / 2, width, height, radius);
      const geometry = new T.ExtrudeGeometry(outline, {
        depth,
        bevelEnabled: true,
        bevelSegments: 2,
        bevelThickness: .0007,
        bevelSize: .0007,
        curveSegments: 5,
      });
      geometry.translate(0, 0, -depth / 2);
      const mesh = new T.Mesh(geometry, material);
      mesh.position.set(0, gripOffset, z);
      group.add(mesh);
      return mesh;
    }

    function cylinder(radius, height, material, x, y, z) {
      const part = new T.Mesh(new T.CylinderGeometry(radius, radius, height, 14), material);
      part.rotation.x = Math.PI / 2;
      part.position.set(x, gripOffset + y, z);
      group.add(part);
    }

    shell(.077, .152, .010, .009, 0, metal);
    shell(.073, .148, .002, .009, -.005, caseBack);
    shell(.073, .147, .002, .008, .005, frame);

    const screen = new T.Mesh(new T.PlaneGeometry(.067, .140), new T.MeshBasicMaterial({
      map: displayTexture(T),
      alphaTest: .3,
    }));
    screen.position.set(0, gripOffset, .0069);
    group.add(screen);

    const cameraBump = shell(.026, .041, .002, .005, -.007, frame);
    cameraBump.position.set(-.020, gripOffset + .048, -.007);
    for (const y of [.057, .038]) {
      cylinder(.0082, .002, metal, -.022, y, -.009);
      cylinder(.0065, .0025, lens, -.022, y, -.0097);
      cylinder(.0034, .001, lensGlass, -.022, y, -.0112);
    }
    cylinder(.0028, .001, flash, -.012, .048, -.0098);

    const power = new T.Mesh(new T.BoxGeometry(.0024, .014, .0031), frame);
    power.position.set(.039, gripOffset + .027, 0);
    group.add(power);
    const volume = new T.Mesh(new T.BoxGeometry(.0024, .027, .0031), frame);
    volume.position.set(-.039, gripOffset + .023, 0);
    group.add(volume);
    return group;
  }

  function create(T) {
    if (!handsets.has(T)) handsets.set(T, build(T));
    return handsets.get(T).clone();
  }

  return { create };
})();

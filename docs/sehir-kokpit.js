'use strict';

window.SehirKokpit = (() => {
  function create(T) {
    const group = new T.Group();
    group.name = 'Sürücü kabini';
    const eye = new T.Object3D();
    eye.position.set(-.38, 1.29, .42);
    group.add(eye);

    const material = (color, roughness, metalness = 0) =>
      new T.MeshStandardMaterial({ color, roughness, metalness });
    const leather = material(0x272a2a, .91);
    const softBlack = material(0x181a1c, .76);
    const rubber = material(0x0f1213, .96);
    const vinyl = material(0x343936, .74);
    const seam = material(0x969082, .83);
    const brushed = material(0x8e9799, .39, .49);
    const upholstery = material(0x555755, .92);
    const mirror = material(0x516672, .2, .55);
    const paint = new T.MeshPhysicalMaterial({
      color: 0x4d626b, roughness: .34, metalness: .37, clearcoat: .8, clearcoatRoughness: .24,
    });
    const glass = new T.MeshBasicMaterial({ color: 0x161c20, transparent: true, opacity: .22 });
    const whiteLight = new T.MeshBasicMaterial({ color: 0xa9cbd3 });
    const rearLight = new T.MeshBasicMaterial({ color: 0xf3a28c });
    const cube = new T.BoxGeometry(1, 1, 1);
    const up = new T.Vector3(0, 1, 0);

    function part(parent, geometry, surface, x, y, z) {
      const mesh = new T.Mesh(geometry, surface);
      mesh.position.set(x, y, z);
      parent.add(mesh);
      return mesh;
    }

    function box(parent, surface, x, y, z, w, h, d) {
      const mesh = part(parent, cube, surface, x, y, z);
      mesh.scale.set(w, h, d);
      return mesh;
    }

    function rounded(parent, surface, x, y, z, w, h, d, radius) {
      const r = Math.min(radius, w * .45, h * .45, d * .45);
      const shape = new T.Shape();
      const halfW = w / 2 - r;
      const halfH = h / 2 - r;
      shape.moveTo(-halfW, -halfH);
      shape.lineTo(halfW, -halfH);
      shape.lineTo(halfW, halfH);
      shape.lineTo(-halfW, halfH);
      shape.closePath();
      const geometry = new T.ExtrudeGeometry(shape, {
        depth: Math.max(.004, d - 2 * r), bevelEnabled: true, bevelSegments: 3,
        bevelThickness: r, bevelSize: r, curveSegments: 2,
      }).translate(0, 0, -Math.max(.004, d - 2 * r) / 2);
      return part(parent, geometry, surface, x, y, z);
    }

    function beam(parent, surface, start, finish, width, depth) {
      const from = new T.Vector3(...start);
      const to = new T.Vector3(...finish);
      const direction = to.clone().sub(from);
      const center = from.lerp(to, .5);
      const shape = rounded(parent, surface, center.x, center.y, center.z, width, direction.length(), depth, .012);
      shape.quaternion.setFromUnitVectors(up, direction.normalize());
      return shape;
    }

    function makeHood() {
      const rows = [
        [-.99, .86, .857, .821], [-1.22, .884, .852, .812], [-1.69, .922, .832, .788],
        [-2.14, .878, .781, .753], [-2.39, .792, .718, .707],
      ];
      const vertices = [];
      const indices = [];
      for (const [z, width, middle, edge] of rows) {
        vertices.push(-width, edge, z, -width * .47, middle - .012, z, 0, middle, z,
          width * .47, middle - .012, z, width, edge, z);
      }
      for (let row = 0; row < rows.length - 1; row++) {
        for (let column = 0; column < 4; column++) {
          const here = row * 5 + column;
          const next = here + 5;
          indices.push(here, here + 1, next, here + 1, next + 1, next);
        }
      }
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      part(group, geometry, paint, 0, 0, 0);
      for (const side of [-1, 1]) {
        beam(group, rubber, [side * .662, .825, -1.07], [side * .463, .85, -1.14], .015, .018);
      }
    }

    makeHood();
    const dash = rounded(group, leather, 0, .79, -.66, 1.76, .196, .64, .053);
    dash.rotation.x = -.045;
    const lowerDash = rounded(group, vinyl, .02, .702, -.48, 1.69, .165, .35, .043);
    lowerDash.rotation.x = -.16;
    rounded(group, softBlack, 0, .619, -.465, 1.61, .167, .235, .034);
    rounded(group, brushed, .21, .791, -.319, 1.18, .018, .028, .007);
    const stitches = new T.InstancedMesh(cube, seam, 45);
    const stitch = new T.Object3D();
    stitch.scale.set(.009, .002, .004);
    stitch.rotation.y = .23;
    for (let i = 0; i < stitches.count; i++) {
      stitch.position.set(-.788 + i * .0355, .886, -.492);
      stitch.updateMatrix();
      stitches.setMatrixAt(i, stitch.matrix);
    }
    group.add(stitches);
    rounded(group, leather, -.375, .895, -.705, .574, .257, .329, .06);
    rounded(group, rubber, -.374, .917, -.532, .51, .176, .076, .03);
    box(group, softBlack, -.373, .918, -.485, .446, .142, .019);

    for (const side of [-1, 1]) {
      beam(group, softBlack, [side * .805, .844, -.987], [side * .642, 1.427, -.113], .088, .083);
      beam(group, upholstery, [side * .776, .861, -.959], [side * .617, 1.404, -.123], .041, .046);
      beam(group, leather, [side * .642, 1.425, -.11], [side * .745, 1.442, .618], .092, .083);
      beam(group, softBlack, [side * .785, .849, -.994], [side * .789, .872, .537], .105, .085);
      beam(group, brushed, [side * .764, .805, -.682], [side * .768, .799, .376], .033, .028);
      const door = rounded(group, vinyl, side * .786, .653, -.086, 1.39, .328, .13, .04);
      door.rotation.y = Math.PI / 2;
      const rest = rounded(group, leather, side * .722, .657, .21, .5, .052, .147, .018);
      rest.rotation.y = Math.PI / 2;
      const handle = rounded(group, brushed, side * .744, .755, -.275, .14, .031, .055, .01);
      handle.rotation.y = Math.PI / 2;
      const mirrorHolder = rounded(group, paint, side * .947, .936, -.576, .295, .116, .142, .033);
      mirrorHolder.rotation.y = side * .16;
      const mirrorGlass = rounded(group, mirror, side * .953, .94, -.50, .244, .079, .022, .009);
      mirrorGlass.rotation.y = side * .16;
      beam(group, softBlack, [side * .78, .875, -.509], [side * .925, .927, -.567], .065, .055);
    }

    rounded(group, leather, 0, 1.421, -.118, 1.36, .08, .106, .032);
    rounded(group, upholstery, 0, 1.464, .292, 1.34, .065, .827, .028);
    beam(group, softBlack, [.027, 1.397, -.212], [.024, 1.328, -.337], .037, .044);
    rounded(group, leather, .024, 1.313, -.306, .271, .064, .052, .016);
    rounded(group, mirror, .024, 1.315, -.278, .246, .045, .02, .008);
    const sunVisor = rounded(group, upholstery, -.407, 1.414, -.146, .385, .061, .035, .013);
    sunVisor.rotation.x = -.23;

    function vent(x, y, z, width) {
      rounded(group, brushed, x, y, z, width, .097, .04, .012);
      rounded(group, rubber, x, y, z + .021, width - .017, .071, .036, .008);
      for (let row = -2; row <= 2; row++) {
        box(group, vinyl, x, y + row * .0117, z + .043, width - .032, .004, .014);
      }
      rounded(group, brushed, x - width * .09, y, z + .051, .026, .025, .02, .006);
    }
    vent(-.728, .836, -.394, .147);
    vent(.198, .811, -.345, .237);
    vent(.633, .83, -.395, .261);
    rounded(group, leather, .207, .671, -.324, .373, .172, .097, .023);
    rounded(group, glass, .209, .68, -.266, .307, .113, .023, .009);
    for (const x of [.093, .207, .321]) {
      const dial = part(group, new T.CylinderGeometry(.025, .025, .023, 20), brushed, x, .645, -.252);
      dial.rotation.x = Math.PI / 2;
      const center = part(group, new T.CylinderGeometry(.018, .018, .008, 20), softBlack, x, .645, -.236);
      center.rotation.x = Math.PI / 2;
      box(group, whiteLight, x, .657, -.228, .003, .007, .003);
    }
    box(group, rearLight, .207, .718, -.247, .023, .009, .005);
    rounded(group, softBlack, .22, .51, -.079, .323, .098, .456, .032).rotation.x = -.13;
    beam(group, brushed, [.221, .537, .032], [.221, .654, .057], .032, .033);
    rounded(group, leather, .221, .669, .052, .062, .073, .077, .024);

    const wheelTilt = new T.Group();
    wheelTilt.rotation.x = -.18;
    wheelTilt.position.set(-.376, .968, -.192);
    group.add(wheelTilt);
    const steeringWheel = new T.Group();
    wheelTilt.add(steeringWheel);
    part(steeringWheel, new T.TorusGeometry(.147, .021, 12, 52), rubber, 0, .008, 0);
    part(steeringWheel, new T.TorusGeometry(.137, .003, 8, 52), seam, 0, .008, .015);
    for (const side of [-1, 1]) {
      beam(steeringWheel, vinyl, [side * .026, -.004, .001], [side * .136, .029, 0], .045, .032);
      rounded(steeringWheel, brushed, side * .088, .018, .022, .039, .027, .014, .006);
      box(steeringWheel, softBlack, side * .088, .018, .03, .025, .014, .005);
      box(steeringWheel, whiteLight, side * .088, .019, .034, .013, .003, .003);
    }
    beam(steeringWheel, brushed, [0, -.011, -.014], [0, -.137, -.011], .042, .031);
    rounded(steeringWheel, leather, 0, -.004, .023, .116, .086, .058, .021);
    const crest = part(steeringWheel, new T.CircleGeometry(.016, 20), brushed, 0, -.003, .053);
    crest.rotation.z = Math.PI / 5;
    rounded(steeringWheel, brushed, 0, -.085, .011, .032, .043, .013, .006);

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 160;
    const ctx = canvas.getContext('2d');
    const gaugeTexture = new T.CanvasTexture(canvas);
    gaugeTexture.colorSpace = T.SRGBColorSpace;
    const gauge = part(group, new T.PlaneGeometry(.438, .137), new T.MeshBasicMaterial({ map: gaugeTexture }), -.374, .919, -.472);
    gauge.rotation.x = -.065;
    const panelBackground = ctx.createLinearGradient(0, 0, 0, canvas.height);
    panelBackground.addColorStop(0, '#10202a');
    panelBackground.addColorStop(1, '#061017');
    const label = 'km/sa';
    let previousSpeed = -1;
    let wheelRotation = 0;

    function drawGauge(speed) {
      ctx.fillStyle = panelBackground;
      ctx.fillRect(0, 0, 512, 160);
      for (const [x, progress] of [[94, Math.min(1, speed / 170)], [418, .66]]) {
        ctx.beginPath();
        ctx.arc(x, 81, 46, .75 * Math.PI, 2.24 * Math.PI);
        ctx.lineWidth = 7;
        ctx.strokeStyle = '#33525c';
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, 81, 46, .75 * Math.PI, (.75 + 1.49 * progress) * Math.PI);
        ctx.strokeStyle = '#90c0cc';
        ctx.stroke();
        for (let tick = 0; tick <= 8; tick++) {
          const angle = (.75 + tick * 1.49 / 8) * Math.PI;
          ctx.beginPath();
          ctx.moveTo(x + 54 * Math.cos(angle), 81 + 54 * Math.sin(angle));
          ctx.lineTo(x + 58 * Math.cos(angle), 81 + 58 * Math.sin(angle));
          ctx.lineWidth = 1.35;
          ctx.strokeStyle = '#678590';
          ctx.stroke();
        }
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f2f7f4';
      ctx.font = '700 78px Arial';
      ctx.fillText(String(speed), 256, 101);
      ctx.fillStyle = '#9ec5cd';
      ctx.font = '700 22px Arial';
      ctx.fillText(label, 256, 39);
      gaugeTexture.needsUpdate = true;
    }

    function update(speedKmh, steering = 0) {
      const speed = Math.max(0, Math.round(speedKmh || 0));
      if (speed !== previousSpeed) {
        drawGauge(speed);
        previousSpeed = speed;
      }
      wheelRotation = T.MathUtils.lerp(wheelRotation, -T.MathUtils.clamp(steering, -1, 1) * .63, .17);
      steeringWheel.rotation.z = wheelRotation;
    }

    update(0);
    return { group, eye, update, setPaint: color => paint.color.set(color) };
  }

  return { create };
})();

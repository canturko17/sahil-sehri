'use strict';

window.SehirBinalari = (() => {
  const apartments = [
    { brick: '#ac9d89', grout: '#8c8171', frame: '#d5c8b4', roof: 0x695849, rows: 5, low: 14, span: 11 },
    { brick: '#b79785', grout: '#8a7165', frame: '#d1c9ba', roof: 0x685451, rows: 4, low: 11, span: 8 },
    { brick: '#9ba8af', grout: '#78868c', frame: '#bec8ca', roof: 0x56636a, rows: 6, low: 21, span: 10 },
    { brick: '#c0b79f', grout: '#9a936d', frame: '#d5cdb7', roof: 0x63655a, rows: 4, low: 13, span: 9 },
  ];
  const houses = [
    { brick: '#b58d72', grout: '#806c60', frame: '#ead4b4', roof: 0x725247, rows: 2 },
    { brick: '#b3b5a5', grout: '#919c91', frame: '#dad7c8', roof: 0x545c61, rows: 2 },
    { brick: '#aa8b82', grout: '#8c6d66', frame: '#d5c7a9', roof: 0x524d49, rows: 2 },
  ];

  function facadeTexture(T, style, columns) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = style.brick;
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 8) {
      ctx.fillStyle = style.grout;
      ctx.globalAlpha = y % 24 ? .21 : .46;
      ctx.fillRect(0, y, 512, 1.15);
      for (let x = y % 16 ? 12 : 0; x < 512; x += 24) ctx.fillRect(x, y, 1, 8);
    }
    ctx.globalAlpha = 1;
    const rowHeight = 512 / style.rows;
    const columnWidth = 512 / columns;
    for (let row = 0; row < style.rows; row++) {
      const y = (row + .21) * rowHeight;
      const height = rowHeight * .55;
      for (let column = 0; column < columns; column++) {
        const x = (column + .20) * columnWidth;
        const width = columnWidth * .60;
        const shade = (row * 7 + column * 13 + style.rows) % 11;
        const glass = ctx.createLinearGradient(x, y, x + width, y + height);
        glass.addColorStop(0, shade === 1 ? '#c6b899' : '#95aebb');
        glass.addColorStop(.54, shade > 7 ? '#708792' : '#435867');
        glass.addColorStop(1, shade === 1 ? '#68634f' : '#273a43');
        ctx.fillStyle = style.grout;
        ctx.fillRect(x - 5, y - 5, width + 10, height + 11);
        ctx.fillStyle = style.frame;
        ctx.fillRect(x - 2, y - 2, width + 4, height + 5);
        ctx.fillStyle = glass;
        ctx.fillRect(x, y, width, height);
        ctx.fillStyle = shade % 4 ? '#d9e5e91a' : '#dfd6bc5c';
        ctx.fillRect(x + 1, y + 1, width * (shade % 4 ? .22 : .59), height - 2);
        ctx.fillStyle = style.frame;
        ctx.fillRect(x + width * .48, y, 2, height);
        ctx.fillRect(x, y + height * .68, width, 2);
        ctx.fillRect(x - 3, y + height + 2, width + 6, 4);
      }
    }
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 8;
    return map;
  }

  function grainTexture(T) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const grain = ctx.createImageData(128, 128);
    let seed = 829;
    for (let i = 0; i < grain.data.length; i += 4) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      const shade = 168 + (seed >>> 26);
      grain.data[i] = grain.data[i + 1] = grain.data[i + 2] = shade;
      grain.data[i + 3] = 255;
    }
    ctx.putImageData(grain, 0, 0);
    const texture = new T.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.anisotropy = 4;
    return texture;
  }

  function addGrain(material, texture, span, amount) {
    material.customProgramCacheKey = () => 'city-ground-' + span + '-' + amount;
    material.onBeforeCompile = shader => {
      shader.uniforms.cityGrain = { value: texture };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 cityPosition;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec4 cityPoint = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            cityPoint = instanceMatrix * cityPoint;
          #endif
          cityPosition = (modelMatrix * cityPoint).xz;`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 cityPosition;\nuniform sampler2D cityGrain;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          float grit = texture2D(cityGrain, cityPosition / ${span.toFixed(2)}).r - .78;
          float wear = sin(cityPosition.x * .83 + cos(cityPosition.y * .77)) + sin(cityPosition.y * .39);
          diffuseColor.rgb *= 1.0 + grit * ${amount.toFixed(2)} + wear * .026;`);
    };
  }

  function create(T, scene, reserved = () => false) {
    const surface = (color, properties = {}) => new T.MeshStandardMaterial({ color, roughness: .87, ...properties });
    const stone = surface(0xbdb6a6);
    const sidewalk = surface(0xafa99a);
    const asphalt = surface(0x363c41);
    const shoulder = surface(0x555b55);
    const stripe = surface(0xdbd3b4);
    const edgeStripe = surface(0xb6bab3);
    const window = surface(0x34515e, { roughness: .36, metalness: .18 });
    const railing = surface(0x626660, { roughness: .54 });
    const leaves = [0x586c46, 0x6c7c51, 0x4d6250].map(color => surface(color));
    const trunk = surface(0x615247);
    const ground = surface(0x6d7b5a);
    const grain = grainTexture(T);
    addGrain(asphalt, grain, 3.6, .57);
    addGrain(sidewalk, grain, 2.3, .29);
    addGrain(ground, grain, 4.4, .56);

    const palettes = [...apartments, ...houses].map(style => ({
      ...style,
      wall: surface(0xffffff, { map: facadeTexture(T, style, style.rows > 2 ? 8 : 4) }),
      roof: surface(style.roof),
      trim: surface(style.frame),
    }));
    const apartmentPalettes = palettes.slice(0, apartments.length);
    const housePalettes = palettes.slice(apartments.length);
    const box = new T.BoxGeometry(1, 1, 1);
    const pole = new T.CylinderGeometry(.36, .53, 1, 8);
    const foliage = new T.IcosahedronGeometry(.58, 2);
    const roofProfile = new T.Shape();
    roofProfile.moveTo(-.5, 0);
    roofProfile.lineTo(.5, 0);
    roofProfile.lineTo(0, 1);
    roofProfile.closePath();
    const gable = new T.ExtrudeGeometry(roofProfile, { depth: 1, bevelEnabled: false }).translate(0, 0, -.5);
    const shadeCanvas = document.createElement('canvas');
    shadeCanvas.width = shadeCanvas.height = 64;
    const shadeContext = shadeCanvas.getContext('2d');
    const gradient = shadeContext.createRadialGradient(32, 32, 6, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(30,34,29,.51)');
    gradient.addColorStop(1, 'rgba(30,34,29,0)');
    shadeContext.fillStyle = gradient;
    shadeContext.fillRect(0, 0, 64, 64);
    const shadow = new T.MeshBasicMaterial({ map: new T.CanvasTexture(shadeCanvas), transparent: true, depthWrite: false });
    const shadowPlane = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const batches = new Map();
    const transform = new T.Object3D();
    function piece(material, x, y, z, width, height, depth, geometry = box) {
      if (!batches.has(material)) batches.set(material, new Map());
      const byGeometry = batches.get(material);
      if (!byGeometry.has(geometry)) byGeometry.set(geometry, []);
      transform.position.set(x, y, z);
      transform.scale.set(width, height, depth);
      transform.updateMatrix();
      byGeometry.get(geometry).push(transform.matrix.clone());
    }

    function tree(x, z, size, variation) {
      piece(shadow, x + .4, .032, z + 1, 6.4 * size, 1, 5.4 * size, shadowPlane);
      piece(trunk, x, 1.83 * size, z, .66 * size, 3.66 * size, .66 * size, pole);
      const color = leaves[variation % leaves.length];
      piece(color, x, 4.3 * size, z, 4.42 * size, 5.45 * size, 4.03 * size, foliage);
      piece(color, x - 1.2 * size, 3.82 * size, z + .47, 2.92 * size, 2.96 * size, 2.76 * size, foliage);
      piece(color, x + 1.4 * size, 3.97 * size, z - .42, 3.24 * size, 3.31 * size, 3.04 * size, foliage);
    }

    piece(ground, -490, -.2, 0, 1800, .2, 2500);
    for (let road = -400; road <= 400; road += 80) {
      piece(sidewalk, road, -.082, 0, 23.6, .14, 828);
      piece(sidewalk, 0, -.08, road, 823, .14, 23.6);
      piece(asphalt, road, -.04, 0, 20, .1, 820);
      piece(asphalt, 0, -.037, road, 817, .1, 20);
      for (let between = -360; between < 400; between += 80) {
        for (const edge of [-10.88, 10.88]) {
          piece(sidewalk, road + edge, -.037, between, 1.7, .14, 56);
          piece(sidewalk, between, -.036, road + edge, 56, .14, 1.7);
        }
        for (const offset of [-9.18, 9.18]) {
          piece(edgeStripe, road + offset, .029, between, .087, .012, 53.5);
          piece(edgeStripe, between, .029, road + offset, 53.5, .012, .087);
        }
      }
      for (let along = -385; along < 400; along += 8) {
        if (Math.abs(Math.round(along / 80) * 80 - along) < 12) continue;
        piece(stripe, road, .027, along, .16, .012, 3.3);
        piece(stripe, along, .028, road, 3.3, .012, .16);
      }
    }

    const bounds = [];
    function house(x, z, width, depth, height, style) {
      piece(sidewalk, x, -.055, z + 1.5, width + 4.5, .15, depth + 8);
      piece(style.wall, x, height / 2, z, width, height, depth);
      piece(style.trim, x, .22, z, width + .12, .44, depth + .12);
      piece(style.roof, x, height, z, width + 1.05, 2.2, depth + 1.12, gable);
      piece(style.roof, x + width * .27, height + 1.06, z - 2.9, 1.02, 2.35, .86);
      piece(style.trim, x, 1.16, z + depth / 2 + .025, 1.8, 2.33, .16);
      piece(window, x, 1.02, z + depth / 2 + .132, 1.22, 2.04, .09);
      piece(stone, x, .21, z + depth / 2 + .44, 2.92, .42, 1.25);
      piece(style.trim, x, 2.52, z + depth / 2 + .43, 3.01, .18, 1.08);
      bounds.push({ x, z, halfWidth: width / 2 + .56, halfDepth: depth / 2 + .61, height: height + 2.24 });
    }

    function apartment(x, z, style, variation) {
      const width = 37 + variation % 8;
      const depth = 31 + (variation % 11);
      const height = style.low + (variation % style.span);
      const halfWidth = width / 2;
      const halfDepth = depth / 2;
      piece(sidewalk, x, -.058, z, width + 7, .16, depth + 9);
      piece(shoulder, x, .025, z + halfDepth + 4.46, width + 7, .022, .15);
      piece(style.wall, x, height / 2, z, width, height, depth);
      piece(style.trim, x, .4, z, width + .22, .8, depth + .22);
      piece(style.roof, x, height + .22, z, width + .46, .44, depth + .46);
      piece(stone, x + width * .16, height + .61, z - 5, width * .35, 1.05, depth * .28);
      piece(style.roof, x + width * .16, height + 1.17, z - 5, width * .36, .28, depth * .29);
      for (let floor = 1; floor < style.rows; floor++) {
        const y = floor * height / style.rows;
        const bayWidth = width * .32;
        for (const side of [-1, 1]) {
          const bayX = x + side * width * .24;
          piece(style.trim, bayX, y, z + halfDepth + .45, bayWidth, .19, .9);
          piece(railing, bayX, y + .43, z + halfDepth + .83, bayWidth, .65, .065);
          piece(style.trim, x + side * (halfWidth + .37), y, z - depth * .14, .75, .19, depth * .48);
          piece(railing, x + side * (halfWidth + .73), y + .43, z - depth * .14, .068, .65, depth * .48);
        }
      }
      piece(style.trim, x, 1.24, z + halfDepth + .033, 2.85, 2.48, .18);
      piece(window, x, 1.18, z + halfDepth + .131, 2.48, 2.29, .053);
      piece(style.trim, x, 1.19, z + halfDepth + .169, .085, 2.29, .058);
      piece(style.roof, x, 2.68, z + halfDepth + .62, 6.9, .23, 1.8);
      bounds.push({ x, z, halfWidth: halfWidth + .76, halfDepth: halfDepth + .83, height: height + 1.34 });
    }

    for (let x = -360; x <= 360; x += 80) {
      for (let z = -360; z <= 360; z += 80) {
        if (reserved(x, z)) continue;
        const ix = (x + 360) / 80;
        const iz = (z + 360) / 80;
        const variation = (ix * 73 + iz * 51 + ix * iz * 17) % 143;
        const lowRise = (ix < 4 || ix > 6) && variation % 5 < 3;
        if (lowRise) {
          for (const side of [-1, 1]) {
            const index = (variation + side + 1) % housePalettes.length;
            house(x + side * 12.4, z - side * 2.6, 15 + variation % 4, 17 + (variation + side) % 5, 6 + variation % 3, housePalettes[index]);
          }
        } else {
          apartment(x, z, apartmentPalettes[variation % apartmentPalettes.length], variation);
        }
        for (const side of [-1, 1]) {
          tree(x + side * 25.2, z + 24.5, .84 + ((variation + side + 6) % 7) * .086, variation + side + 1);
        }
      }
    }

    for (const [material, byGeometry] of batches) {
      for (const [geometry, matrices] of byGeometry) {
        const batch = new T.InstancedMesh(geometry, material, matrices.length);
        matrices.forEach((matrix, index) => batch.setMatrixAt(index, matrix));
        batch.computeBoundingSphere();
        scene.add(batch);
      }
    }
    return bounds;
  }

  return { create };
})();

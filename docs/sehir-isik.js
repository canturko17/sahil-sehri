'use strict';

window.SehirIsik = (() => {
  function reflect(T, renderer, scene) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const horizon = ctx.createLinearGradient(0, 0, 0, canvas.height);
    horizon.addColorStop(0, '#335678');
    horizon.addColorStop(.29, '#739db7');
    horizon.addColorStop(.48, '#d2dde0');
    horizon.addColorStop(.53, '#adb2a4');
    horizon.addColorStop(.7, '#777671');
    horizon.addColorStop(1, '#45484b');
    ctx.fillStyle = horizon;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const sun = ctx.createRadialGradient(164, 39, 2, 164, 39, 32);
    sun.addColorStop(0, 'rgba(255,246,219,1)');
    sun.addColorStop(.23, 'rgba(255,239,208,.66)');
    sun.addColorStop(1, 'rgba(255,231,186,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    const generator = new T.PMREMGenerator(renderer);
    const environment = generator.fromEquirectangular(texture);
    texture.dispose();
    generator.dispose();
    scene.environment = environment.texture;
  }

  return { reflect };
})();

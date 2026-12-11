'use strict';

window.SehirSerbestGorevler = (() => {
  const currency = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 });
  const routes = [
    {
      title: 'Mahalle kuryesi',
      description: 'Liman Market’ten paketi alıp mahalledeki teslimat noktalarına uğra. Yürüyebilir veya kara aracı kullanabilirsin.',
      startHint: 'Önce marketin önündeki halkadan paketi al.',
      seconds: 120,
      reward: 320,
      radius: 4.6,
      points: [
        { x: 40, z: -11, label: 'Liman Market · Paket al' },
        { x: 68, z: 11, label: 'Doğu kavşağı · Teslimat' },
        { x: 18, z: 11, label: 'Sahil meydanı · Teslimat' },
        { x: -40, z: 11, label: 'Çınar Evi · Son teslimat' },
      ],
    },
    {
      title: 'Şehir sürüşü',
      description: 'Araba veya motosikletle kavşaklardaki halkalardan sırayla geç. Son halkada yavaşla.',
      startHint: 'Bir kara aracıyla başlangıç halkasına gel.',
      seconds: 75,
      reward: 440,
      radius: 7.2,
      driving: true,
      points: [
        { x: 25, z: 4.5, label: 'Sahil caddesi · Başlangıç' },
        { x: 75, z: 4.5, label: 'Doğu kavşağı' },
        { x: 84.5, z: -75, label: 'Kuzey kavşağı' },
        { x: 4.5, z: -84.5, label: 'Batı kavşağı' },
        { x: -4.5, z: -18, label: 'Bitiş çizgisi · Yavaşla', maxSpeed: 3.3 },
      ],
    },
  ];

  function create(T, scene, { container, readState, onOpen, notify, award }) {
    const waypoint = new T.Group();
    const ringMaterial = new T.MeshBasicMaterial({ color: 0xffc367, transparent: true, opacity: .87, depthWrite: false });
    const ring = new T.Mesh(new T.RingGeometry(.82, 1, 40).rotateX(-Math.PI / 2), ringMaterial);
    const pointer = new T.Mesh(new T.ConeGeometry(.55, 1.35, 12), new T.MeshBasicMaterial({ color: 0xffdf8f }));
    pointer.rotation.z = Math.PI;
    waypoint.add(ring, pointer);
    waypoint.visible = false;
    scene.add(waypoint);

    const launch = document.createElement('button');
    launch.type = 'button';
    launch.className = 'city-jobs-launch';
    launch.textContent = 'Görevler';
    launch.setAttribute('aria-haspopup', 'dialog');
    launch.setAttribute('aria-controls', 'cityJobsMenu');
    container.classList.add('has-city-jobs');
    container.append(launch);

    const menu = document.createElement('dialog');
    menu.id = 'cityJobsMenu';
    menu.className = 'city-jobs-menu';
    menu.setAttribute('aria-labelledby', 'cityJobsHeading');
    menu.innerHTML = '<h2 id="cityJobsHeading">Şehir görevleri</h2>';
    for (const route of routes) {
      const card = document.createElement('article');
      const title = document.createElement('h3');
      title.textContent = route.title;
      const description = document.createElement('p');
      description.textContent = route.description;
      const details = document.createElement('small');
      details.textContent = `${route.seconds} sn · ${currency.format(route.reward)}`;
      const start = document.createElement('button');
      start.type = 'button';
      start.textContent = 'Başla';
      start.setAttribute('aria-label', `${route.title} görevine başla`);
      start.addEventListener('click', () => begin(route));
      card.append(title, description, details, start);
      menu.append(card);
    }
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'city-jobs-close';
    close.textContent = 'Kapat';
    close.autofocus = true;
    close.addEventListener('click', () => menu.close());
    menu.append(close);

    const panel = document.createElement('section');
    panel.className = 'city-job-status';
    panel.setAttribute('aria-label', 'Etkin şehir görevi');
    panel.hidden = true;
    panel.innerHTML = `
      <strong class="city-job-title"></strong>
      <p class="city-job-target" role="status"></p>
      <div class="city-job-distance"><span class="city-job-arrow" aria-hidden="true">↑</span> <span></span></div>
      <p class="city-job-timer"></p>
      <button type="button">Görevi bırak</button>`;
    document.body.append(menu, panel);
    const title = panel.querySelector('.city-job-title');
    const target = panel.querySelector('.city-job-target');
    const distanceLabel = panel.querySelector('.city-job-distance span:last-child');
    const arrow = panel.querySelector('.city-job-arrow');
    const timer = panel.querySelector('.city-job-timer');
    let active = null;
    let lastAngle = null;

    function write(element, text) {
      if (element.textContent !== text) element.textContent = text;
    }

    function cancel(message = 'Görev bırakıldı.') {
      if (!active) return;
      active = null;
      lastAngle = null;
      waypoint.visible = false;
      panel.hidden = true;
      launch.disabled = false;
      document.body.classList.remove('city-job-running');
      if (message) notify(message);
    }

    function begin(route) {
      const state = readState();
      if (state.inside || !state.onLand) {
        menu.close();
        notify('Şehir görevine karada ve dışarıda başlayabilirsin.');
        return;
      }
      menu.close();
      launch.blur();
      launch.disabled = true;
      panel.hidden = false;
      document.body.classList.add('city-job-running');
      active = { route, point: 0, seconds: route.seconds, phase: 0 };
      waypoint.visible = true;
      write(title, route.title);
      update(0, true);
    }

    function update(dt, playing) {
      if (!active) return;
      const state = readState();
      if (state.inside) {
        cancel('İçeri girdiğin için şehir görevi sona erdi.');
        return;
      }
      if (!playing || document.hidden) return;

      const { route } = active;
      let current = route.points[active.point];
      const dx = current.x - state.position.x;
      const dz = current.z - state.position.z;
      const distance = Math.hypot(dx, dz);
      const insideRing = distance <= route.radius && state.onLand && (!route.driving || state.driving);
      const mustSlow = insideRing && current.maxSpeed !== undefined && state.speed > current.maxSpeed;
      if (active.point > 0) {
        active.seconds -= Math.max(0, dt);
        if (active.seconds <= 0) {
          cancel('Süre doldu. Görevler menüsünden tekrar deneyebilirsin.');
          return;
        }
      }
      if (insideRing && !mustSlow) {
        active.point++;
        if (active.point === route.points.length) {
          cancel('');
          award(route.reward);
          notify(`Görev tamamlandı. ${currency.format(route.reward)} kazandın.`);
          return;
        }
        current = route.points[active.point];
      }

      active.phase += Math.max(0, dt);
      const radius = route.radius * .72;
      const pulse = Math.sin(active.phase * 4);
      ring.scale.setScalar(radius * (1 + pulse * .055));
      ringMaterial.opacity = .81 + pulse * .13;
      pointer.position.y = 2.6 + pulse * .27;
      waypoint.position.set(current.x, .13, current.z);

      const remainingX = current.x - state.position.x;
      const remainingZ = current.z - state.position.z;
      if (remainingX || remainingZ) {
        const angle = Math.round((state.heading - Math.atan2(-remainingX, -remainingZ)) * 180 / Math.PI);
        if (angle !== lastAngle) {
          arrow.style.transform = `rotate(${angle}deg)`;
          lastAngle = angle;
        }
      }
      write(target, current.label);
      write(distanceLabel, `${Math.round(Math.hypot(remainingX, remainingZ))} m`);
      write(timer, active.point === 0 ? route.startHint : mustSlow
        ? `${Math.ceil(active.seconds)} sn · 12 km/sa altına in` : `${Math.ceil(active.seconds)} sn · ${active.point}/${route.points.length - 1} durak`);
    }

    launch.addEventListener('click', () => {
      onOpen();
      menu.showModal();
    });
    panel.querySelector('button').addEventListener('click', () => {
      cancel();
      launch.focus({ preventScroll: true });
    });
    return { update, isOpen: () => menu.open };
  }

  return { create };
})();

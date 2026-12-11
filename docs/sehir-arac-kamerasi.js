'use strict';

window.SehirAracKamerasi = (() => {
  function create(T, scene) {
    const up = new T.Vector3(0, 1, 0);
    const focus = new T.Vector3();
    let cockpit;
    let vehicle = null;
    let priorVisibility;
    let azimuth = 0;
    let pitch = .13;

    function activate(next) {
      if (vehicle === next) return;
      if (vehicle) vehicle.visible = priorVisibility;
      vehicle = next;
      azimuth = 0;
      pitch = .13;
      if (vehicle) {
        if (!cockpit) {
          cockpit = window.SehirKokpit.create(T);
          scene.add(cockpit.group);
        }
        if (vehicle.userData.paintColor != null) cockpit.setPaint(vehicle.userData.paintColor);
        priorVisibility = vehicle.visible;
        vehicle.visible = false;
      }
      if (cockpit) cockpit.group.visible = Boolean(vehicle);
    }

    function aim(dx, dy) {
      azimuth = T.MathUtils.clamp(azimuth - dx * .0035, -1.08, 1.08);
      pitch = T.MathUtils.clamp(pitch + dy * .0035, -.25, .46);
    }

    function fieldOfView(aspect) {
      return T.MathUtils.lerp(94, 64, Math.min(aspect / 1.45, 1));
    }

    function update(camera, speedKmh, steering) {
      const height = vehicle.userData.metrics?.roof ?? 1.4;
      const lift = T.MathUtils.clamp((height - 1.4) * .55, 0, .24);
      cockpit.group.quaternion.copy(vehicle.quaternion);
      cockpit.group.position.copy(vehicle.position);
      cockpit.group.position.y += lift;
      cockpit.eye.getWorldPosition(camera.position);
      focus.set(0, -Math.sin(pitch), -Math.cos(pitch))
        .applyAxisAngle(up, vehicle.rotation.y + azimuth)
        .add(camera.position);
      camera.lookAt(focus);
      cockpit.update(speedKmh, steering);
    }

    return { activate, aim, fieldOfView, update, isActive: () => Boolean(vehicle) };
  }

  return { create };
})();

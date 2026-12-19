import * as THREE from 'three';
import { ROOM_D, ROOM_H, ROOM_W, RoomBounds, WORLD_SCALE as S } from '../types';

export class SurfaceAlignedCamera {
  private smoothedSurfaceUp = new THREE.Vector3(0, 1, 0);
  private smoothedForward = new THREE.Vector3(0, 0, 1);
  private orbitYaw = 0;
  private orbitPitch = 0.22;
  private isSwiping = false;
  private isPointerLocked = false;
  private recenterTimer = 0;
  private lastTargetPos = new THREE.Vector3();
  private currentFollowDist = 2.45;

  private sensitivity = 1.0;
  private invertY = false;
  private autoFollow = true;
  private comfortMode = true;
  private shakeTime = 0;
  private menuOrbitMode = true;
  private menuOrbitAngle = 0.45;
  private menuSnapPending = true;
  private snapToFollowPending = false;

  private shakeTimer = 0;
  private shakeIntensity = 0;
  private readonly defaultFov = 62;
  private readonly raycaster = new THREE.Raycaster();
  private readonly sphereRadius = 0.24;

  private obstacles: THREE.Object3D[];
  private bounds: RoomBounds = {
    halfW: ROOM_W * 0.5 * S,
    halfD: ROOM_D * 0.5 * S,
    height: ROOM_H * S,
  };

  constructor(
    public readonly camera: THREE.PerspectiveCamera,
    obstacles: THREE.Object3D[]
  ) {
    this.obstacles = obstacles;
    this.camera.fov = this.defaultFov;
    this.camera.updateProjectionMatrix();
  }

  public configureLevel(obstacles: THREE.Object3D[], bounds?: RoomBounds): void {
    this.obstacles = obstacles;
    this.bounds = bounds ?? {
      halfW: ROOM_W * 0.5 * S,
      halfD: ROOM_D * 0.5 * S,
      height: ROOM_H * S,
    };
  }

  public reset(targetPos: THREE.Vector3): void {
    this.smoothedSurfaceUp.set(0, 1, 0);
    this.smoothedForward.set(0, 0, 1);
    this.orbitYaw = 0;
    this.orbitPitch = 0.22;
    this.isSwiping = false;
    this.recenterTimer = 0;
    this.lastTargetPos.copy(targetPos);
    this.currentFollowDist = 2.45;
    this.shakeTimer = 0;
  }

  public setPointerLocked(locked: boolean): void {
    this.isPointerLocked = locked;
    if (locked) this.recenterTimer = 0;
  }

  public setSensitivity(value: number): void {
    this.sensitivity = Math.max(0.2, Math.min(2.5, value));
  }

  public setInvertY(invert: boolean): void {
    this.invertY = invert;
  }

  public setAutoFollow(enabled: boolean): void {
    this.autoFollow = enabled;
  }

  public setComfortMode(enabled: boolean): void {
    this.comfortMode = enabled;
  }

  public setMenuOrbit(enabled: boolean): void {
    if (this.menuOrbitMode === enabled) return;
    this.menuOrbitMode = enabled;
    if (!enabled) {
      this.orbitYaw = 0;
      this.orbitPitch = 0.22;
      this.recenterTimer = 0;
      // Kamera menu sekarang shot lebar staged; pas misi mulai langsung
      // snap ke kamera gameplay biar nggak ada swoop melintasi ruangan
      // (bikin pusing, apalagi buat pemain Mode Nyaman).
      this.snapToFollowPending = true;
    }
  }

  public onSwipeStart(): void {
    this.isSwiping = true;
    this.recenterTimer = 0;
  }

  public addSwipeDelta(dx: number, dy: number, isInertia = false): void {
    if (!isInertia) {
      this.isSwiping = true;
      this.recenterTimer = 0;
    }
    const baseSens = this.isPointerLocked ? 0.0036 : 0.0065;
    const sens = baseSens * this.sensitivity * (this.comfortMode ? 0.75 : 1);
    const ySign = this.invertY ? -1 : 1;
    this.orbitYaw -= dx * sens;
    this.orbitPitch = THREE.MathUtils.clamp(
      this.orbitPitch + dy * sens * 0.85 * ySign,
      -0.42,
      1.15
    );
  }

  public onSwipeEnd(): void {
    this.isSwiping = false;
    this.recenterTimer = 0;
  }

  public triggerShake(intensity: number, duration: number): void {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  public getForward(out = new THREE.Vector3()): THREE.Vector3 {
    return this.camera.getWorldDirection(out);
  }

  public getUp(out = new THREE.Vector3()): THREE.Vector3 {
    return out.set(0, 1, 0).applyQuaternion(this.camera.quaternion).normalize();
  }

  public update(
    dt: number,
    targetPos: THREE.Vector3,
    targetQuat: THREE.Quaternion,
    surfaceNormal: THREE.Vector3,
    combatWideFov = false
  ): void {
    if (this.menuOrbitMode) {
      // Backdrop menu staged: shot lebar dari sisi depan ruangan ke dinding
      // belakang (counter/kulkas/poster di Bab 01, meja gaming/kasur di
      // Bab 02), bukan orbit dekat mengelilingi Koko di pojok spawn yang
      // isinya cuma dinding kosong. Panel menu menutup tengah layar, jadi
      // komposisinya memang diarahkan supaya furnitur rame jatuh di margin
      // kiri-kanan panel. Geraknya cuma sway lateral pelan (parallax halus),
      // nggak muter 360° yang kadang menghadap dinding polos.
      this.menuOrbitAngle += dt * 0.11;
      const sway = Math.sin(this.menuOrbitAngle);
      const m = this.bounds.halfW / 4; // 1 meter dalam unit game (halfW = 4m)
      const desired = new THREE.Vector3(
        (0.55 + sway * 0.35) * m,
        1.78 * m,
        -2.85 * m
      );
      const lookTarget = new THREE.Vector3(-0.25 * m, 1.02 * m, 2.9 * m);

      const pad = 0.25;
      desired.x = THREE.MathUtils.clamp(desired.x, -this.bounds.halfW + pad, this.bounds.halfW - pad);
      desired.z = THREE.MathUtils.clamp(desired.z, -this.bounds.halfD + pad, this.bounds.halfD - pad);
      desired.y = THREE.MathUtils.clamp(desired.y, 0.28, this.bounds.height - pad);

      // FOV sedikit lebih sempit dari gameplay (62) biar furnitur di margin
      // panel kelihatan lebih besar; dibalikin pas misi mulai.
      if (Math.abs(this.camera.fov - 52) > 0.05) {
        this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, 52, Math.min(1, dt * 4));
        this.camera.updateProjectionMatrix();
      }

      if (this.menuSnapPending) {
        this.camera.position.copy(desired);
        this.menuSnapPending = false;
      } else {
        this.camera.position.lerp(desired, Math.min(1, dt * 4));
      }
      this.camera.up.set(0, 1, 0);
      this.camera.lookAt(lookTarget);
      return;
    }

    const targetFov = combatWideFov && !this.comfortMode ? 72 : this.defaultFov;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, Math.min(1, dt * 4));
      this.camera.updateProjectionMatrix();
    }

    this.smoothedSurfaceUp
      .lerp(surfaceNormal, Math.min(1, dt / (this.comfortMode ? 0.65 : 0.32)))
      .normalize();

    const targetForward = new THREE.Vector3(0, 0, 1).applyQuaternion(targetQuat);
    let forwardOnPlane = targetForward.clone().projectOnPlane(this.smoothedSurfaceUp);
    if (forwardOnPlane.lengthSq() < 0.001) {
      forwardOnPlane.set(0, 0, 1);
    }
    forwardOnPlane.normalize();
    this.smoothedForward.lerp(forwardOnPlane, Math.min(1, dt / (this.comfortMode ? 0.55 : 0.3))).normalize();

    const moved = targetPos.distanceToSquared(this.lastTargetPos) > 0.0002;
    this.lastTargetPos.copy(targetPos);
    if (this.autoFollow && !this.isSwiping && !this.isPointerLocked && moved) {
      this.recenterTimer += dt;
      if (this.recenterTimer >= (this.comfortMode ? 1.6 : 0.85)) {
        const recenterRate = this.comfortMode ? 1.2 : 2.1;
        this.orbitYaw = THREE.MathUtils.lerp(this.orbitYaw, 0, Math.min(1, dt * recenterRate));
        this.orbitPitch = THREE.MathUtils.lerp(this.orbitPitch, 0.22, Math.min(1, dt * recenterRate));
      }
    } else if (!moved) {
      this.recenterTimer = 0;
    }

    const yawQ = new THREE.Quaternion().setFromAxisAngle(this.smoothedSurfaceUp, this.orbitYaw);
    const lookDir = this.smoothedForward.clone().applyQuaternion(yawQ).normalize();
    const camRight = new THREE.Vector3()
      .crossVectors(lookDir, this.smoothedSurfaceUp)
      .normalize();
    const pitchQ = new THREE.Quaternion().setFromAxisAngle(camRight, -this.orbitPitch);
    const backDir = lookDir.clone().negate().applyQuaternion(pitchQ).normalize();

    const maxFollowDist = this.comfortMode ? 3.0 : 2.45;
    const pivot = targetPos.clone().addScaledVector(this.smoothedSurfaceUp, 0.42);

    let safeDist = maxFollowDist;
    const probeOffsets = [
      new THREE.Vector3(0, 0, 0),
      camRight.clone().multiplyScalar(this.sphereRadius),
      camRight.clone().multiplyScalar(-this.sphereRadius),
      this.smoothedSurfaceUp.clone().multiplyScalar(this.sphereRadius),
      this.smoothedSurfaceUp.clone().multiplyScalar(-this.sphereRadius * 0.6),
    ];

    for (const off of probeOffsets) {
      const origin = pivot.clone().add(off);
      this.raycaster.set(origin, backDir);
      this.raycaster.near = 0;
      this.raycaster.far = maxFollowDist + 0.1;
      const hits = this.raycaster.intersectObjects(this.obstacles, false);
      if (hits.length > 0) {
        const candidate = Math.max(0.38, hits[0].distance - this.sphereRadius);
        if (candidate < safeDist) safeDist = candidate;
      }
    }

    const distRate = safeDist < this.currentFollowDist ? 24 : 8;
    this.currentFollowDist = THREE.MathUtils.lerp(
      this.currentFollowDist,
      safeDist,
      Math.min(1, dt * distRate)
    );

    const desiredPos = pivot.clone().addScaledVector(backDir, this.currentFollowDist);

    const pad = 0.2;
    desiredPos.x = THREE.MathUtils.clamp(desiredPos.x, -this.bounds.halfW + pad, this.bounds.halfW - pad);
    desiredPos.z = THREE.MathUtils.clamp(desiredPos.z, -this.bounds.halfD + pad, this.bounds.halfD - pad);
    desiredPos.y = THREE.MathUtils.clamp(desiredPos.y, 0.16, this.bounds.height - pad);

    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt;
      this.shakeTime += dt;
      const amp = this.shakeIntensity * (this.comfortMode ? 0.25 : 1);
      if (this.comfortMode) {
        // Smooth low-frequency sway instead of per-frame random jitter
        desiredPos.x += Math.sin(this.shakeTime * 31) * amp * 0.5;
        desiredPos.y += Math.sin(this.shakeTime * 27 + 1.3) * amp * 0.5;
        desiredPos.z += Math.cos(this.shakeTime * 29 + 0.7) * amp * 0.5;
      } else {
        desiredPos.x += (Math.random() - 0.5) * amp;
        desiredPos.y += (Math.random() - 0.5) * amp;
        desiredPos.z += (Math.random() - 0.5) * amp;
      }
      if (this.shakeTimer <= 0) this.shakeIntensity = 0;
    }

    if (this.snapToFollowPending) {
      this.camera.position.copy(desiredPos);
      this.currentFollowDist = safeDist;
      this.snapToFollowPending = false;
    } else {
      this.camera.position.lerp(desiredPos, Math.min(1, dt * (this.comfortMode ? 9 : 18)));
    }
    if (this.comfortMode) {
      // Partial horizon stabilization: roll only ~45% toward the surface
      // orientation so the world never fully tips over on walls/ceiling.
      const worldUp = new THREE.Vector3(0, 1, 0);
      const rollQ = new THREE.Quaternion().setFromUnitVectors(worldUp, this.smoothedSurfaceUp);
      const partialQ = new THREE.Quaternion().slerp(rollQ, 0.45);
      this.camera.up.copy(worldUp).applyQuaternion(partialQ).normalize();
    } else {
      this.camera.up.copy(this.smoothedSurfaceUp);
    }
    this.camera.lookAt(pivot.clone().addScaledVector(lookDir, 0.8));
  }
}

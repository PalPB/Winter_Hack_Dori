import * as THREE from 'three';
import type { BoxCollider, InputState, LadderCollider, PlayerState, RampCollider } from '../types';

const PLAYER_RADIUS = 0.36;
const PLAYER_HEIGHT = 1.65;
const STEP_UP_HEIGHT = 0.48;
const GRAVITY = -22.0;
const JUMP_SPEED = 8.4;
const WALK_SPEED = 5.2;
const RUN_SPEED = 8.4;

export class PhysicsWorld {
  public boxes: BoxCollider[] = [];
  public cameraBoxes: BoxCollider[] = [];
  public ramps: RampCollider[] = [];
  public ladders: LadderCollider[] = [];
  public minX = -32;
  public maxX = 32;
  public minZ = -32;
  public maxZ = 32;
  public groundY = 0;

  public clear(): void {
    this.boxes.length = 0;
    this.cameraBoxes.length = 0;
    this.ramps.length = 0;
    this.ladders.length = 0;
  }

  public addBox(
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    tag?: string,
  ): BoxCollider {
    const box: BoxCollider = {
      minX: cx - sx * 0.5,
      maxX: cx + sx * 0.5,
      minY: cy - sy * 0.5,
      maxY: cy + sy * 0.5,
      minZ: cz - sz * 0.5,
      maxZ: cz + sz * 0.5,
      tag,
    };
    this.boxes.push(box);
    return box;
  }

  public addCameraBox(
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    tag?: string,
  ): BoxCollider {
    const box: BoxCollider = {
      minX: cx - sx * 0.5,
      maxX: cx + sx * 0.5,
      minY: cy - sy * 0.5,
      maxY: cy + sy * 0.5,
      minZ: cz - sz * 0.5,
      maxZ: cz + sz * 0.5,
      tag,
    };
    this.cameraBoxes.push(box);
    return box;
  }

  public addRamp(ramp: RampCollider): void {
    this.ramps.push(ramp);
  }

  public addLadder(ladder: LadderCollider): void {
    this.ladders.push(ladder);
  }

  public getFloorHeightAt(x: number, z: number, currentY: number): number {
    let bestY = this.groundY;
    const footAllowance = currentY + STEP_UP_HEIGHT + 0.08;

    for (const b of this.boxes) {
      if (
        x + PLAYER_RADIUS * 0.72 > b.minX &&
        x - PLAYER_RADIUS * 0.72 < b.maxX &&
        z + PLAYER_RADIUS * 0.72 > b.minZ &&
        z - PLAYER_RADIUS * 0.72 < b.maxZ
      ) {
        if (b.maxY <= footAllowance && b.maxY > bestY) {
          bestY = b.maxY;
        }
      }
    }

    for (const r of this.ramps) {
      if (
        x + PLAYER_RADIUS * 0.5 >= r.minX &&
        x - PLAYER_RADIUS * 0.5 <= r.maxX &&
        z + PLAYER_RADIUS * 0.5 >= r.minZ &&
        z - PLAYER_RADIUS * 0.5 <= r.maxZ
      ) {
        let t = 0;
        if (r.axis === 'x') {
          t = (x - r.minX) / Math.max(0.001, r.maxX - r.minX);
        } else {
          t = (z - r.minZ) / Math.max(0.001, r.maxZ - r.minZ);
        }
        t = Math.max(0, Math.min(1, t));
        const ry = r.yStart + (r.yEnd - r.yStart) * t;
        if (ry <= footAllowance + 0.35 && ry > bestY) {
          bestY = ry;
        }
      }
    }

    return bestY;
  }

  private overlapsSolidHoriz(x: number, y: number, z: number, box: BoxCollider): boolean {
    if (x + PLAYER_RADIUS <= box.minX || x - PLAYER_RADIUS >= box.maxX) return false;
    if (z + PLAYER_RADIUS <= box.minZ || z - PLAYER_RADIUS >= box.maxZ) return false;
    // Allow stepping over low obstacles up to STEP_UP_HEIGHT
    if (box.maxY <= y + STEP_UP_HEIGHT) return false;
    if (box.minY >= y + PLAYER_HEIGHT - 0.05) return false;
    return true;
  }

  public stepPlayer(
    player: PlayerState,
    input: InputState,
    cameraYaw: number,
    dt: number,
    onFootstep?: () => void,
    onJump?: () => void,
  ): void {
    // Check ladder overlap
    let activeLadder: LadderCollider | null = null;
    for (const lad of this.ladders) {
      const dx = player.position.x - lad.x;
      const dz = player.position.z - lad.z;
      const distSq = dx * dx + dz * dz;
      if (
        distSq <= lad.radius * lad.radius &&
        player.position.y >= lad.minY - 0.25 &&
        player.position.y <= lad.maxY + 0.35
      ) {
        activeLadder = lad;
        break;
      }
    }

    // Compute desired horizontal move vector relative to cameraYaw
    const fwdX = -Math.sin(cameraYaw);
    const fwdZ = -Math.cos(cameraYaw);
    const rightX = Math.cos(cameraYaw);
    const rightZ = -Math.sin(cameraYaw);

    let moveX = fwdX * input.forward + rightX * input.right;
    let moveZ = fwdZ * input.forward + rightZ * input.right;
    const moveLen = Math.hypot(moveX, moveZ);
    if (moveLen > 0.001) {
      moveX /= moveLen;
      moveZ /= moveLen;
    }

    // Engage ladder if pressing forward or jump near ladder
    if (activeLadder && (input.forward > 0.25 || input.jumpHeld)) {
      player.onLadder = true;
    } else if (!activeLadder) {
      player.onLadder = false;
    }

    if (player.onLadder && activeLadder) {
      const climbInput = input.jumpHeld ? 1 : input.forward;
      player.velocity.set(0, climbInput * 3.8, 0);
      player.position.x = THREE.MathUtils.lerp(player.position.x, activeLadder.x, Math.min(1, dt * 10));
      player.position.z = THREE.MathUtils.lerp(player.position.z, activeLadder.z, Math.min(1, dt * 10));
      player.position.y += player.velocity.y * dt;
      player.grounded = true;

      if (player.position.y >= activeLadder.maxY) {
        // Step cleanly onto rooftop at top of ladder
        player.position.y = activeLadder.maxY + 0.04;
        player.position.x = activeLadder.exitX;
        player.position.z = activeLadder.exitZ;
        player.onLadder = false;
        player.velocity.y = 0;
      } else if (player.position.y <= activeLadder.minY && climbInput < -0.1) {
        player.position.y = activeLadder.minY;
        player.onLadder = false;
      }
      return;
    }

    // Normal third-person ground/air movement
    const speed = input.run ? RUN_SPEED : WALK_SPEED;
    player.running = input.run && moveLen > 0.1;

    const targetVx = moveX * speed;
    const targetVz = moveZ * speed;
    const accel = player.grounded ? 16.0 : 7.0;
    player.velocity.x = THREE.MathUtils.lerp(player.velocity.x, targetVx, Math.min(1, dt * accel));
    player.velocity.z = THREE.MathUtils.lerp(player.velocity.z, targetVz, Math.min(1, dt * accel));

    if (moveLen > 0.12) {
      const targetYaw = Math.atan2(-moveX, -moveZ);
      let diff = targetYaw - player.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      player.yaw += diff * Math.min(1, dt * 12);
    }

    // Coyote time & jump buffer
    if (player.grounded) {
      player.coyoteTimer = 0.12;
    } else {
      player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
    }
    if (input.jumpPressed) {
      player.jumpBuffer = 0.14;
    } else {
      player.jumpBuffer = Math.max(0, player.jumpBuffer - dt);
    }

    if (player.jumpBuffer > 0 && player.coyoteTimer > 0) {
      player.velocity.y = JUMP_SPEED;
      player.grounded = false;
      player.coyoteTimer = 0;
      player.jumpBuffer = 0;
      onJump?.();
    }

    // Move X with collision
    const nextX = THREE.MathUtils.clamp(player.position.x + player.velocity.x * dt, this.minX, this.maxX);
    let blockedX = false;
    for (const b of this.boxes) {
      if (this.overlapsSolidHoriz(nextX, player.position.y, player.position.z, b)) {
        blockedX = true;
        break;
      }
    }
    if (!blockedX) {
      player.position.x = nextX;
    } else {
      player.velocity.x = 0;
    }

    // Move Z with collision
    const nextZ = THREE.MathUtils.clamp(player.position.z + player.velocity.z * dt, this.minZ, this.maxZ);
    let blockedZ = false;
    for (const b of this.boxes) {
      if (this.overlapsSolidHoriz(player.position.x, player.position.y, nextZ, b)) {
        blockedZ = true;
        break;
      }
    }
    if (!blockedZ) {
      player.position.z = nextZ;
    } else {
      player.velocity.z = 0;
    }

    // Vertical gravity & floor resolution
    player.velocity.y += GRAVITY * dt;
    if (player.velocity.y < -24) player.velocity.y = -24;

    const prevY = player.position.y;
    const nextY = prevY + player.velocity.y * dt;
    const floorY = this.getFloorHeightAt(player.position.x, player.position.z, prevY);

    if (nextY <= floorY && player.velocity.y <= 0) {
      player.position.y = floorY;
      player.velocity.y = 0;
      player.grounded = true;
    } else if (player.grounded && floorY > prevY && floorY <= prevY + STEP_UP_HEIGHT + 0.08) {
      // Smooth step-up onto stairs/curb
      player.position.y = floorY;
      player.velocity.y = 0;
      player.grounded = true;
    } else {
      player.position.y = nextY;
      player.grounded = false;
    }

    // Absolute safety floor
    if (player.position.y < this.groundY) {
      player.position.y = this.groundY;
      player.velocity.y = 0;
      player.grounded = true;
    }

    // Footstep cadence
    const horizSpeed = Math.hypot(player.velocity.x, player.velocity.z);
    if (player.grounded && horizSpeed > 1.2) {
      player.stepTimer -= dt * (player.running ? 1.45 : 1.0);
      if (player.stepTimer <= 0) {
        player.stepTimer = 0.42;
        onFootstep?.();
      }
    } else {
      player.stepTimer = 0.1;
    }
  }

  private intersectRayBox(
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    b: BoxCollider,
    padXZ: number,
    padY: number,
  ): { enter: number; exit: number } | null {
    const minX = b.minX - padXZ;
    const maxX = b.maxX + padXZ;
    const minY = b.minY - padY;
    const maxY = b.maxY + padY;
    const minZ = b.minZ - padXZ;
    const maxZ = b.maxZ + padXZ;

    let tMin = -Infinity;
    let tMax = Infinity;

    if (Math.abs(dx) < 1e-6) {
      if (ox < minX || ox > maxX) return null;
    } else {
      const inv = 1 / dx;
      let t1 = (minX - ox) * inv;
      let t2 = (maxX - ox) * inv;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) return null;
    }

    if (Math.abs(dy) < 1e-6) {
      if (oy < minY || oy > maxY) return null;
    } else {
      const inv = 1 / dy;
      let t1 = (minY - oy) * inv;
      let t2 = (maxY - oy) * inv;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) return null;
    }

    if (Math.abs(dz) < 1e-6) {
      if (oz < minZ || oz > maxZ) return null;
    } else {
      const inv = 1 / dz;
      let t1 = (minZ - oz) * inv;
      let t2 = (maxZ - oz) * inv;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) return null;
    }

    if (tMax < 0 || tMin > 1) return null;
    return { enter: tMin, exit: tMax };
  }

  public resolveCameraPosition(target: THREE.Vector3, desired: THREE.Vector3): THREE.Vector3 {
    const ox = target.x;
    const oy = target.y;
    const oz = target.z;
    const dx = desired.x - ox;
    const dy = desired.y - oy;
    const dz = desired.z - oz;
    const segLen = Math.hypot(dx, dy, dz);

    let bestT = 1.0;
    const padXZ = 0.34;
    const padY = 0.28;
    const pullMargin = segLen > 0.001 ? Math.min(0.06, 0.14 / segLen) : 0;

    const testBox = (b: BoxCollider) => {
      if (b.tag === 'parapet' || b.tag === 'low') return;
      const hit = this.intersectRayBox(ox, oy, oz, dx, dy, dz, b, padXZ, padY);
      if (!hit) return;
      if (hit.enter > 0.01) {
        const safeT = Math.max(0.18, hit.enter - pullMargin);
        if (safeT < bestT) bestT = safeT;
      } else if (hit.exit > 0.01) {
        // Ray origin is inside the padded margin; check if unpadded box is actually ahead
        const strict = this.intersectRayBox(ox, oy, oz, dx, dy, dz, b, 0.02, 0.02);
        if (strict && strict.enter > 0.01) {
          const safeT = Math.max(0.18, strict.enter - pullMargin);
          if (safeT < bestT) bestT = safeT;
        }
      }
    };

    for (const b of this.boxes) testBox(b);
    for (const b of this.cameraBoxes) testBox(b);

    const out = new THREE.Vector3().lerpVectors(target, desired, bestT);
    const floorAtCam = this.getFloorHeightAt(out.x, out.z, target.y);
    const minSafeY = Math.max(this.groundY + 0.5, floorAtCam + 0.45);
    if (out.y < minSafeY) out.y = minSafeY;
    return out;
  }
}

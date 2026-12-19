import * as THREE from 'three';
import type { PlayerState } from '../types';
import { createContactShadow, type AssetBank } from './assets';

export class PlayerRig {
  public group = new THREE.Group();
  private model: THREE.Group;
  private armL: THREE.Object3D | null = null;
  private armR: THREE.Object3D | null = null;
  private legL: THREE.Object3D | null = null;
  private legR: THREE.Object3D | null = null;
  private head: THREE.Object3D | null = null;
  private animPhase = 0;

  constructor(assets: AssetBank) {
    this.model = assets.clonePlayer();
    this.group.add(this.model);

    const shadow = createContactShadow(0.48);
    this.group.add(shadow);

    this.armL = this.model.getObjectByName('ArmL') ?? null;
    this.armR = this.model.getObjectByName('ArmR') ?? null;
    this.legL = this.model.getObjectByName('LegL') ?? null;
    this.legR = this.model.getObjectByName('LegR') ?? null;
    this.head = this.model.getObjectByName('Head') ?? null;
  }

  public update(state: PlayerState, dt: number, elapsed: number): void {
    this.group.position.copy(state.position);
    this.model.rotation.y = state.yaw;

    const speed = Math.hypot(state.velocity.x, state.velocity.z);
    if (state.onLadder) {
      this.animPhase += dt * 7.5;
      const s = Math.sin(this.animPhase);
      if (this.armL) this.armL.rotation.x = -1.8 + s * 0.55;
      if (this.armR) this.armR.rotation.x = -1.8 - s * 0.55;
      if (this.legL) this.legL.rotation.x = s * 0.45;
      if (this.legR) this.legR.rotation.x = -s * 0.45;
      this.model.position.y = 0;
      return;
    }

    if (!state.grounded) {
      // Expressive jump pose
      if (this.armL) this.armL.rotation.x = -0.85;
      if (this.armR) this.armR.rotation.x = -0.65;
      if (this.legL) this.legL.rotation.x = 0.45;
      if (this.legR) this.legR.rotation.x = -0.35;
      return;
    }

    if (speed > 0.35) {
      const rate = state.running ? 11.5 : 8.2;
      const amp = state.running ? 0.72 : 0.48;
      this.animPhase += dt * rate;
      const s = Math.sin(this.animPhase);
      if (this.legL) this.legL.rotation.x = s * amp;
      if (this.legR) this.legR.rotation.x = -s * amp;
      if (this.armL) this.armL.rotation.x = -s * amp * 0.85;
      if (this.armR) this.armR.rotation.x = s * amp * 0.85;
      this.model.position.y = Math.abs(Math.cos(this.animPhase)) * 0.05;
    } else {
      // Gentle idle breathing
      const breath = Math.sin(elapsed * 2.2) * 0.04;
      if (this.legL) this.legL.rotation.x = THREE.MathUtils.lerp(this.legL.rotation.x, 0, dt * 10);
      if (this.legR) this.legR.rotation.x = THREE.MathUtils.lerp(this.legR.rotation.x, 0, dt * 10);
      if (this.armL) this.armL.rotation.x = THREE.MathUtils.lerp(this.armL.rotation.x, breath, dt * 8);
      if (this.armR) this.armR.rotation.x = THREE.MathUtils.lerp(this.armR.rotation.x, -breath, dt * 8);
      if (this.head) this.head.rotation.y = Math.sin(elapsed * 0.9) * 0.08;
      this.model.position.y = 0;
    }
  }
}

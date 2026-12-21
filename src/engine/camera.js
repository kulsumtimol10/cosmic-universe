// Double-precision floating-origin orbital camera & logarithmic cosmic scale zoom
import { SOL_ORIGIN, ALL_DESTINATIONS } from '../catalog/index.js';

const MIN_LOG_D = Math.log(1.2);
const MAX_LOG_D = Math.log(36000);

export function distToSlider(d) {
  return Math.round(Math.max(0, Math.min(1, (Math.log(Math.max(1.2, d)) - MIN_LOG_D) / (MAX_LOG_D - MIN_LOG_D))) * 1000);
}

export function sliderToDist(val) {
  return Math.exp(MIN_LOG_D + (val / 1000) * (MAX_LOG_D - MIN_LOG_D));
}

export function getScaleLabel(dist, targetId) {
  if (targetId === 'sgr-a' && dist < 240) return 'Event Horizon';
  if (dist < 22) return 'Planetary';
  if (dist < 240) return 'Solar System';
  if (dist < 1450) return 'Interstellar';
  if (dist < 6200) return 'Galactic';
  if (dist < 16000) return 'Local Group';
  return 'Cosmic Web';
}

export class CosmicCamera {
  constructor() {
    this.targetId = 'solar-system';
    this.yaw = 0.58;
    this.targetYaw = 0.58;
    this.pitch = 0.44;
    this.targetPitch = 0.44;
    this.dist = 162;
    this.targetDist = 162;
    this.focusPos = SOL_ORIGIN.slice();
    this.eyePos = [0, 0, 0];
    this.forward = [0, 0, -1];
    this.right = [1, 0, 0];
    this.up = [0, 1, 0];
  }

  computeOptimalYaw(dest, bodyPositions) {
    if (dest.defaultYaw != null) return dest.defaultYaw;
    if (dest.category === 'solar' && dest.id !== 'sun' && dest.id !== 'solar-system') {
      const pos = bodyPositions.get(dest.id);
      if (pos) {
        // ~77 deg off Sun-planet vector reveals sunlit hemisphere, sunset terminator & Earth night lights
        return Math.atan2(SOL_ORIGIN[0] - pos[0], SOL_ORIGIN[2] - pos[2]) + 1.35;
      }
    }
    return 0.62;
  }

  snapTo(id, bodyPositions) {
    const dest = ALL_DESTINATIONS.get(id);
    if (!dest) return;
    const pos = bodyPositions.get(id) || SOL_ORIGIN;
    this.targetId = id;
    this.focusPos = pos.slice();
    this.dist = this.targetDist = dest.defaultDist || 12;
    this.yaw = this.targetYaw = this.computeOptimalYaw(dest, bodyPositions);
    this.pitch = this.targetPitch = dest.defaultPitch != null ? dest.defaultPitch : 0.24;
  }

  warpTo(id, bodyPositions, customDist, customYaw, customPitch) {
    const dest = ALL_DESTINATIONS.get(id);
    if (!dest) return null;
    this.targetId = id;
    this.targetDist = customDist != null ? customDist : (dest.defaultDist || 12);
    this.targetYaw = customYaw != null ? customYaw : this.computeOptimalYaw(dest, bodyPositions);
    this.targetPitch = customPitch != null
      ? customPitch
      : (dest.defaultPitch != null ? dest.defaultPitch : 0.24);
    return dest;
  }

  update(dt, bodyPositions) {
    const goalPos = bodyPositions.get(this.targetId) || SOL_ORIGIN;
    const gap = Math.hypot(
      goalPos[0] - this.focusPos[0],
      goalPos[1] - this.focusPos[1],
      goalPos[2] - this.focusPos[2]
    );
    const followRate = gap < Math.max(2.0, this.dist * 0.25) ? 18.0 : 4.6;
    const lerpK = 1.0 - Math.exp(-dt * followRate);
    this.focusPos[0] += (goalPos[0] - this.focusPos[0]) * lerpK;
    this.focusPos[1] += (goalPos[1] - this.focusPos[1]) * lerpK;
    this.focusPos[2] += (goalPos[2] - this.focusPos[2]) * lerpK;

    const rotK = 1.0 - Math.exp(-dt * 7.5);
    this.yaw += (this.targetYaw - this.yaw) * rotK;
    this.pitch += (this.targetPitch - this.pitch) * rotK;
    this.dist = Math.exp(
      Math.log(this.dist) + (Math.log(this.targetDist) - Math.log(this.dist)) * (1.0 - Math.exp(-dt * 5.2))
    );

    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const offX = this.dist * cp * Math.sin(this.yaw);
    const offY = this.dist * sp;
    const offZ = this.dist * cp * Math.cos(this.yaw);
    this.eyePos[0] = this.focusPos[0] + offX;
    this.eyePos[1] = this.focusPos[1] + offY;
    this.eyePos[2] = this.focusPos[2] + offZ;

    const invD = 1.0 / (Math.hypot(offX, offY, offZ) || 1);
    this.forward[0] = -offX * invD;
    this.forward[1] = -offY * invD;
    this.forward[2] = -offZ * invD;

    const rx = -this.forward[2], rz = this.forward[0];
    const rLen = Math.hypot(rx, rz) || 1;
    this.right[0] = rx / rLen;
    this.right[1] = 0;
    this.right[2] = rz / rLen;

    this.up[0] = this.right[1] * this.forward[2] - this.right[2] * this.forward[1];
    this.up[1] = this.right[2] * this.forward[0] - this.right[0] * this.forward[2];
    this.up[2] = this.right[0] * this.forward[1] - this.right[1] * this.forward[0];
  }
}

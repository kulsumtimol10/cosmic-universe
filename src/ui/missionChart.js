/**
 * Renders an aerospace Heliocentric Velocity vs. Solar Escape Velocity telemetry graph
 * for multi-leg gravity-assist missions (illustrating the iconic Voyager 2 slingshot boosts!).
 */
export function drawVelocityProfileChart(canvas, mission, currentElapsedDays = null) {
  if (!canvas || !mission || !mission.profile?.length) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const pad = { top: 18, right: 10, bottom: 20, left: 32 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#070c17';
  ctx.fillRect(0, 0, w, h);

  const profile = mission.profile;
  const maxDay = Math.max(1, mission.totalTofDays);
  let maxV = 45;
  for (const pt of profile) {
    maxV = Math.max(maxV, pt.speedKmS * 1.08, pt.vEscKmS * 1.05);
  }
  maxV = Math.ceil(maxV / 10) * 10;

  const toX = (day) => pad.left + (day / maxDay) * plotW;
  const toY = (v) => pad.top + (1 - Math.min(1, v / maxV)) * plotH;

  // Subtle horizontal grid lines
  ctx.strokeStyle = 'rgba(148, 184, 255, 0.12)';
  ctx.lineWidth = 1;
  ctx.font = '9px Consolas, monospace';
  ctx.fillStyle = '#657999';
  for (let i = 0; i <= 3; i++) {
    const val = (maxV / 3) * i;
    const y = toY(val);
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(w - pad.right, y);
    ctx.stroke();
    ctx.fillText(`${Math.round(val)}`, 4, y + 3);
  }

  // Vertical flyby encounter markers
  for (const fb of mission.flybys) {
    const fx = toX(fb.missionDay);
    ctx.strokeStyle = 'rgba(255, 190, 92, 0.35)';
    ctx.setLineDash([2, 2]);
    ctx.beginPath();
    ctx.moveTo(fx, pad.top);
    ctx.lineTo(fx, h - pad.bottom);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffbe5c';
    ctx.fillText(fb.planetName.slice(0, 3).toUpperCase(), Math.max(pad.left, fx - 9), pad.top - 3);
  }

  // Solar Escape Velocity curve v_esc(r) (dashed amber)
  ctx.strokeStyle = 'rgba(255, 170, 76, 0.72)';
  ctx.lineWidth = 1.2;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  profile.forEach((pt, idx) => {
    const x = toX(pt.day);
    const y = toY(pt.vEscKmS);
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
  ctx.setLineDash([]);

  // Spacecraft Heliocentric Speed curve (electric cyan solid)
  ctx.strokeStyle = '#4de8ff';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  profile.forEach((pt, idx) => {
    const x = toX(pt.day);
    const y = toY(pt.speedKmS);
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  // Live cursor during active flight
  if (currentElapsedDays !== null && Number.isFinite(currentElapsedDays)) {
    const cx = toX(Math.max(0, Math.min(maxDay, currentElapsedDays)));
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx, pad.top);
    ctx.lineTo(cx, h - pad.bottom);
    ctx.stroke();
  }

  // Axis footer legend
  ctx.fillStyle = '#8fa4c6';
  ctx.fillText('km/s', 3, pad.top - 5);
  const years = (maxDay / 365.25).toFixed(1);
  ctx.fillText(`0 yr`, pad.left, h - 5);
  ctx.fillStyle = '#4de8ff';
  ctx.fillText('— Speed', pad.left + 44, h - 5);
  ctx.fillStyle = '#ffbe5c';
  ctx.fillText('-- V_esc', pad.left + 104, h - 5);
  ctx.fillStyle = '#8fa4c6';
  ctx.fillText(`${years} yr`, w - pad.right - 34, h - 5);
}

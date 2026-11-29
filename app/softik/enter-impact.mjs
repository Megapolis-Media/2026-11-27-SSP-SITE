export const ENTER_CONTACT = .84;
export const ENTER_EFFECT_SECONDS = .72;
export function enterImpact(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0 || seconds >= ENTER_EFFECT_SECONDS) return {depth:0,flash:0,ring:0,alpha:0};
  const t = seconds;
  const depth = t < .055 ? .22 * Math.sin(t / .055 * Math.PI / 2)
    : .22 * Math.exp(-9 * (t - .055)) * Math.cos(17 * (t - .055));
  return {depth, flash:Math.exp(-t * 7), ring:1 + t * 3.8, alpha:(1 - t / ENTER_EFFECT_SECONDS) ** 2};
}
export function crossesEnter(previous, next) {
  return Number.isFinite(previous) && previous < ENTER_CONTACT && next >= ENTER_CONTACT;
}

export const KINDS = { paid: 'De pago', founder: 'Fundador', tester: 'Tester', courtesy: 'Cortesía' };
export const SETTINGS = { founder: 40, grace: 7, readonly: 30, trialDays: 14, packSize: 25, packPrice: 199 };
const plan = (name, price, members, reception, ownExercises, annual = 10, perMember = 0) =>
  ({ name, price, members, reception, ownExercises, annual, perMember, benefits: [] });
// 0 en socios o recepción significa sin límite.
export const DEFAULT_PLANS = {
  trial: plan('Prueba', 0, 20, 6, true), flex: plan('Flexible', 149, 0, 2, false, 0, 10),
  basic: plan('Básico', 399, 50, 2, false), pro: plan('Pro', 899, 150, 6, true),
  elite: plan('Élite', 1699, 400, 15, true), chain: plan('Cadena', 0, 0, 0, true),
};
export const limit = (g, p, s) => (p.members ? p.members + (p.price ? g.packs * s.packSize : 0) : 0);
export function monthly(g, members, p, s) {
  if (g.kind === 'tester' || g.kind === 'courtesy') return 0;
  const base = (g.price ?? p.price + p.perMember * members) + (p.price && p.members ? g.packs * s.packPrice : 0);
  return Math.round(base * (g.kind === 'founder' ? 1 - s.founder / 100 : 1));
}
export function stateOf(until, s) {
  const late = Math.floor((Date.now() - new Date(until + 'T23:59:59')) / 864e5) + 1;
  return late <= 0 ? 'activa' : late <= s.grace ? 'en gracia' : late <= s.readonly ? 'solo lectura' : 'suspendida';
}

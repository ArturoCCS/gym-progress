// Confirmaciones con botones claros. ask() devuelve true o false.
let show = null;
export const setAskHandler = fn => { show = fn; };
export const ask = opts => new Promise(resolve => show({ ...opts, resolve }));

export const DAYS = [[1, 'L'], [2, 'M'], [3, 'X'], [4, 'J'], [5, 'V'], [6, 'S'], [0, 'D']];
export const INJURIES = [
  ['hombro', 'Hombro', /militar|banca|hombro|elevaci/i], ['espalda', 'Espalda baja', /remo|peso muerto|sentadilla/i],
  ['rodilla', 'Rodilla', /sentadilla|prensa|zancada|pierna/i], ['muneca', 'Muñeca', /banca|curl|press/i], ['codo', 'Codo', /curl|tr[ií]ceps|press/i],
];
export const injuryFor = (name, settings) => INJURIES.find(([id, , re]) => settings.injuries?.includes(id) && re.test(name))?.[1];

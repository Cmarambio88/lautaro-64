/* Arena para juzgar combate, fijación y cámara: tres enemigos, un muro, un árbol y un paso estrecho */
const ARENA = {
  name: 'ARENA', title: 'Arena de prueba', when: 'Tres soldados, un muro, un árbol y un paso', icon: 'spr:soldado', look: 'hero', weapon: 'lanza', horn: true, zone: 'battle',
  memo: 'Un lugar para probar el combate, la cámara y la fijación de objetivo.',
  scenes: [{
    ground: 'grass', start: [11, 12],
    map: mk(24, 16, 'TTA', [['#', 3, 6, 7, 1], ['T', 14, 9], ['P', 17, 3, 1, 6], ['P', 19, 3, 1, 6], ['d', 18, 2, 1, 8], ['d', 9, 11, 5, 2], ['b', 5, 11], ['o', 21, 11]])
  }],
  steps: [{
    type: 'waves', text: 'Vence a los tres soldados',
    intro: ['Shift o clic derecho fija un objetivo; otra vez pasa al siguiente. Z o clic izquierdo ataca.', 'Prueba el muro, el árbol y el paso estrecho del este.'],
    list: [0, 1, 2].map(() => [['soldado', 6, 3], ['soldado', 12, 4], ['arcabucero', 14, 2]])
  }],
  outro: ['La arena queda en silencio. Puedes volver cuando quieras.']
};

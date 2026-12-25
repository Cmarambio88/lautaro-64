/* ==================== Acciones de la fase 2: monta, maza, lazo, arco, dardo, puños, jefes y heridos ====================
   Igual que en 35_animacion.js, en los golpes cada clave dura 3 pasos y el arma ya está extendida en la clave 1, cuando empieza el daño */
const PIERNAS_FIRMES = { MUI: [-0.55, 0, 0.1], ROI: [0.65, 0, 0], PII: [-0.15, 0, 0], MUD: [0.4, 0, -0.1], ROD: [0.25, 0, 0] };
Object.assign(CLIPS, {
  /* Maza a dos manos: de arriba hacia abajo, con todo el cuerpo */
  mazazo: clip(6, false, (f, k) => { const q = [-0.1, 0.86, 1, 1, 0.8, 0.45][k]; return { ...PIERNAS_FIRMES, PEL: [0.06, -0.15 + 0.3 * q, 0], VIE: [0.12 * q, 0, 0], PEC: [-0.12 + 0.5 * q, -0.1 + 0.15 * q, 0], CAB: [-0.3 * q, 0, 0], EXT: [-0.2 * q, 0, 0], pos: [0, -0.05 - 0.07 * q, 0.1 * q], arma: [-0.1 + 0.05 * q, 1.32 - 0.56 * q, 0.02 + 0.42 * q, 2.1 - 2.2 * q, 0, 0], manos: 2 }; }),
  mazaAmago: clip(6, false, f => { const q = suave(f); return { ...flexion(0.7), PEL: [0.02, -0.2 * q, 0], VIE: [-0.1 * q, 0, 0], PEC: [-0.2 * q, -0.15 * q, 0], CAB: [0.12 * q, 0.3 * q, 0], pos: [0, -0.05 - 0.02 * q, -0.06 * q], arma: [-0.12, 0.92 + 0.42 * q, 0.2 - 0.18 * q, 1.0 + 1.2 * q, 0.1, 0], manos: 2 }; }),
  /* Lazo: la mano sale de encima de la cabeza y acompaña la cuerda hacia el blanco */
  lazada: clip(6, false, (f, k) => { const q = [0, 0.95, 1, 1, 0.7, 0.35][k]; return { ...PIERNAS_FIRMES, PEL: [0.04, -0.25 + 0.4 * q, 0], PEC: [-0.05 + 0.25 * q, -0.25 + 0.5 * q, 0], CAB: [-0.1 * q, 0.3 - 0.55 * q, 0], HOI: [-0.3, 0, 0.5], COI: [-0.8, 0, 0], pos: [0, -0.06, 0.09 * q], arma: [-0.22 + 0.12 * q, 1.42 - 0.38 * q, -0.05 + 0.5 * q, 0.3 - 0.42 * q, 0, 0], manos: 1 }; }),
  /* Puño directo: alterna guardia y brazo estirado */
  puno: clip(6, false, (f, k) => { const q = [-0.1, 1, 1, 0.95, 0.4, 0][k]; return { ...PIERNAS_FIRMES, PEL: [0.05, -0.15 + 0.35 * q, 0], PEC: [0.1 + 0.18 * q, -0.2 + 0.55 * q, 0], CAB: [-0.15 * q, 0.3 - 0.75 * q, 0], HOI: [-0.7, 0, 0.25], COI: [-1.9, 0, 0], HOD: [-0.5 - 1.05 * q, 0, -0.25 + 0.2 * q], COD: [-1.9 + 1.8 * q, 0, 0], pos: [0, -0.08, 0.16 * q] }; }),
  punoAmago: clip(6, false, f => { const q = suave(f); return { ...flexion(0.9), PEL: [0.05, -0.25 * q, 0], PEC: [0.1, -0.4 * q, 0], CAB: [-0.05, 0.55 * q, 0], HOI: [-0.9, 0, 0.2], COI: [-1.8, 0, 0], HOD: [-0.4 + 0.75 * q, 0, -0.35], COD: [-1.7 - 0.3 * q, 0, 0], pos: [0, -0.08, -0.05 * q] }; }),
  /* Arco: tensar y soltar. La mano derecha lleva la cuerda a la mejilla */
  tensa: clip(6, false, f => { const q = suave(f * 1.4); return { ...flexion(0.4), PEL: [0, -0.55, 0], PEC: [-0.04 * q, -0.35, 0], CAB: [0, 0.82, 0.05], pos: [0, -0.03, 0], arma: [-0.05 - 0.02 * q, 1.02 + 0.06 * q, 0.14 - 0.12 * q, 0, 0, 0], manos: 2 }; }),
  /* Dardo: la punta mira al blanco, el brazo va atrás y sale por encima del hombro */
  dardoAtras: clip(6, false, f => { const q = suave(f * 1.3); return { ...PIERNAS_FIRMES, PEL: [-0.03 * q, -0.35 * q, 0], PEC: [-0.18 * q, -0.4 * q, 0], CAB: [0.1 * q, 0.65 * q, 0], HOI: [-1.2 * q, 0, 0.25], COI: [-0.2, 0, 0], pos: [0, -0.04, -0.07 * q], arma: [-0.27, 0.95 + 0.28 * q, 0.08 - 0.26 * q, 0.15, 0, 0], manos: 1 }; }),
  dardoSale: clip(6, false, f => { const q = 1 - suave(f); return { ...PIERNAS_FIRMES, PEL: [0.1 * q, 0.3 * q, 0], VIE: [0.1 * q, 0, 0], PEC: [0.35 * q, 0.35 * q, 0], CAB: [-0.3 * q, -0.5 * q, 0], HOI: [0.4 * q, 0, 0.3], COI: [-0.5, 0, 0], HOD: [-1.35 * q - 0.1, 0.1, 0.12 * q - 0.1], COD: [-0.15, 0, 0], pos: [0, -0.06, 0.1 * q] }; }),
  /* Embestida de jefe: se encoge con el arma atrás y luego corre con ella por delante */
  embiste: clip(8, true, f => { const v = S2(f * 2) * 0.02; return { ...flexion(1.15), PEL: [0.12, 0.3, 0], PEC: [0.38 + v, -0.3, 0], CAB: [-0.42, 0.05, 0], HOI: [-0.7, 0, 0.35], COI: [-1.2, 0, 0], EXT: [0.12 + v * 3, 0, 0], pos: [0, -0.13 + v * 0.4, -0.08], arma: [-0.27, 0.78, -0.08 + v, 0.18, 0.1, 0], manos: 1 }; }),
  /* Presentación: levanta el arma y la baja al frente */
  desafio: clip(28, false, f => { const q = suave(f * 3.2) * suave((1 - f) * 3.2), e = suave((f - 0.62) * 4); return { PEL: [0, 0.12 * q, 0], PEC: [-0.2 * q + 0.1 * e, 0.1 * q, 0], CAB: [-0.12 * q, -0.1 * q, 0], HOI: [-0.15, 0, 0.3 + 0.35 * q], COI: [-0.75 - 0.3 * q, 0, 0], HOD: [-2.6 * q - 0.1, 0, -0.35], COD: [-0.4, 0, 0], MUI: [-0.12, 0.12, 0.1], MUD: [0.12, -0.12, -0.1], ROI: [0.1, 0, 0], ROD: [0.08, 0, 0], EXT: [0.12 * q, 0, 0], pos: [0, -0.012, 0], arma: [-0.27 + 0.06 * e, 0.8 + 0.62 * q, 0.12 + 0.12 * e, 0.4 + 1.05 * q, 0.1 * e, 0], manos: 1 }; }),
  /* Malherido: encorvado, con la mano en el costado */
  herido: clip(32, true, f => ({ ...flexion(0.55), PEL: [0.05, 0.1, 0.04], VIE: [0.12, 0, 0], PEC: [0.3 + S2(f) * 0.05, 0, 0.06], CAB: [0.1 - S2(f) * 0.03, 0.05, 0.06], HOI: [-0.15, 0, 0.32], COI: [-1.75, 0, -0.75], HOD: [0.12 + S2(f) * 0.03, 0, -0.1], COD: [-0.3, 0, 0], pos: [0, -0.06 + S2(f) * 0.008, 0] })),
  /* Mano abierta hacia el animal, para calmarlo */
  caricia: clip(12, false, f => { const q = Math.sin(Math.min(1, f * 1.15) * Math.PI); return { PEL: [0.04 * q, 0, 0], PEC: [0.16 * q, 0.2 * q, 0], CAB: [-0.05 * q, -0.12 * q, 0.06 * q], HOI: [0.02, 0, 0.14], COI: [-0.25, 0, 0], HOD: [-1.45 * q, 0.1, -0.05], COD: [-0.25 - 0.25 * S2(f * 2) * q, 0, 0], MUI: [-0.22 * q, 0, 0.06], ROI: [0.25 * q, 0, 0], MUD: [0.12 * q, 0, -0.06], ROD: [0.1, 0, 0], pos: [0, -0.015 * q, 0.04 * q] }; }),
  /* Tronco sobre los hombros: brazos arriba y rodillas que ceden en cada paso */
  tronco: clip(24, true, f => { const b = Math.abs(S2(f)); return { ...flexion(0.35 + 0.35 * b), VIE: [0.05, 0, 0], PEC: [0.12 + 0.05 * b, 0, 0.05 * S2(f)], CAB: [0.12, 0, -0.04 * S2(f)], HOI: [-0.35, 0, 2.2], COI: [-0.2, 0, 1.0], HOD: [-0.35, 0, -2.2], COD: [-0.2, 0, -1.0], pos: [0, -0.02 - 0.045 * b, 0] }; }),
  /* Al hombro: carga leña caminando */
  carga: clip(2, true, () => ({ PEC: [0.26, 0, 0], CAB: [-0.16, 0, 0], HOI: [-0.5, 0, 1.1], COI: [-2.0, 0, 0], HOD: [-0.5, 0, -1.1], COD: [-2.0, 0, 0] }))
});
Object.assign(PORTE, {
  maza: { quieto: [-0.24, 0.9, 0.17, 2.15, 0.12, 0, 1], corre: [-0.24, 0.92, 0.16, 2.0, 0.12, 0, 1], guardia: [-0.14, 0.88, 0.22, 1.05, 0.15, 0, 2] },
  lanzaJ: { quieto: [-0.3, 0.92, 0.18, 1.4, 0, 0, 1], corre: [-0.3, 0.92, 0.18, 1.2, 0, 0, 1], guardia: [-0.27, 0.9, 0.1, -0.2, 0.04, 0, 1] },
  arco: { quieto: [-0.27, 0.66, 0.09, -0.35, 0.05, 0, 1], corre: [-0.26, 0.72, 0.12, 0.1, 0.1, 0, 1], guardia: [-0.2, 0.86, 0.26, 0.05, 0.35, 0, 1] },
  dardo: { quieto: [-0.25, 0.78, 0.1, 1.45, 0, 0, 1], corre: [-0.24, 0.74, 0.1, 0.25, 0.05, 0, 1], guardia: [-0.26, 1.02, 0.08, 0.2, 0.05, 0, 1] },
  lazo: { quieto: [-0.25, 0.68, 0.08, 0, 0.2, 0, 1], corre: [-0.25, 0.76, 0.12, 0, 0.2, 0, 1], guardia: [-0.16, 1.44, 0.02, 0, 0, 0, 1] },
  baston: { quieto: [-0.26, 0.74, 0.2, 1.52, 0, 0, 1], corre: [-0.26, 0.76, 0.2, 1.35, 0, 0, 1], guardia: [-0.26, 0.76, 0.2, 1.5, 0, 0, 1] }
});
Object.assign(SEGUNDA, { maza: 0.17, arcoTenso: 0.48, arcoSuelto: 0.48 });
/* Qué lleva en la mano quien no pelea, según su aspecto */
const LLEVA = { soldado: 'espada', capitan: 'espada', pedro: 'espada', orompello: 'espada', valdivia: 'espada', villagra: 'espada', arcabucero: 'arcabuz', nancu: 'arco', leucoton: 'dardo', guerrero: 'lanza', chillican: 'lanza', cayumanque: 'lanza', millaray: 'lanza', tucapel: 'maza', caupolican: 'maza', colocolo: 'baston', puchecalco: 'baston' };
/* Caballo de cada jinete: pelaje y apero */
const CABALLO_DE = { hero: 'caballo:overo:pelero', paje: 'caballo:cafe:silla', soldado: 'caballo:cafe:silla', capitan: 'caballo:negro:silla', valdivia: 'caballo:overo:gala', villagra: 'caballo:negro:gala', pedro: 'caballo:cafe:gala', tucapel: 'caballo:negro:pelero' };
const caballoDe = look => CABALLO_DE[look] || 'caballo:cafe:pelero';

/* Piernas a horcajadas y cuerpo que acompaña el paso del animal. Conserva brazos, cabeza y arma */
function sentar(p, vel, fase) {
  const bote = vel > 4.6 ? 0.035 : vel > 2.2 ? 0.045 : vel > 0.25 ? 0.012 : 0, inclina = vel > 4.6 ? 0.34 : vel > 2.2 ? 0.12 : 0.02, y = p[B.PEL * 3 + 1];
  p.set([0, y * 0.3, 0], B.PEL * 3); p.set([-0.95, 0.35, 0.42], B.MUI * 3); p.set([1.15 + inclina * 0.4, 0, 0], B.ROI * 3); p.set([-0.25, 0, 0], B.PII * 3); p.set([-0.95, -0.35, -0.42], B.MUD * 3); p.set([1.15 + inclina * 0.4, 0, 0], B.ROD * 3); p.set([-0.25, 0, 0], B.PID * 3);
  const o = S2(fase * (vel > 2.2 && vel <= 4.6 ? 2 : 1)); p[B.VIE * 3] = inclina * 0.4 + o * bote; p[B.PEC * 3] += inclina * 0.6 - o * bote; p[B.CAB * 3] -= inclina * 0.7; p[B.EXT * 3] -= inclina * 1.2; p[54] = 0; p[55] = o * bote * 0.7; p[56] = inclina * 0.12;
}
/* Gira de la cintura hacia arriba, con el arma incluida */
function torcer(p, t) {
  if (Math.abs(t) < 0.02) return; p[B.VIE * 3 + 1] += t * 0.4; p[B.PEC * 3 + 1] += t * 0.45; p[B.CAB * 3 + 1] += t * 0.15; const s = Math.sin(t), c = Math.cos(t), x = p[57], z = p[59]; p[57] = c * x + s * z; p[59] = -s * x + c * z; p[61] += t;
}
/* Matriz de un punto del modelo pegado a un hueso ya calculado */
const enHueso = (sal, h, local) => new Float32Array(por(sal.subarray(h * 12, h * 12 + 12), local));

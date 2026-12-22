import { gundamDefinition } from './gundam';
import { domDefinition } from './dom';
import { gmDefinition } from './gm';
import { nuGundamDefinition } from './nu-gundam';
import { ZETA_DEFINITION } from './zeta';
import { charZakuDefinition, zakuDefinition } from './zaku';
import type { MechaDefinition } from './types';

export { createGundamRig, gundamDefinition } from './gundam';
export { createDomRig, domDefinition } from './dom';
export { createGmRig, gmDefinition } from './gm';
export { createNuGundamRig, nuGundamDefinition } from './nu-gundam';
export { createZetaRig, ZETA_DEFINITION } from './zeta';
export { createZakuRig, zakuDefinition, charZakuDefinition } from './zaku';
export type { MechaDefinition, MechaPose, MechaRig, WeaponSlot } from './types';

export const MECHA_DEFINITIONS: Record<string, MechaDefinition> = {
  gundam: gundamDefinition,
  gm: gmDefinition,
  dom: domDefinition,
  zaku: zakuDefinition,
  'char-zaku': charZakuDefinition,
  'nu-gundam': nuGundamDefinition,
  zeta: ZETA_DEFINITION,
};
export const mechaDefinitions = MECHA_DEFINITIONS;

export function getMechaDefinition(id: string): MechaDefinition {
  const definition = MECHA_DEFINITIONS[id];
  if (!definition) throw new Error(`Unknown mecha: ${id}`);
  return definition;
}

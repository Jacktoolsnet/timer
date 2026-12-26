import type {Direction} from '../src/lib/robby-engine.ts';

/** Real walking/pushing inputs that reproduce the photographed level-51 jam.
 * Nothing is injected into the snapshot. Dots let gravity/transport settle. */
export function robby51JamInputs(sealSideEntrance=true):(Direction|undefined)[]{
 const resident='RRDRDRLDDDUUUURRDDL'+'.'.repeat(15); // Resident → left I plate.
 const side=sealSideEntrance?'RUURRDRDDUULULLDR'+'.'.repeat(15)+'R'+'.'.repeat(15):''; // Right II delivery.
 const source=(sealSideEntrance?'LLLUR':'UUR')+'.'.repeat(50)+'DLLD'; // A arrival; stand to its left.
 const keys:Record<string,Direction>={L:'left',R:'right',U:'up',D:'down'};
 return [...resident+side+source+'R'].map(c=>keys[c]); // Push right above still-inaccessible moss.
}

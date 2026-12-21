import {entryCopy} from './entry-copy';
import {invadersCopy} from './invaders-copy';
import {classicCopy} from './classic-invaders-copy';
import type {Language} from './i18n';
const details={
 de:{safetyTitle:'Eine virtuelle Arcade-Spielwelt',note:'Der Browser merkt sich deine Bestätigungen auf diesem Gerät. Unter „Datenschutz & Bestätigungen“ kannst du sie zurücknehmen. Dies ist keine Werbeeinwilligung und aktiviert keine Design-Speicherung. Die Altersangabe ist eine Selbstauskunft.'},
 en:{safetyTitle:'A virtual arcade world',note:'Your browser remembers these confirmations on this device. Withdraw them under “Privacy & confirmations”. This is not advertising consent and does not enable appearance storage. Age is self-declared.'},
 es:{safetyTitle:'Un mundo arcade virtual',note:'El navegador recuerda las confirmaciones en este dispositivo. Puedes retirarlas en «Privacidad y confirmaciones». No autoriza publicidad ni activa el almacenamiento del diseño. La edad es una declaración propia.'},
 fr:{safetyTitle:'Un univers arcade virtuel',note:'Le navigateur conserve ces confirmations sur cet appareil. Retirez-les dans «Confidentialité et confirmations». Cela ne consent pas à la publicité et n’active pas le stockage du thème. L’âge est déclaré par vous-même.'},
};
export function invadersEntryCopy(lang:Language){
 const t=invadersCopy[lang],c=classicCopy[lang],d=details[lang];
 return {...entryCopy[lang],title:t.ackTitle,intro:c.description,road:d.safetyTitle,safety:c.safety,age:t.age,accept:t.accept,privacy:t.ackPrivacy,terms:t.terms,usage:t.usage,privacyLink:t.privacy,note:d.note,legalNote:''};
}

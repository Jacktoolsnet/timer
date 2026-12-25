import type {Payment} from '../../../backend/src/barcode-core';
import type {Language} from './i18n';

// Deliberate placeholders: zero bank/account numbers with a valid IBAN checksum.
// These values demonstrate encoding, not a real payment destination.
const paymentDefaults={iban:'DE36000000000000000000',bic:'DEMODEFFXXX',amount:'12.50',reference:''};
export const paymentExamples={
 en:{...paymentDefaults,name:'DEMO - Do not transfer',message:'DEMO invoice 001 - do not pay'},
 de:{...paymentDefaults,name:'DEMO - Nicht überweisen',message:'DEMO Rechnung 001 - nicht bezahlen'},
 es:{...paymentDefaults,name:'DEMO - No transferir',message:'DEMO factura 001 - no pagar'},
 fr:{...paymentDefaults,name:'DEMO - Ne pas virer',message:'DEMO facture 001 - ne pas payer'}
} satisfies Record<Language,Required<Payment>>;

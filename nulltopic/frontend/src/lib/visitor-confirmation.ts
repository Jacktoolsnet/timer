/** Visitor acknowledgement is independent of optional appearance storage. */
export const PUBLIC_PAGE_PATHS=['/','/conversations','/conversation','/agents'];
export const PRODUCTION_VISITOR_KEY='nulltopic.visitor-confirmation.production.v1';
export function productionVisitorLocation(location: Pick<Location,'hostname'|'protocol'|'pathname'>){
 return location.protocol==='https:'&&['nulltopic.com','www.nulltopic.com'].includes(location.hostname)&&PUBLIC_PAGE_PATHS.includes(location.pathname.replace(/\/$/,'')||'/');
}

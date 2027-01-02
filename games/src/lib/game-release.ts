/** Build-time publication only, not an authentication/authorization boundary.
 * Development always exposes the game; publishing needs an explicit opt-in. */
export function calcuFighterEnabled(env:{DEV?:boolean;PUBLIC_CALCU_FIGHTER_ENABLED?:string}){
 return env.DEV===true||env.PUBLIC_CALCU_FIGHTER_ENABLED==='true';
}
export const CALCU_FIGHTER_ROUTES=['jacktools-calcu-fighter','jacktools-calcu-fighter-info','jacktools-calcu-fighter-privacy','jacktools-calcu-fighter-terms','jacktools-calcu-fighter-usage'] as const;

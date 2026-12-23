/** Session-only publication preference; never shared with age/privacy confirmation. */
export type RobbyPublication='ask'|'always'|'never';
export function robbyRememberPublication(current:RobbyPublication,publish:boolean,remember:boolean):RobbyPublication{
 return remember?(publish?'always':'never'):current;
}

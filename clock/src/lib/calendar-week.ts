/** ISO week dates: weeks start on Monday; week 1 contains 4 January. */
export function isoCalendarWeek(year:number,month:number,day:number){
 const thursday=new Date(0);thursday.setUTCFullYear(year,month-1,day);thursday.setUTCHours(0,0,0,0);
 thursday.setUTCDate(thursday.getUTCDate()+4-(thursday.getUTCDay()||7));
 const weekYear=thursday.getUTCFullYear(),first=new Date(0);first.setUTCFullYear(weekYear,0,1);first.setUTCHours(0,0,0,0);
 return {week:Math.ceil(((thursday.getTime()-first.getTime())/86400000+1)/7),year:weekYear};
}
export const calendarWeekText={
 de:{label:'Kalenderwoche anzeigen',short:'KW',full:'Kalenderwoche',hint:'ISO-Kalenderwoche · Montag bis Sonntag'},
 en:{label:'Show week number',short:'Wk',full:'Week',hint:'ISO week number · Monday to Sunday'},
 fr:{label:'Afficher le numéro de semaine',short:'Sem.',full:'Semaine',hint:'Semaine ISO · du lundi au dimanche'},
 es:{label:'Mostrar número de semana',short:'Sem.',full:'Semana',hint:'Semana ISO · de lunes a domingo'}
};

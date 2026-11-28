import {isoCalendarWeek,calendarWeekText} from '../lib/calendar-week';
import {createFlipText} from './flip-clock';
export function createClockDate(root: HTMLElement) {
  root.innerHTML = '<p class="date-weekday"></p><div class="date-calendar"><span class="date-month"></span><strong class="date-day"></strong><span class="date-week" hidden></span><span class="date-footer"></span></div><p class="date-elegant"></p><p class="date-elegant-week" hidden></p><div class="date-flap-weekday"></div><div class="date-flaps" aria-hidden="true"></div><p class="date-flap-caption"></p><div class="date-flip-week" hidden><div class="date-week-flaps"></div></div>';
  const get=(selector:string)=>root.querySelector<HTMLElement>(selector)!;
  const flip=createFlipText(get('.date-flaps'));
  const flipWeek=createFlipText(get('.date-week-flaps'));
  const flipWeekday=createFlipText(get('.date-flap-weekday'));
  const flipCaption=createFlipText(get('.date-flap-caption'));
  let weekLabel='';
  let previous='',formatter:Intl.DateTimeFormat;
  let locale='en',zone='UTC',showWeek=false;
  let numericDate:Intl.DateTimeFormat;
  return {
    get weekLabel(){return weekLabel;},
    configure(language:string,timeZone:string,style:string,calendarWeek=false) {
      locale=language;zone=timeZone;showWeek=calendarWeek&&['textDate','calendarDate','elegantDate','flipDate'].includes(style);weekLabel='';root.dataset.style=style;previous='';
      numericDate=new Intl.DateTimeFormat('en-GB-u-ca-gregory-nu-latn',{timeZone:zone,year:'numeric',month:'numeric',day:'numeric'});
      get('.date-week').hidden=!(showWeek&&style==='calendarDate');
      get('.date-elegant-week').hidden=!(showWeek&&style==='elegantDate');
      get('.date-flip-week').hidden=!(showWeek&&style==='flipDate');
      formatter=new Intl.DateTimeFormat(locale,{timeZone:zone,weekday:'long',day:'2-digit',month:'long',year:'numeric'});
    },
    render(now:Date) {
      const pieces=formatter.formatToParts(now),p=Object.fromEntries(pieces.map(x=>[x.type,x.value]));
      const key=`${p.year}-${p.month}-${p.day}`;
      if(key===previous)return;
      const animate=previous!=='';previous=key;
      let accessibleDate=formatter.format(now);
      if(showWeek){
        const date=Object.fromEntries(numericDate.formatToParts(now).map(part=>[part.type,part.value]));
        const week=isoCalendarWeek(Number(date.year),Number(date.month),Number(date.day));
        const text=calendarWeekText[locale as keyof typeof calendarWeekText]??calendarWeekText.en;
        weekLabel=`${text.short} ${week.week}`;
        get('.date-week').textContent=weekLabel;
        get('.date-elegant-week').textContent=`${text.full} ${week.week}`;
        flipWeek(`${text.short.toLocaleUpperCase(locale)} ${String(week.week).padStart(2,'0')}`,animate);
        accessibleDate+=`, ${text.full} ${week.week}${week.year!==Number(date.year)?` (${week.year})`:''}`;
      }
      root.setAttribute('aria-label',accessibleDate);
      // The equivalent full date is the accessible label; decorative parts are hidden.
      root.setAttribute('role','img');
      for(const child of root.children)child.setAttribute('aria-hidden','true');
      get('.date-weekday').textContent=p.weekday;
      get('.date-month').textContent=p.weekday;
      get('.date-day').textContent=p.day;
      get('.date-footer').textContent=`${p.month} · ${p.year}`;
      get('.date-elegant').textContent=new Intl.DateTimeFormat(locale,{timeZone:zone,day:'numeric',month:'long',year:'numeric'}).format(now);
      const numeric=new Intl.DateTimeFormat(locale,{timeZone:zone,day:'2-digit',month:'2-digit'}).formatToParts(now);
      flip(numeric.filter(x=>x.type==='day'||x.type==='month').map(x=>x.value.padStart(2,'0')).join('/'),animate);
      flipWeekday(p.weekday.toLocaleUpperCase(locale),animate);
      flipCaption(`${p.month} · ${p.year}`.toLocaleUpperCase(locale),animate);
    }
  };
}

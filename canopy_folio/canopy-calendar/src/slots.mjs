// The free times. Pure: give it the rules, what is taken and the time now, and it says when somebody can book.
import {moment,addDays,weekday,mins,local} from './time.mjs';
const MIN=6e4,HOUR=36e5;
/* start times are offered every half hour, or closer together for short visits */
export const step=m=>m>=30?30:m>=15?15:10;
export const free=({rules,type,busy=[],from,days=31,now=Date.now()})=>{
  const out=[],tz=rules.tz,today=local(tz,now).date,last=addDays(today,rules.ahead),len=type.mins*MIN,gap=rules.gap*MIN,first=now+rules.notice*HOUR;
  for(let i=0,date=from<today?today:from,end=addDays(from,days);date<end&&date<=last&&i<400;i++,date=addDays(date,1)){
    if(rules.off.some(o=>date>=o.from&&date<=o.to))continue;
    for(const[a,b]of rules.hours[weekday(date)]||[]){const s=moment(tz,date,mins(a)),e=moment(tz,date,mins(b));
      for(let t=s;t+len<=e;t+=step(type.mins)*MIN){if(t<first)continue;if(!busy.some(x=>t<x.end+gap&&t+len+gap>x.start))out.push(t)}}}
  return out};
/* is this one start time still free? The same rules, so what is shown and what is accepted never differ. */
export const isFree=o=>free({...o,from:local(o.rules.tz,o.start).date,days:1}).includes(o.start);

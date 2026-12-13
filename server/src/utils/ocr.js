import {createWorker} from 'tesseract.js';
import sharp from 'sharp';

function section(text,start,end){const i=text.search(start);if(i<0)return '';const rest=text.slice(i);const j=rest.search(end);return j<0?rest:rest.slice(0,j);}

export async function extractText(file){
 const metadata=await sharp(file).metadata();
 const width=Math.max(1800,Math.min(metadata.width||1800,3000));
 const prepared=await sharp(file).rotate().resize({width}).grayscale().normalize().sharpen().png().toBuffer();
 const worker=await createWorker('eng');
 try{
  await worker.setParameters({tessedit_pageseg_mode:'3',preserve_interword_spaces:'1'});
  const first=await worker.recognize(prepared);
  const primary=first.data.text||'';
  if((first.data.confidence??0)>=68&&/Training\s+Schedule/i.test(primary)){
   await worker.setParameters({tessedit_pageseg_mode:'11',preserve_interword_spaces:'1'});
   const sparse=(await worker.recognize(prepared)).data.text||'';
   const table=section(sparse,/Training\s+Schedule/i,/Participants\s+List|\bNote\s*:/i);
   if(table)return `${primary}\n\n[Alternate OCR: training schedule table]\n${table}`;
   return primary;
  }
  if((first.data.confidence??0)>=68)return primary;
  await worker.setParameters({tessedit_pageseg_mode:'11',preserve_interword_spaces:'1'});
  const retry=await worker.recognize(prepared);
  return (retry.data.confidence??0)>(first.data.confidence??0)?retry.data.text||primary:primary;
 }finally{await worker.terminate();}
}

const month='Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?';
const datePattern=new RegExp(`\\b(?:(${month})\\s+\\d{1,2}(?:\\s*[-–]\\s*\\d{1,2})?,?\\s+\\d{4}|\\d{1,2}(?:\\s*[-–]\\s*\\d{1,2})?\\s+(?:${month})\\s+\\d{4}|\\d{1,2}[/-]\\d{1,2}[/-]\\d{2,4})\\b`,'gi');
function unique(values){return [...new Set(values.map(x=>x.trim()).filter(Boolean))];}
function normalizeTime(value){return value.replace(/(\d{1,2})\.(\d{2})/g,'$1:$2').replace(/\s*(AM|PM)/ig,' $1').replace(/\s+/g,' ').trim().toUpperCase();}

export function structureText(text){
 const lines=text.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 const quoted=text.match(/organizing[\s\S]{0,120}?[“"]([\s\S]{2,160}?)[”"]/i);
 const heading=lines.find(l=>/^(circular|notice|event notice|announcement)$/i.test(l))||'';
 const title=(quoted?.[1].replace(/\s+/g,' ').trim()||heading||lines.find(l=>l.length>3&&!/autonomous|campus|college of engineering/i.test(l))||'Untitled record').slice(0,250);
 const dates=unique(text.match(datePattern)||[]);
 const times=unique(text.match(/\b\d{1,2}(?:[:.]\d{2})?\s*(?:AM|PM)(?:\s*(?:to|[-–])\s*\d{1,2}(?:[:.]\d{2})?\s*(?:AM|PM))?\b/gi)||[]).map(normalizeTime);
 const explicitVenue=lines.find(l=>/\b(?:venue|location|address|place)\s*:/i.test(l))||'';
 const schedule=section(text,/Training\s+Schedule/i,/Participants\s+List|\bNote\s*:/i);
 const labs=unique(schedule.split(/\r?\n/).flatMap(line=>line.match(/\b(?:[A-Za-z0-9&.-]+\s+){1,5}Lab\b/gi)||[]).map(l=>l.replace(/^Batch\s*\d+\s*/i,'').replace(/Applelab/ig,'Apple Lab').trim()));
 const venue=explicitVenue.replace(/^.*?\b(?:venue|location|address|place)\s*:\s*/i,'')||labs.join('; ')||lines.find(l=>/\bcampus\b/i.test(l))||'';
 const links=unique(text.match(/https?:\/\/[^\s]+/gi)||[]);
 const emails=unique(text.match(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g)||[]);
 const phones=unique(lines.flatMap(l=>l.match(/(?:\+?\d[\d\s().-]{8,}\d)/g)||[]).filter(x=>{const n=x.replace(/\D/g,'').length;return n>=10&&n<=15;}));
 const references=unique(text.match(/\b(?:ref(?:erence)?|application|receipt|transaction|order|ticket|booking)\s*(?:no\.?|number|id|#)?\s*[:#-]?\s*[A-Z0-9/-]{4,}\b/gi)||[]);
 const deadline=lines.find(l=>/deadline|last date|due date|apply by/i.test(l))||'';
 return {title,date:dates.join('; '),time:times.join('; '),venue,deadline,links:links.join('\n'),contacts:unique([...emails,...phones]).join(', '),reference:references.join(', ')};
}

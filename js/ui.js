import {categories,find,flatten} from './metadata.js';
export const $=id=>document.getElementById(id);
export const size=bytes=>(bytes/1024/1024).toFixed(2)+' MiB ('+bytes.toLocaleString()+' bytes)';
export function node(tag,text,className){const el=document.createElement(tag);el.textContent=text;if(className)el.className=className;return el;}
export function status(message,error=false){$('status').textContent=message;$('status').classList.toggle('error',error);}
export function step(name){for(const s of ['inspect','clean','verify']){$('step-'+s).removeAttribute('aria-current');if(s===name)$('step-'+s).setAttribute('aria-current','step');}}
export function table(headers,rows){const table=document.createElement('table');const head=document.createElement('thead');const tr=document.createElement('tr');headers.forEach(h=>{const th=node('th',h);th.scope='col';tr.append(th);});head.append(tr);table.append(head);const body=document.createElement('tbody');for(const row of rows){const tr=document.createElement('tr');row.forEach(c=>tr.append(node('td',c)));body.append(tr);}table.append(body);return table;}
export function renderMetadata(tags,error){
  $('cards').replaceChildren();
  for(const group of categories){const card=node('article','','card');card.append(node('h3',group.title));const values=group.keys.map(key=>{const value=find(tags,key);return value===undefined?null:key+': '+value;}).filter(Boolean);card.dataset.state=error?'error':values.length?'found':'absent';card.append(node('div',error?'Unavailable — scan failed':values.join('\n')||'Not found','value'),node('p',group.help));$('cards').append(card);}
  $('details').replaceChildren(error?node('p','Unavailable: '+error):table(['Field','Parsed value'],Object.entries(flatten(tags))));
  $('findings').replaceChildren();
  if(error){$('findings').append(node('li','Inspection failed. Missing results cannot be interpreted as absent metadata.'));return;}
  const tests=[[/GPS|latitude|longitude/i,'GPS metadata found. It may reveal where this photo was taken.','No GPS metadata detected by this scanner.'],[/\.(Make|Model)$/,'Device information found. It can reveal the camera or phone used.','No device information detected by this scanner.'],[/DateTimeOriginal|CreateDate/,'Capture timestamp found. It may reveal when this photo was taken.','No capture timestamp detected by this scanner.']];
  const keys=Object.keys(flatten(tags));for(const [pattern,yes,no] of tests)$('findings').append(node('li',keys.some(k=>pattern.test(k))?yes:no));
  if (!tests.some(([pattern]) => keys.some(key => pattern.test(key)))) {
    $('findings').prepend(node('li', 'Scan completed. This JPEG has no detected GPS, camera model/manufacturer or capture time. Some shared photos and digitally generated certificates have none of these fields. Check the picture itself for names and IDs.'));
  }

}
export function comparison(before,after){const a=flatten(before),b=flatten(after);const keys=[...new Set([...Object.keys(a),...Object.keys(b)])].sort();$('comparison').replaceChildren(table(['Metadata field','Original','Exported copy'],keys.length?keys.map(k=>[k,a[k]??'Not detected in original',b[k]??'Not detected in exported copy']):[['Supported metadata','Not detected','Not detected in exported copy']]));return Object.keys(b);}

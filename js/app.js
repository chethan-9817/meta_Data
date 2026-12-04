import {makeReport, previewPlan} from './cleanup-summary.js';
import {createReview} from './visible-review.js';
import {createEditor} from './redaction.js';
import {validateJPEG,inspect,find} from './metadata.js';
import {decode,clean} from './cleaner.js';
import {$,size,status,step,renderMetadata,comparison} from './ui.js';
let state=null, busy=false, urls=[];
let reportURL;
function clearReport() {
  if (reportURL) URL.revokeObjectURL(reportURL);
  reportURL = null;
  $('report-file').removeAttribute('href');
  $('report-panel').hidden = true;
}
function refreshPlan() {
  if (!$('cleanup-plan').open || !state) return;
  if (state.scanError) {
    $('plan-note').textContent = 'Source metadata inspection failed. A verified cleanup plan is unavailable.';
    $('plan-canvas').width = 0;
    return;
  }
  previewPlan(state.bitmap, state.tags, editor.boxes);
}
$('cleanup-plan').ontoggle = refreshPlan;
function showReport(after, blob) {
  const report = makeReport(state.tags, after, state.file.size, blob.size, editor.boxes.length);
  reportURL = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], {type:'application/json'}));
  $('report-file').href = reportURL;
  $('report-note').textContent = report.fields.absentFromCopy + ' source fields absent from the copy; ' +
    report.fields.presentInBoth + ' present in both scans; ' + report.fields.onlyInCopy + ' detected only in the copy.';
  $('report-panel').hidden = false;
}
const editor = createEditor(() => {
  if (!state) return;
  clearReport();
  refreshPlan();
  review.render();
  if (state.exportURL) {
    URL.revokeObjectURL(state.exportURL);
    urls = urls.filter(value => value !== state.exportURL);
    state.exportURL = null;
  }
  $('export').hidden = true;
  $('export-preview').removeAttribute('src');
  $('download').hidden = true;
  $('download').removeAttribute('href');
  step('clean');
});
const review = createReview(editor);
const controls=['choose','sample','certificate','reveal','clean','reset'];
function setBusy(value){busy=value;$('cover-controls').disabled=value;controls.forEach(id=>$(id).disabled=value);$('clean').disabled=value || !state || !!state.scanError;$('results').setAttribute('aria-busy',String(value));}
function release(){
  clearReport();
  $('cleanup-plan').open = false;
  $('plan-note').textContent = '';
  $('plan-canvas').width = $('plan-canvas').height = 0;
review.clear();editor.setImage(null);$('editor').open=false;if(state?.bitmap)state.bitmap.close();urls.forEach(url=>URL.revokeObjectURL(url));urls=[];state=null;['original','export-preview'].forEach(id=>$(id).removeAttribute('src'));$('download').removeAttribute('href');$('download').hidden=true;}
function url(blob){const value=URL.createObjectURL(blob);urls.push(value);return value;}
function reset(){release();$('results').hidden=$('export').hidden=$('challenge').hidden=true;$('upload').hidden=false;$('file').value='';step('inspect');status('Ready when you are. Your photo stays on this device.');$('choose').focus();}
async function select(file,demo=false){
  if(busy)return;setBusy(true);release();if(!demo)$('challenge').hidden=true;$('results').hidden=$('export').hidden=true;status('Validating and decoding your photo…');step('inspect');
  try{
    await validateJPEG(file);const bitmap=await decode(file);state={file,bitmap,tags:{}};editor.setImage(bitmap);
    $('original').src=url(file);$('filename').textContent=file.name;$('file-info').textContent=`JPEG · ${bitmap.width} × ${bitmap.height} px · ${size(file.size)}`;$('demo-label').textContent=demo?'DEMONSTRATION · synthetic metadata · fictional camera · GPS 0°, 0° in the ocean':'';
    $('upload').hidden=true;$('results').hidden=false;status('Reading supported metadata on this device…');
    const visualScan = review.scan(bitmap);
    try{state.tags=await inspect(file);renderMetadata(state.tags);status('Inspection complete. Review the findings below.');step('clean');
      if(demo){const guesses=[...$('challenge').querySelectorAll('input:checked')].map(x=>x.value);const actual={device:!!find(state.tags,'Model'),date:!!find(state.tags,'DateTimeOriginal'),gps:!!find(state.tags,'GPSLatitude'),password:false};const correct=Object.keys(actual).filter(k=>guesses.includes(k)===actual[k]).length;$('answer').textContent=`You matched ${correct} of 4 answers. The actual scan found a fictional camera, a capture time and synthetic GPS at 0°, 0°. No password is included in this demonstration. Metadata is not always visible in the picture.`;}
    }catch(error){state.scanError=error.message;renderMetadata({},error.message);status(error.message,true);}
    await visualScan;
    refreshPlan();
  }catch(error){release();$('upload').hidden=false;status(error.message,true);}
  finally{setBusy(false);$('clean').disabled=!state || !!state.scanError;$('file').value='';}
}
$('choose').onclick=()=>$('file').click();
$('file').onchange=()=>{if($('file').files[0])select($('file').files[0]);};
$('reset').onclick=reset;
$('certificate').onclick = async () => {
  if (busy) return;
  setBusy(true);
  try {
    const response = await fetch('assets/practice-certificate.jpg');
    if (!response.ok) throw new Error('Could not load the practice certificate.');
    const file = new File([await response.blob()], 'practice-certificate.jpg', {type:'image/jpeg'});
    setBusy(false);
    await select(file);
    if (state && !state.scanError) {
      $('demo-label').textContent = 'Practice certificate with a fictional name and ID.';
      $('editor').open = true;
      $('editor').querySelector('summary').focus();
    }
  } catch (error) {
    status(error.message, true);
  } finally {
    setBusy(false);
  }
};
$('sample').onclick=()=>{$('challenge').hidden=false;$('answer').textContent='';$('reveal').focus();};
$('reveal').onclick=async()=>{if(busy)return;setBusy(true);try{const response=await fetch('assets/sample.jpg');if(!response.ok)throw new Error('Sample could not be loaded. Run through Live Server.');const blob=await response.blob();setBusy(false);await select(new File([blob],'detective-demo.jpg',{type:'image/jpeg'}),true);}catch(error){status(error.message,true);}finally{setBusy(false);}};
const drop=$('upload');drop.ondragover=e=>{e.preventDefault();if(!busy)drop.classList.add('drag');};drop.ondragleave=()=>drop.classList.remove('drag');drop.ondrop=e=>{e.preventDefault();drop.classList.remove('drag');if(busy)return;if(e.dataTransfer.files.length!==1){status('Choose one JPEG at a time.',true);return;}select(e.dataTransfer.files[0]);};
window.addEventListener('dragover',e=>e.preventDefault());window.addEventListener('drop',e=>e.preventDefault());
$('clean').onclick=async()=>{
  if(busy || !state || state.scanError)return;clearReport();setBusy(true);$('export').hidden=true;$('download').hidden=true;
  if(state.exportURL){URL.revokeObjectURL(state.exportURL);urls=urls.filter(value=>value!==state.exportURL);state.exportURL=null;}
  $('download').removeAttribute('href');$('export-preview').removeAttribute('src');step('clean');status('Creating a new JPEG from the pixels…');
  try{
    const blob=await clean(state.bitmap, editor.boxes);step('verify');status('Scanning the actual exported file and checking its dimensions…');
    await validateJPEG(blob);const check=await decode(blob);const matches=check.width===state.bitmap.width && check.height===state.bitmap.height;check.close();if(!matches)throw new Error('Exported dimensions do not match.');
    const after=await inspect(blob);const remaining=comparison(state.tags,after);$('verification-title').textContent='Export verified · scan completed';$('verification-note').textContent=remaining.length?`${remaining.length} supported fields remain. Review the exported column below; format fields such as JFIF are normal.`:'No supported metadata fields detected in the exported copy.';
    showReport(after, blob);
    const exportedURL=url(blob);state.exportURL=exportedURL;$('export-preview').src=exportedURL;$('sizes').textContent=`Original: ${size(state.file.size)} · Exported: ${size(blob.size)}`;$('download').href=exportedURL;$('download').hidden=false;$('export').hidden=false;status('Export checked. Review the comparison, then download your copy.');$('download').focus();
  }catch(error){$('export').hidden=false;$('verification-title').textContent='Output could not be verified';$('verification-note').textContent=error.message;$('comparison').replaceChildren();$('export-preview').removeAttribute('src');$('sizes').textContent='';status('Cleaning or verification failed. No download is offered. '+error.message,true);}
  finally{setBusy(false);}
};
window.addEventListener('pagehide',release);

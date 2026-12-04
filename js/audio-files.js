const ascii = (b, at, n) => String.fromCharCode(...b.subarray(at, at+n));
const u32 = (b, at) => new DataView(b.buffer,b.byteOffset,b.byteLength).getUint32(at,true);
const u16 = (b, at) => new DataView(b.buffer,b.byteOffset,b.byteLength).getUint16(at,true);
const fail = message => { throw new Error(message); };
function wav(bytes) {
  if (ascii(bytes,8,4)!=='WAVE' || bytes.length<44 || u32(bytes,4)+8!==bytes.length)
    fail('Incomplete WAV or unsupported RIFF size.');
  let format, payload;
  const extras=[];
  for(let offset=12;offset<bytes.length;) {
    if(offset+8>bytes.length) fail('Incomplete WAV chunk.');
    const name=ascii(bytes,offset,4), size=u32(bytes,offset+4);
    const start=offset+8, end=start+size;
    if(end+(size%2)>bytes.length) fail('Invalid WAV chunk size.');
    if(name==='fmt ') {
      if(format || size<16 || u16(bytes,start)!==1) fail('Only uncompressed integer PCM WAV is supported.');
      format=bytes.subarray(start,start+16);
    } else if(name==='data') {
      if(payload) fail('Multiple audio sections are unsupported.');
      payload=bytes.subarray(start,end);
    } else extras.push(name);
    offset=end+(size%2);
  }
  if(!payload?.length || !format) fail('Missing WAV audio or format.');
  const channels=u16(format,2), rate=u32(format,4), bits=u16(format,14), align=u16(format,12);
  if(!channels || !rate || ![8,16,24,32].includes(bits) || align!==channels*bits/8 ||
     u32(format,8)!==rate*align || payload.length%align) fail('Invalid PCM format.');
  const fresh=new Uint8Array(44+payload.length+payload.length%2), v=new DataView(fresh.buffer);
  const id=(s,n)=>fresh.set(new TextEncoder().encode(s),n);
  id('RIFF',0);v.setUint32(4,fresh.length-8,true);id('WAVEfmt ',8);
  v.setUint32(16,16,true);fresh.set(format,20);id('data',36);
  v.setUint32(40,payload.length,true);fresh.set(payload,44);
  return {ext:'wav',mime:'audio/wav',extras,payload,clean:fresh,description:channels+' channel(s), '+rate+' Hz, '+bits+'-bit PCM'};
}

function mp3(bytes) {
  let start=0, end=bytes.length;
  const extras=[];
  while(ascii(bytes,start,3)==='ID3') {
    const version=bytes[start+3];
    if(start+10>end || ![2,3,4].includes(version)) fail('Unsupported ID3 header.');
    let size=0;
    for(const digit of bytes.subarray(start+6,start+10)) {
      if(digit>127) fail('Malformed ID3 length.');
      size=size*128+digit;
    }
    start+=10+size+(version===4 && (bytes[start+5]&16)?10:0);
    if(start>end) fail('Truncated ID3 tag.');
    extras.push('ID3v2.'+version);
  }
  if(end>=128 && ascii(bytes,end-128,3)==='TAG') {end-=128;extras.push('ID3v1');}
  let frames=0;
  for(let pos=start;pos<end;) {
    const a=bytes[pos+1], b=bytes[pos+2], version=(a>>3)&3, layer=(a>>1)&3;
    const rateIndex=(b>>2)&3, bitIndex=b>>4;
    if(pos+4>end || bytes[pos]!==255 || (a&224)!==224 || version===1 ||
       layer!==1 || rateIndex===3 || !bitIndex || bitIndex===15)
      fail('Unsupported MP3 frame or extra data. Use a standard Layer III MP3 or PCM WAV.');
    const rate=[44100,48000,32000][rateIndex]/(version===3?1:version===2?2:4);
    const table=version===3?[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320]:[0,8,16,24,32,40,48,56,64,80,96,112,128,144,160];
    const length=Math.floor((version===3?144000:72000)*table[bitIndex]/rate)+((b>>1)&1);
    if(pos+length>end) fail('Truncated MP3 frame.');
    pos+=length; frames++;
  }
  if(frames<2) fail('Too few complete MP3 frames.');
  const payload=bytes.subarray(start,end);
  return {ext:'mp3',mime:'audio/mpeg',extras,payload,clean:payload,description:frames+' MPEG Layer III frames'};
}
export function inspectAudio(bytes) {
  return ascii(bytes,0,4)==='RIFF'?wav(bytes):mp3(bytes);
}
export function verifyAudio(original,output) {
  const check=inspectAudio(output);
  if(check.ext!==original.ext || check.extras.length || original.payload.length!==check.payload.length ||
     !original.payload.every((b,i)=>b===check.payload[i])) fail('Audio payload verification failed.');
  return check;
}

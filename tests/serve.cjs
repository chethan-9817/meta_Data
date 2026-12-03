// Optional development server; Live Server is the recommended student workflow.
const http=require('http'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{let p;try{p=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]));}catch{res.writeHead(400).end();return;}if(p!==root&&!p.startsWith(root+path.sep)){res.writeHead(403).end();return;}if(p===root)p=path.join(root,'index.html');fs.readFile(p,(err,data)=>{if(err){res.writeHead(404).end('Not found');return;}const type={'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.jpg':'image/jpeg','.png':'image/png'}[path.extname(p)]||'text/plain';res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});res.end(data);});});
const port = Number(process.env.PHOTO_PREVIEW_PORT || 5501);
const address = 'http://127.0.0.1:' + port;
server.once('error', error => {
  if (error.code === 'EADDRINUSE' && port < 5510) {
    process.env.PHOTO_PREVIEW_PORT = String(port + 1);
    delete require.cache[__filename];
    require(__filename);
    return;
  }
  console.error('Could not start the preview:', error.message);
  process.exitCode = 1;
});
server.listen(port, '127.0.0.1', () => {
  console.log('Photo Privacy Detective: ' + address);
  if (process.platform === 'win32' && process.argv.includes('--open')) {
    const browser = require('node:child_process').spawn('rundll32.exe',
      ['url.dll,FileProtocolHandler', address], {windowsHide:true, stdio:'ignore'});
    browser.on('error', () => console.log('Open the address above in your browser.'));
  }
});
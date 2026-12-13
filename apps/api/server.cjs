'use strict';
const http=require('node:http');
const {readFileSync}=require('node:fs');
const {join,resolve}=require('node:path');
const {createStudio}=require('./studio-service.cjs');
const assets={'/':['index.html','text/html; charset=utf-8'],'/studio.js':['studio.js','text/javascript; charset=utf-8'],'/studio.css':['studio.css','text/css; charset=utf-8']};
function createServer(root=resolve(__dirname,'../..')){
 const studio=createStudio(root);
 const server=http.createServer(async(req,res)=>{
  const host=req.headers.host||'';
  const port=server.address()?.port;
  const hosts=['127.0.0.1:'+port,'localhost:'+port];
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
  const json=(code,value)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(value));};
  if(!hosts.includes(host))return json(403,{error:'Loopback host required'});
  if(req.headers.origin&&req.headers.origin!=='http://'+host)return json(403,{error:'Cross-origin requests are not allowed'});
  const path=req.url;
  if(req.method==='GET'){
   if(path==='/api/catalog')return json(200,studio.catalog);
   if(path==='/api/runs')return json(200,studio.list());
   if(/^\/api\/runs\/[a-f0-9-]{36}$/.test(path)){const result=studio.get(path.split('/').pop());return result?json(200,result):json(404,{error:'Run not found'});}
   if(Object.hasOwn(assets,path)){const [file,type]=assets[path];res.writeHead(200,{'Content-Type':type});return res.end(readFileSync(join(root,'apps','web',file)));}
  }
  if(req.method==='POST'&&path==='/api/runs'){
   if(!(req.headers['content-type']||'').toLowerCase().startsWith('application/json'))return json(415,{error:'JSON required'});
   try{
    let body='',bytes=0;
    for await(const chunk of req){bytes+=chunk.length;if(bytes>8192){json(413,{error:'Request too large'});return;}body+=chunk.toString('utf8');}
    let options;try{options=JSON.parse(body)}catch{return json(400,{error:'Invalid JSON'});}
    return json(201,await studio.run(options));
   }catch(e){return json(400,{error:'Run rejected: '+(e instanceof Error?e.message:'invalid request')});}
  }
  return json(404,{error:'Not found'});
 });
 server.requestTimeout=10000;
 server.headersTimeout=5000;
 return server;
}
if(require.main===module){
 const port=Number(process.env.AQEP_STUDIO_PORT||4173);
 if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid studio port');
 createServer().listen(port,'127.0.0.1',()=>console.log('AQEP Test Studio: http://127.0.0.1:'+port+' (synthetic mocks only)'));
}
module.exports={createServer};

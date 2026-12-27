const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'bwan-static');
const port=Number(process.argv[2]||process.env.PORT||4173);
const host=process.env.HOST||(process.env.PORT?'0.0.0.0':'127.0.0.1');
if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid preview port');
const MIME={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png'};
http.createServer((req,res)=>{let file;try{const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname);file=path.resolve(root,'.'+(name==='/'?'/index.html':name))}catch{res.writeHead(400);res.end('Bad request');return}
if(!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return}
fs.readFile(file,(err,data)=>{if(err){res.writeHead(404);res.end('Not found');return}res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type',MIME[path.extname(file)]||'application/octet-stream');res.end(data)})
}).listen(port,host,()=>console.log('Local: http://'+host+':'+port));

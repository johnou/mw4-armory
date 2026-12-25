// Local preview only. Expose the site's public files, never a directory listing.
const http=require('node:http'), fs=require('node:fs'),path=require('node:path')
const types={js:'text/javascript',html:'text/html',css:'text/css',ttf:'font/ttf'}
const allowed=new Set(['index.html','class.css','style.css','fonts/BarlowCondensed-Bold.ttf','engine.js','icons.js','app.js','pages.js','optimizer.js','codec.js','model.js','catalog.js','levels.js','database.js','installation.js','class.js'])
http.createServer((req,res)=>{
 const file=req.url.split('?')[0].slice(1)||'index.html'
 if(!allowed.has(file)||!['GET','HEAD'].includes(req.method)||req.headers.host!=='127.0.0.1:4174'){res.writeHead(404);res.end();return}
 fs.readFile(path.join(__dirname,file),(err,bytes)=>{
 if(err){res.writeHead(404);res.end();return}
 res.writeHead(200,{'Content-Type':types[file.split('.').pop()],'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'})
 res.end(bytes)
 })
}).listen(4174,'127.0.0.1',()=>console.log('Armory running on http://127.0.0.1:4174/'))

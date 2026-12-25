// Publish only browser assets. The scan output, test fixtures and raw feeds stay out.
const fs = require('node:fs')
const path = require('node:path')
const {createHash} = require('node:crypto')
const dist = path.join(__dirname, 'dist')
const html = fs.readFileSync(path.join(__dirname,'index.html'),'utf8')
const files = ['index.html','fonts/BarlowCondensed-Bold.ttf','fonts/OFL.txt',
  ...Array.from(html.matchAll(/(?:src|href)="([a-z-]+\.(?:css|js))"/g), m=>m[1])]
if(!files.includes('database.js') || files.includes('installation.js')) throw Error('Unexpected public files')
fs.mkdirSync(path.join(dist,'fonts'), {recursive:true})
for(const name of files.slice(1)) fs.copyFileSync(path.join(__dirname,name),path.join(dist,name))
// Keep stable file names for cached pages. The new HTML requests fresh URLs for changed assets.
const versioned=html.replace(/(src|href)="([a-z-]+\.(?:css|js))"/g,(_,attr,name)=>{
  const hash=createHash('sha256').update(fs.readFileSync(path.join(dist,name))).digest('hex').slice(0,16)
  return `${attr}="${name}?v=${hash}"`
})
fs.writeFileSync(path.join(dist,'index.html'),versioned)
console.log('Packaged',files.length,'browser assets')

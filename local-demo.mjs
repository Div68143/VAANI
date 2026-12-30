// Loopback-only presentation server. No hosted credentials, production DB or staff identity.
import {DatabaseSync} from 'node:sqlite'
import {readFileSync,statSync,createReadStream,existsSync} from 'node:fs'
import {createServer} from 'node:http'
import {extname,resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {handle} from './lib/desk.mjs'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const fresh=!existsSync('demo.sqlite')
const d=new DatabaseSync('demo.sqlite')
if(fresh)for(const file of ['0000_flowery_spitfire','0001_unusual_speed'])d.exec(readFileSync('drizzle/'+file+'.sql','utf8'))
const db={prepare(sql){
 const s=d.prepare(sql);let vals=[]
 return {bind(...v){vals=v;return this},first:()=>s.get(...vals),all:()=>({results:s.all(...vals)}),run:()=>s.run(...vals)}
}}
const origin='http://127.0.0.1:4188'
const types={'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.mp3':'audio/mpeg','.png':'image/png','.wasm':'application/wasm'}
createServer(async(req,res)=>{
 try{
  if(req.headers.host!=='127.0.0.1:4188'||req.headers.origin&&req.headers.origin!==origin)throw Error()
  const u=new URL(req.url,origin)
  if(u.pathname==='/'){res.writeHead(302,{Location:'/resident'});return res.end()}
  if(['/resident','/municipal'].includes(u.pathname)){
   const src=readFileSync('app'+u.pathname+'/route.ts','utf8')
   const html=JSON.parse(src.split('new Response(')[1].split(',{headers:')[0])
   res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'})
   return res.end(html.replace('Vaani V2</strong>', 'Vaani V2 · Local demo</strong>').replaceAll('/signout-with-chatgpt?return_to=%2Fmunicipal','/resident'))
  }
  if(u.pathname==='/api/desk'){
   let size=0;const chunks=[]
   for await(const c of req){size+=c.length;if(size>800000)throw Error();chunks.push(c)}
   const user=u.searchParams.get('desk')==='municipal'?{userId:'local',email:'local@example.invalid',displayName:'Local demo officer'}:null
   const r=await handle(new Request(u,{method:req.method,headers:req.headers,body:size?Buffer.concat(chunks):undefined}),db,user,'local@example.invalid',process.env)
   res.writeHead(r.status,Object.fromEntries(r.headers));return res.end(Buffer.from(await r.arrayBuffer()))
  }
  const file=resolve('public','.'+decodeURIComponent(u.pathname))
  if(!file.startsWith(resolve('public')+sep)||!statSync(file).isFile())throw Error()
  res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'})
  createReadStream(file).pipe(res)
 }catch{res.writeHead(404);res.end('Unavailable')}
}).listen(4188,'127.0.0.1',()=>console.log('Resident '+origin+'/resident\nMunicipal demo '+origin+'/municipal\nPress Ctrl+C to stop.'))

import {env} from 'cloudflare:workers'
import {getChatGPTUser} from '../../chatgpt-auth'
import {handle} from '../../../lib/desk.mjs'
export const dynamic='force-dynamic'
async function route(request:Request){
 try{return await handle(request,env.DB,await getChatGPTUser(),env.VAANI_ADMIN,env)}
 catch{return Response.json({error:'Unable to reach the ticket database. Please retry.'},{status:503})}
}
export const GET=route
export const POST=route

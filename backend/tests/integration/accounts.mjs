// Run against a local demo API backed by the same database as backend/.env.
import 'dotenv/config'
import {PrismaClient} from '@prisma/client'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
const db=new PrismaClient()
const account={name:'Test Fan',email:randomUUID()+'@example.invalid',password:randomUUID()}
async function post(path,body,status,token){
 const r=await fetch('http://127.0.0.1:4000/api/'+path,{method:'POST',headers:{'content-type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)})
 assert.equal(r.status,status,path)
 return r
}
let id
try{
 const signup=await (await post('auth/signup',{...account,role:'admin'},201)).json()
 id=signup.user.id
 assert.equal(signup.user.role,'fan')
 assert.equal(signup.user.passwordHash,undefined)
 await post('auth/signup',account,409)
 await post('auth/login',{...account,password:randomUUID()},401)
 const {token}=await (await post('auth/login',account,200)).json()
 const base='matches/demo/'
 await post(base+'chat',{text:'Test'},401)
 await post(base+'predictions',{},401)
 await post(base+'simulate',{},401)
 await post(base+'simulate',{},403,token)
 await post(base+'chat',{text:'idiot'},422,token)
 await db.user.update({where:{id},data:{role:'admin'}})
 await post(base+'simulate',{},200,token)
 console.log('Signup, login, duplicate email, protected routes and live role checks passed')
}finally{
 if(id)await db.user.delete({where:{id}})
 await db.$disconnect()
}

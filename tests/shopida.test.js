import test from 'node:test'
import assert from 'node:assert/strict'
import {safeUUID,slugify,plans} from '../js/config.js'
import {destination} from '../js/supabase-client.js'
import {purchase,amounts} from '../js/payments.js'
test('UUID v4 con y sin Web Crypto',()=>{
 const original=Object.getOwnPropertyDescriptor(globalThis,'crypto')
 try{
 for(const crypto of [globalThis.crypto,{getRandomValues:b=>b.fill(12)},undefined]){
 Object.defineProperty(globalThis,'crypto',{configurable:true,value:crypto})
 assert.match(safeUUID(),/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
 }
 assert.notEqual(safeUUID(),safeUUID())
 }finally{if(original)Object.defineProperty(globalThis,'crypto',original);else delete globalThis.crypto}
})
test('URL pública, subdominio y dominio propio',()=>{
 assert.equal(slugify('Mi Café & Diseño'),'mi-cafe-diseno')
 for(const url of ['http://localhost:8080/?tienda=mi-cafe','https://shopida.netlify.app/?tienda=mi-cafe','https://mi-cafe.shopida.com/'])assert.deepEqual(destination(new URL(url)),['slug','mi-cafe'])
 assert.deepEqual(destination(new URL('https://www.example.org/')),['custom_domain','www.example.org'])
})
test('Contraentrega, zona y exención del envío',()=>{
 const d={base:'COP',shipping:12000,zones:[{name:'Centro',fee:5000}],free:100000,cod:true,codFee:3000}
 const lines=[{unit:40000,qty:2}]
 assert.equal(purchase(d,lines,1,true).total,88000)
 assert.equal(purchase(d,lines).total,92000)
 assert.equal(purchase(d,[{unit:100000,qty:1}],1,true).total,103000)
 assert.equal(amounts(88000,'COP','COD','pro').platformFee,0)
 assert.throws(()=>purchase({...d,cod:false},lines,0,true))
})
test('Tasa configurada en puntos básicos',()=>{
 const saved=plans.pro.bps
 try{plans.pro.bps=135;assert.equal(amounts(10000,'COP','Wompi','pro').platformFee,135)}
 finally{plans.pro.bps=saved}
})

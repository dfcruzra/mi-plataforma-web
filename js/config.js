export const CREATOR_INFO = {
  nombre: "Daniel Fernando Cruz Rangel",
  email: "cruzrangeldanielfernando3@gmail.com",
  whatsapp: "+57 3142485540",
  github: "https://github.com/dfcruzra/mi-plataforma-web",
  origen: "Florencia, Caquetá, Colombia",
};
export const SUPABASE_URL = "https://ugrdckuymfelhcjbdtjd.supabase.co";
export const SUPABASE_KEY = "sb_publishable_n7x3xJwow4rnO3dGeWWFzw_9wekl65O";
export const SUPERADMIN_EMAIL = CREATOR_INFO.email;
// COP por unidad. Tarifas comerciales fijas independientes del cambio.
export const rates = { COP: 1, USD: 4000, EUR: 4400 };
export const plans = {
  starter: { COP: 39000, USD: 10, EUR: 9, bps: 150 },
  pro: { COP: 79000, USD: 20, EUR: 18, bps: 80 },
  setup: { COP: 180000, USD: 45, EUR: 42 },
  white: { COP: 25000, USD: 7, EUR: 6 },
};
export const demo = {
  name: "Forma Studio",
  slogan: "Audio & diseño",
  wa: "",
  base: "COP",
  accent: "#64e6bd",
  plan: "pro",
  white: false,
  shop: true, agenda: true, quote: true,
  Wompi: true, MercadoPago: true, Stripe: true, WhatsApp: true,
  shipping: 12000, free: 250000,
  products: [
    {id:"p1", name:"Studio Pro", category:"Audio", price:389000, stock:14, variants:"Onyx,Silver", icon:"headphones"},
    {id:"p2", name:"Orbit S", category:"Tech", price:529000, stock:9, variants:"40 mm,44 mm", icon:"watch"},
    {id:"p3", name:"Transit 24L", category:"Travel", price:215000, stock:20, variants:"Graphite,Navy", icon:"backpack"},
  ],
  concepts: [
    {id:"s1", name:"Branding", price:400000, unit:"project"},
    {id:"s2", name:"Consultoría", price:80000, unit:"hour"},
    {id:"s3", name:"Interiorismo", price:150000, unit:"m²"},
  ],
};
export const platform={trial:0,promo:"",headline:"",intro:"",promoEN:"",headlineEN:"",introEN:""};
export const fonts=["Inter","Sora","Lora","Montserrat","Poppins"];
// Non-secret identifiers only. Supabase Auth supplies the actual account UUID.
export function safeUUID(){
 const c=globalThis.crypto
 if(typeof c?.randomUUID==="function")return c.randomUUID.call(c)
 const bytes=new Uint8Array(16)
 if(c?.getRandomValues)c.getRandomValues(bytes)
 else{
 let time=Date.now()
 for(let i=0;i<16;i++){bytes[i]=(time+Math.floor(Math.random()*256))%256;time=Math.floor(time/256)}
 }
 bytes[6]=bytes[6]&15|64;bytes[8]=bytes[8]&63|128
 return Array.from(bytes,(b,i)=>([4,6,8,10].includes(i)?'-':'')+b.toString(16).padStart(2,'0')).join('')
}
export const slugify=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,48).replace(/^-|-$/g,'')||'tienda'

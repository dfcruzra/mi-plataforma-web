export const CREATOR_INFO = {
  nombre: "Daniel Cruz",
  email: "cruzrangeldanielfernando3@gmail.com",
  whatsapp: "+57 3142485540",
  github: "https://github.com/dfcruzra/mi-plataforma-web",
  origen: "Florencia, Caquetá, Colombia",
};
export const SUPABASE_URL = "https://ugrdckuymfelhcjbdtjd.supabase.co/rest/v1/";
export const SUPABASE_KEY = "sb_publishable_n7x3xJwow4rnO3dGeWWFzw_9wekl65O";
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

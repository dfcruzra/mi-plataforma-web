# Shop-D

Tienda, citas y cotizaciones en español e inglés. Aplicación estática modular. Permite pruebas locales sin cuentas externas. La conexión a Supabase habilita catálogo compartido y solicitudes privadas. Las pasarelas calculan órdenes pendientes sin mover dinero.

## 1. Bajar y ejecutar en Windows

Instala [Git](https://git-scm.com/download/win) y [Node.js LTS](https://nodejs.org/). Si ya tienes Node 24, úsalo. En VS Code abre la carpeta del repositorio y selecciona Terminal → Nueva terminal. Si tienes cambios propios, guárdalos antes y resuelve cualquier conflicto sin sobrescribir tu trabajo.

```powershell
git status
git switch main
git pull --ff-only origin main
node -v
npm -v
npm install
npm test
npm run dev
```

Si aún no descargaste el repositorio, reemplaza los tres primeros comandos por lo siguiente.

```powershell
git clone https://github.com/dfcruzra/mi-plataforma-web.git
cd mi-plataforma-web
```

Abre http://localhost:8080 en Chrome o usa el puerto que indique la terminal. Ctrl+C detiene el servidor. Si PowerShell bloquea npm.ps1, ejecuta npm.cmd en lugar de npm. No abras index.html con doble clic. Tailwind se compila localmente, sin el CDN de desarrollo. Los iconos, fuentes y GSAP usan internet.

## 2. Datos públicos

En [js/config.js](js/config.js), usa Ctrl+G para ir al número de línea de la versión entregada.

| Líneas | Qué debes cambiar |
|---|---|
| 2–4 | nombre, email y whatsapp del creador. Usa indicativo de país y solo dígitos. Vacíos dejan visible el usuario de GitHub sin inventar contactos. |
| 8 | SUPABASE_URL, URL HTTPS del proyecto. |
| 9 | SUPABASE_KEY, clave publicable sb_publishable_… |
| 11 | rates, pesos por dólar y por euro. 4000 y 4400 son ejemplos manuales. |
| 12–17 | Planes fijos por moneda. 150 y 80 puntos básicos equivalen al 1,5 % y al 0,8 %. |

Antes de operar agrega al final de CREATOR_INFO, después de origen y antes del cierre, los campos identificacion y direccion, ambos entre comillas como los demás. Usa únicamente la identificación comercial pública aplicable y dirección de notificaciones del operador. Si el operador es otra persona o empresa, modifica también el bloque operator de las dos páginas legales para distinguirlo del creador. Revisa los textos con asesoría local. Cada vendedor debe informar su razón social, identificación, contacto, condiciones, garantías y política propia, y contar con un canal de reclamaciones trazable. Completa esta información en la tienda antes de admitir operaciones vinculantes.

## 3. Ensayar sin nube

1. Deja vacías ambas constantes de Supabase. En Crear mi tienda registra un correo ficticio y una contraseña exclusiva de prueba. El modo local es una simulación, cualquiera con acceso al navegador puede modificarla.
2. En Panel configura WhatsApp comercial, envío y módulos. Guarda los cambios antes de abrir editores de productos. El cambio de moneda base convierte los importes del catálogo y del envío. El globo solo cambia la presentación y la moneda del pedido.
3. Crea un producto y un concepto. El precio se introduce en la moneda base. Usa una URL de imagen HTTPS pública. Las variantes comparten inventario. El plan Pro habilita citas y cotizaciones.
4. En Servicios selecciona un concepto, fecha y hora. Las citas duran una hora, de 08:00 a 17:00 como última hora inicial en Colombia. Ajusta js/services.js línea 50 y la política intake de supabase.sql juntos si cambias la franja.
5. Las líneas 98 y 99 de js/services.js fijan revisión al 10 % y urgencia al 20 % sobre la base. Ajusta también las etiquetas de las líneas 60 y 61. Para PDF acepta las condiciones, pulsa Descargar y elige Guardar como PDF sin encabezados del navegador. Cada envío o impresión crea una solicitud pendiente. WhatsApp prepara el mensaje y el usuario confirma el envío.
6. Los datos locales pertenecen a ese navegador y origen. La demostración sin cuenta no registra solicitudes reales. Los datos antiguos de shopd:v1 permanecen separados. No se importan automáticamente ni se sincronizan al activar Supabase. Conserva una copia antes de borrar datos locales.

## 4. Conectar Supabase

1. Abre [Supabase](https://supabase.com/dashboard), crea una cuenta y una organización Free si está disponible. Crea un proyecto nuevo, elige región y guarda la contraseña de la base en tu gestor de contraseñas.
2. Abre SQL Editor → New query. Copia íntegro [supabase.sql](supabase.sql), pulsa Run una sola vez y verifica en Table Editor las tablas shops y requests. El script está pensado para un proyecto vacío.
3. En Authentication → Providers habilita Email y confirmación por correo. En URL Configuration introduce la dirección publicada como Site URL y agrega http://localhost:8080/ y la URL publicada con barra final a Redirect URLs. Para desarrollar primero puedes usar localhost como Site URL.
4. En Connect o Settings → API Keys copia la Project URL y la clave **Publishable**. Pégalas en las líneas 8 y 9. Nunca incluyas contraseñas, service_role, sb_secret, secretos de pago ni tokens privados en GitHub o en el navegador.
5. Recarga, crea la cuenta en nube, confirma desde el correo e inicia sesión. La primera entrada crea una tienda por usuario. Recrea el catálogo de pruebas en la cuenta correcta. Copia el enlace público del panel con ?shop= y el identificador, y pruébalo en incógnito. Sin ese parámetro un visitante ve la demo.
6. Solo guarda material público en shops.data. La tabla requests guarda los datos privados de solicitudes. RLS permite al visitante crear solicitudes pendientes y únicamente al titular leerlas o borrarlas. El panel muestra las últimas 100. Si dos dispositivos editan la misma revisión, recarga y reaplica los cambios pendientes. No hay fusión automática.

## 5. Publicar una prueba

Después de editar los archivos, revisa las diferencias y sube solo cambios públicos.

```powershell
npm test
npm run build
node build.js
git diff
git add js/config.js
git commit -m "Configurar datos públicos de Shop-D"
git push origin main
```

Si no modificaste nada, omite los últimos cuatro comandos. Para incluir otras modificaciones agrega sus rutas explícitamente. El paquete de producción queda en dist. El archivo index.html de desarrollo carga base.css y el de producción usa build.css.

1. En [Netlify](https://app.netlify.com/) regístrate con GitHub. Revisa las cuotas del plan Free. Selecciona Add new project → Import an existing project → GitHub. Autoriza únicamente este repositorio y elige main.
2. Usa como raíz el repositorio. netlify.toml define el comando npm test && npm run build && node build.js y el directorio de publicación dist. Pulsa Deploy y abre la URL HTTPS.
3. Registra la URL definitiva en Supabase y prueba desde otro equipo. Para dominio propio configura Domain management y sigue las instrucciones DNS del alojamiento. El plan Pro de la demo no compra ni enruta dominios automáticamente.
4. Alternativamente usa [Vercel](https://vercel.com/) → Add New → Project → Import → Other, con el mismo comando y directorio. Hobby es para uso personal no comercial. Verifica un plan adecuado si vas a vender.

## 6. Cobros y reparto de dinero

El selector de pasarelas habilita métodos de prueba. **Ninguna cuenta ni clave por sí sola activa cobros**. El punto de integración está en [js/store.js](js/store.js) desde la línea 158 y el cálculo en [js/payments.js](js/payments.js). El neto descuenta solo la comisión Shop-D. Las tarifas reales del procesador, retenciones e impuestos pueden cambiar la liquidación.

1. **Wompi Colombia**. En [Wompi](https://wompi.co/) inicia el registro del comercio, completa la validación solicitada y entra al entorno de pruebas. Obtén credenciales sandbox y el secreto de integridad. En el servidor crea la referencia única, firma el monto COP en centavos y valida los eventos. [Guía del checkout](https://docs.wompi.co/docs/colombia/widget-checkout-web/). Confirma comercialmente si tu contrato permite reparto. En su ausencia factura la comisión por separado.
2. **Mercado Pago Colombia**. Registra el comercio en [Mercado Pago](https://www.mercadopago.com.co/), entra a Developers → Tus integraciones → Crear aplicación. Selecciona Checkout Pro, usa cuentas y credenciales de prueba distintas para comprador y vendedor. Solicita elegibilidad para [Split Payments](https://www.mercadopago.com.co/developers/es/docs/split-payments/integration-configuration/integrate-marketplace). Conecta al vendedor por OAuth en servidor y genera la preferencia con marketplace_fee en pesos, sin multiplicarla por cien.
3. **Stripe Connect**. Primero revisa [países admitidos](https://stripe.com/global). Colombia no figura como país de alta estándar en la consulta realizada. Cobrar en dólares o euros no modifica el país de constitución. Solo si tienes una entidad elegible, crea la cuenta con información real, activa el entorno de prueba, configura Connect e incorpora cada comercio elegible. Crea [destination charges](https://docs.stripe.com/connect/destination-charges) con importe y application_fee_amount en unidades menores y destino verificado. Si no eres elegible, desactiva Stripe y usa WhatsApp o integra un proveedor habilitado para tu jurisdicción.
4. Antes de cobrar, implementa una función de servidor que valide el comercio, el plan contratado, el catálogo, el inventario, la moneda, el cambio y el envío. Recalcula los importes sin confiar en el navegador. Protege altas y solicitudes contra abuso, limita frecuencia, usa idempotencia, verificación de firma de webhooks, conciliación y devoluciones. Guarda el estado de pago y el plan real fuera de las columnas editables por el vendedor. Reduce inventario transaccionalmente. El plan y la marca blanca actuales son controles de demostración. Faltan suscripciones y verificación de derechos en servidor.
5. No uses ventas reales hasta probar rechazo, cancelación, reintentos, pagos duplicados y reembolsos en sandbox. Revisa comisiones y requisitos vigentes con cada proveedor. El registro de prueba no garantiza aprobación ni procesamiento gratuito.

## 7. Lista de verificación

- [ ] npm test pasa ocho pruebas y la compilación termina. No aparece el aviso del CDN de Tailwind.
- [ ] Cambia de ES Colombia a EN US y EN EU. Recarga. Comprueba planes fijos, COP sin decimales y USD/EUR con dos.
- [ ] Crea dos dueños en Supabase. Comprueba desde dos dispositivos que los productos persisten y los pedidos de uno no aparecen en el panel del otro.
- [ ] En incógnito abre el enlace de una tienda. Prueba búsqueda, categoría, variante, límite de stock, eliminar del carrito, envío y umbral gratis.
- [ ] Para un total de 100000 COP revisa 10000000 centavos, comisión Emprendedor 1500, Pro 800, WhatsApp 0. En USD 10.99 Pro comprueba 1099 centavos, 0.09 de comisión y 10.90 netos. Consulta el detalle del pedido en Panel.
- [ ] COP ofrece Wompi y MercadoPago, USD/EUR Stripe, además de WhatsApp si está habilitado. Una pasarela desactivada debe desaparecer.
- [ ] Desactiva cada módulo y vuelve a activarlo. Edita y borra un producto y un concepto. Prueba los cuatro formularios sin aceptar y verifica que no avanzan.
- [ ] Solicita dos veces la misma cita. La segunda debe fallar. Elimina la primera y verifica que se libera el horario.
- [ ] Con base 100000, revisión y urgencia, espera 130000. Guarda el PDF y revisa total, notas, referencia, datos de negocio y créditos. Activa marca blanca y repite.
- [ ] Verifica diseños móvil y escritorio, enlaces legales, identidad del operador, canales de reclamos y que los mensajes abren el número correcto. Revisa la consola del navegador.
- [ ] Completa y audita el backend de pagos y la gestión de planes antes de ofrecer cobros o suscripciones.

Referencias legales de consulta · [Ley 1581](https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=49981), [Ley 1480](https://cancilleria.gov.co/sites/default/files/Normograma/docs/ley_1480_2011.htm) y [Ley 2439](https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=257116).

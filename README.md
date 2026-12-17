# ShopiDa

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

## 2. Actualizar la instalación existente

La URL de Supabase y la clave publicable del proyecto se conservan en js/config.js, líneas 8 y 9. Nunca publiques la clave secreta. Los cambios locales apuntan a la misma base si usas esa configuración.

1. Comprueba que tu cuenta de ShopiDa figure como confirmada en Supabase → Authentication → Users. Usa el correo de tu cuenta de la aplicación, que puede ser diferente al correo de acceso al panel de Supabase.
2. En js/config.js la línea 10 toma el correo de la línea 3. Para separar soporte y administración asigna a SUPERADMIN_EMAIL un correo literal entre comillas. En [supabase-update.sql](supabase-update.sql), línea 12, debe constar el mismo correo. La configuración del navegador únicamente controla la visibilidad del panel.
3. Haz una copia de seguridad. En SQL Editor → New query pega únicamente supabase-update.sql y pulsa Run. En un proyecto nuevo vacío se ejecuta primero supabase.sql. No repitas supabase.sql sobre una instalación existente.
4. El script asocia el UUID de la cuenta confirmada con el correo, protege plan, dominio, estado y marca blanca, y conserva los registros y enlaces anteriores. Si aún no existe la cuenta confirmada, el panel queda cerrado. Confirma el correo y vuelve a ejecutar la actualización. Cambiar el operador reemplaza al anterior.
5. Cierra sesión, vuelve a entrar y visita [Super Admin](https://shopida.netlify.app/#superadmin). Usa otra cuenta para verificar que carece de acceso. El editor guarda los cambios en platform_settings. Son datos públicos de configuración. Mantén allí solo información apta para publicar. Al recargar se aplican en las otras sesiones.
6. Comprueba que cada plan previo corresponde a lo contratado. El sistema anterior permitía al dueño seleccionarlo. Los planes de registros nuevos empiezan como Emprendedor hasta que el operador valide la solicitud Pro. Los importes anuales equivalen a doce mensualidades. Las promociones y los días de prueba son condiciones comerciales configurables, sin facturación automática ni vencimientos programados.

## 3. Configurar una tienda

- En Crear mi tienda selecciona el tipo, inventario, plan, periodo y nombre. El enlace puede recibir un sufijo si ya existe. Una cuenta conserva su tienda al volver a iniciar sesión. Las tiendas migradas tienen un sufijo derivado del identificador para evitar duplicados.
- Usa Panel para editar los textos, diseño y tarifas. Guarda antes de entrar a editar productos. Las imágenes deben usar HTTPS. Con inventario desactivado se admiten pedidos sin controlar el stock. La reserva y el descuento transaccional de existencias necesitan un backend de pagos.
- En zonas escribe una por línea, por ejemplo `Centro | 5000`. La zona Local usa la tarifa predeterminada. El umbral gratis exime el envío, no el recargo contraentrega. Las ventas contraentrega no generan comisión en línea.
- En Pro el cotizador utiliza productos de la tienda. Puedes pasar del carrito al cotizador o ingresar las cantidades directamente. Guardar como PDF abre el diálogo de impresión. Desactiva encabezados y pies de página del navegador. Los conceptos del panel son servicios para las citas. El horario de inicio es de 08:00 a 17:00 en Colombia.
- Los pedidos y cotizaciones son solicitudes pendientes. WhatsApp abre el mensaje y el visitante lo envía. El enlace con `?tienda=` abre la tienda. También se conserva `?shop=`. Con configuración local vacía se simula el flujo dentro de un navegador, sin permisos de superadministrador.

## 4. Dominios y publicación

1. En el panel Pro solicita el dominio. La solicitud es informativa. Para cada dominio, comprueba la titularidad con el comercio y valida los registros DNS con el proveedor. En Netlify → Domain management añade el dominio, completa la verificación y espera el certificado HTTPS.
2. Solo después de validarlo, guarda el dominio sin protocolo ni ruta en Super Admin. Una solicitud del cliente no activa el enrutamiento por sí misma.
3. Para subdominios, el código reconoce el slug en *.shopida.com. Hace falta tener el dominio y configurar DNS, certificados y alojamiento compatibles con comodines. _redirects gestiona rutas de la aplicación, no configura DNS.
4. Netlify utiliza main y las instrucciones de netlify.toml. Para generar el sitio en dist ejecuta npm test, npm run build y node build.js en ese orden.
5. Completa la identificación legal pública del operador y los canales de atención de cada vendedor antes de admitir operaciones vinculantes. Los textos deben revisarse con asesoría local.

## 5. Cobros y reparto de dinero

El selector de pasarelas habilita métodos de prueba. **Ninguna cuenta ni clave por sí sola activa cobros**. El punto de integración está en [js/store.js](js/store.js) en el envío del formulario de compra y el cálculo en [js/payments.js](js/payments.js). El neto descuenta solo la comisión ShopiDa. Las tarifas reales del procesador, retenciones e impuestos pueden cambiar la liquidación.

1. **Wompi Colombia**. En [Wompi](https://wompi.co/) inicia el registro del comercio, completa la validación solicitada y entra al entorno de pruebas. Obtén credenciales sandbox y el secreto de integridad. En el servidor crea la referencia única, firma el monto COP en centavos y valida los eventos. [Guía del checkout](https://docs.wompi.co/docs/colombia/widget-checkout-web/). Confirma comercialmente si tu contrato permite reparto. En su ausencia factura la comisión por separado.
2. **Mercado Pago Colombia**. Registra el comercio en [Mercado Pago](https://www.mercadopago.com.co/), entra a Developers → Tus integraciones → Crear aplicación. Selecciona Checkout Pro, usa cuentas y credenciales de prueba distintas para comprador y vendedor. Solicita elegibilidad para [Split Payments](https://www.mercadopago.com.co/developers/es/docs/split-payments/integration-configuration/integrate-marketplace). Conecta al vendedor por OAuth en servidor y genera la preferencia con marketplace_fee en pesos, sin multiplicarla por cien.
3. **Stripe Connect**. Primero revisa [países admitidos](https://stripe.com/global). Colombia no figura como país de alta estándar en la consulta realizada. Cobrar en dólares o euros no modifica el país de constitución. Solo si tienes una entidad elegible, crea la cuenta con información real, activa el entorno de prueba, configura Connect e incorpora cada comercio elegible. Crea [destination charges](https://docs.stripe.com/connect/destination-charges) con importe y application_fee_amount en unidades menores y destino verificado. Si no eres elegible, desactiva Stripe y usa WhatsApp o integra un proveedor habilitado para tu jurisdicción.
4. Antes de cobrar, implementa una función de servidor que valide el comercio, el plan contratado, el catálogo, el inventario, la moneda, el cambio y el envío. Recalcula los importes sin confiar en el navegador. Protege altas y solicitudes contra abuso, limita frecuencia, usa idempotencia, verificación de firma de webhooks, conciliación y devoluciones. Guarda el estado de pago y el plan real fuera de las columnas editables por el vendedor. Reduce inventario transaccionalmente. La activación de planes y marca blanca la gestiona el operador con RLS. Faltan suscripciones y verificación de derechos en servidor.
5. No uses ventas reales hasta probar rechazo, cancelación, reintentos, pagos duplicados y reembolsos en sandbox. Revisa comisiones y requisitos vigentes con cada proveedor. El registro de prueba no garantiza aprobación ni procesamiento gratuito.

## 6. Lista de verificación

- [ ] npm test pasa doce pruebas y la compilación termina. No aparece el aviso del CDN de Tailwind.
- [ ] Cambia de ES Colombia a EN US y EN EU. Recarga. Comprueba planes fijos, COP sin decimales y USD/EUR con dos.
- [ ] Crea dos dueños en Supabase. Comprueba desde dos dispositivos que los productos persisten y los pedidos de uno no aparecen en el panel del otro.
- [ ] En incógnito abre el enlace de una tienda. Prueba búsqueda, categoría, variante, límite de stock, eliminar del carrito, envío y umbral gratis.
- [ ] Para un total de 100000 COP revisa 10000000 centavos, comisión Emprendedor 1500, Pro 800, WhatsApp 0. En USD 10.99 Pro comprueba 1099 centavos, 0.09 de comisión y 10.90 netos. Consulta el detalle del pedido en Panel.
- [ ] COP ofrece Wompi y MercadoPago, USD/EUR Stripe, además de WhatsApp si está habilitado. Una pasarela desactivada debe desaparecer.
- [ ] Desactiva cada módulo y vuelve a activarlo. Edita y borra un producto y un concepto. Prueba los cuatro formularios sin aceptar y verifica que no avanzan.
- [ ] Solicita dos veces la misma cita. La segunda debe fallar. Elimina la primera y verifica que se libera el horario.
- [ ] Con dos unidades de 40000, zona 5000, recargo 3000 y umbral gratis de 100000, espera 88000 COP. Guarda el PDF y revisa total, notas, referencia, datos de negocio y créditos. Activa marca blanca en Super Admin y repite.
- [ ] Verifica diseños móvil y escritorio, enlaces legales, identidad del operador, canales de reclamos y que los mensajes abren el número correcto. Revisa la consola del navegador.
- [ ] Completa y audita el backend de pagos y la gestión de planes antes de ofrecer cobros o suscripciones.

Referencias legales de consulta · [Ley 1581](https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=49981), [Ley 1480](https://cancilleria.gov.co/sites/default/files/Normograma/docs/ley_1480_2011.htm) y [Ley 2439](https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=257116).

# Atempo

Atempo es un prototipo académico para gestionar pedidos de emprendimientos. El cliente crea pedidos desde un catálogo y reporta comprobantes. El propietario programa la entrega, revisa los comprobantes y registra los cambios de estado. El empleado consulta los pedidos por entregar.

El prototipo usa HTML, CSS y JavaScript. Apache de XAMPP sirve los archivos estáticos. Bootstrap 5 se carga desde jsDelivr.

## Ejecutar con XAMPP

1. Abre PowerShell y clona el repositorio en `htdocs`. Si ya tienes una copia de Atempo, usa esa carpeta. Ejecuta la prueba desde la revisión que contiene este avance.

   ```powershell
   Set-Location C:\xampp\htdocs
   git clone https://github.com/jnsandoval/Atempo.git
   ```

2. Abre el panel de control de XAMPP e inicia **Apache**. Para esta demostración basta ese servicio.
3. Abre [http://localhost/Atempo/index.html](http://localhost/Atempo/index.html) en un navegador moderno. Si configuraste Apache en otro puerto, inclúyelo en la URL. Mantén el mismo navegador, perfil, host y puerto durante la prueba para que los roles consulten los mismos datos.

El registro y la creación de pedidos generan identificadores con `crypto.randomUUID()`, disponible en contextos seguros como `localhost`. La hoja de estilos de Bootstrap requiere acceso al CDN. [MDN sobre `crypto.randomUUID()`](https://developer.mozilla.org/en-US/docs/Web/API/Crypto/randomUUID)

### Cuentas de demostración

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Cliente | `cliente@atempo.test` | `AtempoDemo2026` |
| Propietario | `propietario@atempo.test` | `AtempoDemo2026` |
| Empleado | `empleado@atempo.test` | `AtempoDemo2026` |

El propietario y el empleado de demostración están vinculados a **Dulces ESPE** (`EM-001`). Desde **Crear una cuenta gratis** puedes registrar un cliente o un propietario. La contraseña debe tener al menos ocho caracteres e incluir una mayúscula, una minúscula, un número y un símbolo. Los propietarios registrados desde el formulario quedan sin emprendimiento asignado.

## Alcance y estructura

| Archivos | Qué puedes probar |
| --- | --- |
| `index.html`, `registro.html` | Crear una cuenta, iniciar sesión con cualquiera de los tres roles y llegar a su pantalla inicial. |
| `cliente-catalogo.html` | Elegir cantidades, consultar el total y el anticipo mínimo, y seleccionar entrega a domicilio o retiro en el local antes de confirmar. |
| `cliente-pedidos.html`, `cliente-detalle.html` | Consultar el estado, la fecha prevista, el anticipo mínimo, los abonos y el saldo. El detalle muestra cómo se recibe el pedido y permite reportar un abono si el pedido está activo, tiene saldo y cuenta con datos bancarios completos. |
| `empleado-pedidos.html` | Consultar, en modo de solo lectura, el identificador, estado y fecha prevista de los pedidos `pendiente`, `en_preparacion` o `listo` de su emprendimiento. Los pedidos con fecha se ordenan primero, de la más próxima a la más lejana. |
| `admin-resumen.html`, `admin-pedidos.html`, `admin-gestionar.html` | Consultar los pedidos y cobros del emprendimiento. En cada ficha puedes consultar la modalidad de entrega, guardar la fecha, verificar el importe reportado con un clic, cambiar el estado y consultar el historial. |
| `admin-catalogo.html` | Crear y editar productos del emprendimiento con un precio y un anticipo mínimo por unidad. |
| `admin-negocio.html` | Consultar qué opciones siguen pendientes en la configuración del negocio. |
| `css/styles.css` | Estilos compartidos para la navegación, tarjetas, estados y foco del teclado. |
| `js/datos-demo.js`, `js/app.js` | Cuentas, negocio y productos ficticios. Lógica de registro, sesión, pedidos y comprobantes para los tres roles. |
| `js/accesibilidad.js` | Enlace directo al contenido, botón para mostrar u ocultar contraseñas y panel **Tamaño y vista**. |

Las plantillas y los datos de demostración referencian archivos de `img/imagen1.png` a `img/imagen7.png`. Esos archivos faltan en el repositorio. El prototipo oculta las imágenes cuya carga falla.

## Probar un pedido y su primer abono

1. Abre un perfil de navegador de prueba. Entra como propietario y abre **Catálogo**. Usa **Editar** para confirmar estos precios y mínimos por unidad.

   | Producto | Precio unitario | Anticipo mínimo |
   | --- | --- | --- |
   | Caja de brownies | USD 12,50 | USD 4,00 |
   | Caja de galletas | USD 15,00 | USD 7,00 |

2. Sal e inicia sesión como cliente. Elige dos cajas de brownies y una de galletas. En móvil puedes usar **Ir al resumen del pedido**. Verifica el total de **USD 40,00** y el mínimo de **USD 15,00**. Selecciona **Entrega a domicilio** e ingresa una dirección ficticia con una referencia opcional, o selecciona **Retiro en el local**. Pulsa **Confirmar pedido** y anota su identificador `AT-…`.
3. En el detalle, revisa los datos bancarios de demostración. En **Reportar abono**, introduce **USD 20,00** y un comprobante ficticio como `000201`. Pulsa **Reportar comprobante**. El número debe conservar sus ceros y el estado debe ser **Pendiente de verificación**. El saldo debe seguir en **USD 40,00**. Un primer abono inferior al mínimo y un número duplicado muestran el error junto al campo correspondiente.
4. Sal e inicia sesión como propietario. En **Pedidos**, abre **Ver detalle** para ese identificador. Compara el número y el monto reportado y pulsa **Verificar abono**. Comprueba el estado **Verificado**, el saldo de **USD 20,00** y que se habilite **Pasar a En preparación**. Guarda la fecha de entrega y cambia el estado a **En preparación**.
5. Sal e inicia sesión como empleado. En **Pedidos por entregar**, busca el mismo identificador y comprueba que se muestren **En preparación** y la fecha prevista.
6. Vuelve a entrar como cliente y abre el pedido desde **Mis pedidos**. Comprueba que el estado y la fecha coincidan y que el **Saldo pendiente** sea **USD 20,00**. Desde esa sesión, intenta abrir `admin-pedidos.html`. Atempo debe llevarte a la pantalla de acceso.

Para probar las dos modalidades, intenta confirmar un pedido a domicilio con la dirección vacía. Atempo debe marcar el campo y mantener abierto el catálogo. Completa la dirección, confirma y recarga el detalle. Crea un segundo pedido, cambia de domicilio a **Retiro en el local** y comprueba que los campos se oculten. Abre ambos pedidos como propietario y recarga sus fichas para verificar la modalidad guardada. Los pedidos anteriores muestran **Modalidad por definir**.

En **Nuevo producto**, el anticipo por unidad debe ser positivo y puede llegar hasta el precio unitario. Si editas el mínimo de los brownies a **USD 5,00**, el siguiente pedido con la misma selección tendrá un mínimo de **USD 17,00**. El pedido anterior conserva sus **USD 15,00**.

El mínimo del pedido suma el anticipo unitario multiplicado por la cantidad de cada producto. Si hay productos sin mínimo propio, Atempo añade el mínimo del emprendimiento una sola vez, con tope en el subtotal de esos productos. En Dulces ESPE ese mínimo es de **USD 15,00**.

Hasta que exista un abono verificado, cada reporte debe cubrir el mínimo guardado en el pedido. Después se admiten montos positivos hasta el saldo vigente. Para probar un rechazo, reporta un segundo comprobante por **USD 5,00** y márcalo **No verificado** como propietario. El saldo sigue en **USD 20,00**. Los comprobantes antiguos sin monto reportado permiten la verificación con importe manual.

## Completar la entrega y probar una cancelación

1. Continúa con el pedido **En preparación**, de **USD 40,00** y con un abono verificado de **USD 20,00**. En la ficha del propietario, selecciona **Pasar a Listo**.
2. Intenta **Marcar como Entregado**. Atempo debe bloquear el cambio e indicar que aún quedan **USD 20,00** por pagar.
3. Como cliente, reporta los **USD 20,00** restantes y verifica el nuevo comprobante como propietario. Con el saldo en **USD 0,00**, marca **El cliente confirmó la recepción del pedido** y guarda la entrega. Tras recargar, el cliente y el propietario deben ver **Entregado** y el empleado debe dejar de ver ese pedido.
4. En la ficha de otro pedido activo, selecciona **Registrar cancelación solicitada por el cliente**. Verifica que figure **Cancelado** para el propietario y el cliente, que se conserve el historial y cualquier abono, y que el pedido salga de la vista del empleado.

Cada cambio de estado queda en el historial del pedido con su fecha. **Entregado** y **Cancelado** cierran el flujo de estados.

## Datos de la demostración

- **`localStorage`** guarda las cuentas registradas, los pedidos y los comprobantes con las claves `atempo.cuenta.*`, `atempo.pedido.*` y `atempo.comprobante.*`. El propietario y el cliente comparten `atempo.productos`. El precio y el anticipo unitario se guardan en centavos. El detalle del cliente y la vista del empleado consultan `atempo.emprendimiento.<id>` cuando existe y usan los datos de demostración como respaldo.
- Cada pedido nuevo guarda `entrega.modalidad` como `domicilio` o `retiro`. En domicilio, guarda también la dirección y la referencia si se ingresó. En retiro, el registro de entrega contiene solo la modalidad. La elección se registra sin recargo.
- **`sessionStorage`** guarda el usuario, rol y negocio de la sesión en `atempo.sesion`. La sesión se conserva al recargar la pestaña. **Salir** la elimina para los tres roles. Las cinco pantallas administrativas comprueban el rol de propietario y limitan la consulta de pedidos al emprendimiento de la sesión.
- El panel **Tamaño y vista** guarda las preferencias de lectura en `localStorage`, bajo `atempo.accesibilidad`.
- Los registros son locales al navegador y al origen. Para empezar una prueba limpia, usa un perfil de navegador separado. El prototipo guarda contraseñas de prueba en texto plano y aplica los controles de rol en el navegador. Usa exclusivamente cuentas y comprobantes ficticios.

## Mejoras de usabilidad

- La navegación del cliente usa una tienda, una lista y una salida para acompañar **Catálogo**, **Mis pedidos** y **Salir**. Las etiquetas y la indicación de la sección activa siguen visibles.
- En el catálogo, un icono de lista señala el acceso al resumen en pantallas estrechas. El resumen explica cuándo se puede confirmar el pedido.
- Los detalles agrupan total, anticipo, abonos y saldo. Cada comprobante muestra su número, monto y estado en una tarjeta. La ficha del propietario reúne las acciones de verificación en la misma tarjeta.
- En **Mis pedidos**, **Pedidos**, **Pedidos por entregar** y los detalles se usa el mismo calendario para ubicar la fecha prevista. Las flechas ayudan a abrir una ficha y volver a la lista.
- En los detalles de cliente y propietario, los iconos acompañan los textos **Pendiente de verificación**, **Verificado** y **No verificado**. En **Gestionar pedido**, los mismos símbolos refuerzan las acciones de verificar o señalar una discrepancia. Un reloj identifica el historial de estados.
- En acceso y registro, el ojo cambia con las etiquetas **Mostrar** y **Ocultar** para indicar qué hará el botón. El panel **Tamaño y vista** se identifica con un icono de ajustes.
- Los formularios ubican los errores junto al campo correspondiente y muestran el resultado de reportar, verificar, guardar o cambiar el estado. En pantallas estrechas, el desplazamiento deja visible el control enfocado por encima de la barra inferior. Los estados se identifican por su texto.
- **Negocio** indica que la configuración bancaria y de empleados está pendiente.

Bootstrap Icons 1.13.1 se carga desde jsDelivr mediante una importación en `css/styles.css`. El navegador descarga la hoja de estilos y la fuente de iconos. Las acciones y los estados conservan sus etiquetas de texto.

## Mejoras pendientes

- Guardar los datos bancarios, vincular empleados desde **Negocio** y mostrar los productos del pedido en el detalle del cliente.
- Incorporar la carga de imágenes del catálogo y de fotos de comprobantes. Añadir al repositorio las imágenes de demostración.
- Probar el recorrido con lectores de pantalla y en dispositivos móviles físicos.

## Créditos

El historial del repositorio registra contribuciones de **Jostyn Sandoval** y **Edison Rodriguez**.

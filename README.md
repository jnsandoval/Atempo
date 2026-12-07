# Atempo

Atempo es un prototipo académico para gestionar pedidos de emprendimientos. El cliente crea pedidos desde un catálogo y reporta comprobantes. El propietario programa la entrega, revisa los comprobantes y registra los cambios de estado. El empleado consulta los pedidos por entregar.

El prototipo usa HTML, CSS y JavaScript. Apache de XAMPP sirve los archivos estáticos. Bootstrap 5 se carga desde jsDelivr.

## Ejecutar con XAMPP

1. Abre PowerShell y clona la rama `main` del repositorio en `htdocs`. Si ya tienes una copia de Atempo, usa esa carpeta.

   ```powershell
   Set-Location C:\xampp\htdocs
   git clone --branch main https://github.com/jnsandoval/Atempo.git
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

El propietario y el empleado de demostración están vinculados a **Dulces ESPE** (`EM-001`). Desde **Crear cuenta** también puedes registrar un cliente o un propietario con una contraseña de al menos ocho caracteres. Los propietarios registrados desde el formulario quedan sin emprendimiento asignado.

## Alcance y estructura

| Archivos | Qué puedes probar |
| --- | --- |
| `index.html`, `registro.html` | Crear una cuenta, iniciar sesión con cualquiera de los tres roles y llegar a su pantalla inicial. |
| `cliente-catalogo.html` | Elegir cantidades, ver el total y el anticipo mínimo, y abrir el detalle del nuevo pedido al confirmar. |
| `cliente-pedidos.html`, `cliente-detalle.html` | Consultar el estado, la fecha prevista, el anticipo mínimo, los abonos y el saldo. Con un pedido activo, saldo pendiente y datos bancarios completos, el detalle permite reportar el monto transferido y el número de comprobante. |
| `empleado-pedidos.html` | Consultar, en modo de solo lectura, el identificador, estado y fecha prevista de los pedidos `pendiente`, `en_preparacion` o `listo` de su emprendimiento. Los pedidos con fecha se ordenan primero, de la más próxima a la más lejana. |
| `admin-resumen.html`, `admin-pedidos.html`, `admin-gestionar.html` | Consultar los pedidos y cobros del emprendimiento. En cada ficha puedes guardar la fecha, verificar el importe reportado con un clic, cambiar el estado y consultar el historial. |
| `admin-catalogo.html` | Crear y editar productos del emprendimiento con un precio y un anticipo mínimo por unidad. |
| `admin-negocio.html` | Recorrer la maqueta de datos bancarios y vinculación de empleados con una sesión de propietario. |
| `css/styles.css` | Estilos compartidos para la navegación, tarjetas, estados y foco del teclado. |
| `js/datos-demo.js`, `js/app.js` | Cuentas, negocio y productos ficticios. Lógica de registro, sesión, pedidos y comprobantes para los tres roles. |

El catálogo referencia `img/brownies.jpg` e `img/galletas.jpg`. Esos archivos faltan en el repositorio y el catálogo retira la imagen si su carga falla.

## Probar el recorrido de dos pedidos

1. Entra como cliente y confirma un pedido de una caja de brownies por **USD 12,50**. Desde **Mis pedidos**, selecciona **Nuevo pedido** y confirma dos cajas de galletas por **USD 30,00**. Anota los dos identificadores `AT-…`.
2. Desde el detalle, vuelve a **Mis pedidos**, selecciona **Salir** e inicia sesión como propietario. En **Pedidos**, abre cada enlace **Ver detalle** y verifica el identificador, los productos y el total. Ambos figuran como **Pendiente**. Con el catálogo de demostración, el pedido de brownies tiene un anticipo mínimo de **USD 4,00** y el de galletas, de **USD 14,00**. En un perfil sin pedidos anteriores, el resumen muestra **2 pedidos** pendientes y **USD 42,50** por cobrar.
3. Sal de la sesión del propietario y entra como empleado. Busca los mismos identificadores en **Pedidos por entregar**. El empleado ve solo los pedidos activos de su emprendimiento.
4. Vuelve a entrar como cliente e intenta abrir `admin-pedidos.html` desde el mismo origen. Atempo te devuelve a la pantalla de acceso. Un propietario sin emprendimiento asignado recibe un aviso al abrir el módulo administrativo.

## Configurar el anticipo por producto

1. Como propietario, abre **Catálogo**. Selecciona **Editar** junto a la caja de brownies y guarda un precio de **USD 12,50** y un anticipo de **USD 4,00**. Repite con la caja de galletas a **USD 15,00** y un anticipo de **USD 7,00**. Para crear otro producto, completa el formulario **Nuevo producto**. El anticipo por unidad es obligatorio, debe ser positivo y puede llegar hasta el precio unitario.
2. Como cliente, pide dos cajas de brownies y una de galletas. El total debe ser **USD 40,00** y el anticipo, **USD 15,00**. Confirma y comprueba el mínimo en el detalle de ambos roles.
3. Edita el anticipo de los brownies a **USD 5,00** y repite el pedido. El mínimo del pedido nuevo debe ser **USD 17,00**. El pedido anterior conserva su mínimo de **USD 15,00**.

El mínimo del pedido suma el anticipo unitario multiplicado por la cantidad de cada producto. Si hay productos antiguos sin mínimo propio, Atempo añade el mínimo anterior del emprendimiento una sola vez, con tope en el subtotal de esos productos. En Dulces ESPE ese mínimo es de **USD 15,00**.

## Reportar y verificar el primer abono

1. Con los anticipos de demostración de **USD 4,00** por caja de brownies y **USD 7,00** por caja de galletas, pide dos cajas de brownies y una de galletas. Al confirmar, el detalle debe abrirse con el total de **USD 40,00**, el mínimo de **USD 15,00** y los datos bancarios de demostración.
2. Intenta reportar **USD 10,00** y comprueba el rechazo por quedar bajo el mínimo. Reporta **USD 20,00** con un número ficticio como `000201`. El comprobante debe mostrar ese número y quedar **Pendiente de verificación**, con saldo de **USD 40,00**. Intenta repetir ese número para comprobar que Atempo lo rechaza.
3. Como propietario, abre el pedido y compara el número y el monto reportado. Pulsa **Verificar abono**. El saldo debe bajar a **USD 20,00** para ambos roles al volver a abrir el detalle, y debe habilitarse **Pasar a En preparación**. Guarda la fecha de entrega desde su propio formulario.
4. Como cliente, reporta un segundo comprobante por **USD 5,00** con otro número. Márcalo **No verificado** desde la ficha del propietario. El saldo debe seguir en **USD 20,00**.

Hasta que exista un abono verificado, cada reporte debe cubrir el mínimo guardado en el pedido. Después se admiten montos positivos hasta el saldo vigente. Un comprobante pendiente o marcado como **No verificado** no reduce el saldo. Los pedidos anteriores conservan el anticipo que tenían guardado y los comprobantes antiguos sin monto reportado conservan la verificación con importe manual.

## Completar la entrega y probar una cancelación

1. Continúa con el pedido de **USD 40,00** y el abono verificado de **USD 20,00**. En la ficha del propietario, selecciona **Pasar a En preparación** y luego **Pasar a Listo**.
2. Intenta **Marcar como Entregado**. Atempo debe bloquear el cambio e indicar que aún quedan **USD 20,00** por pagar.
3. Como cliente, reporta los **USD 20,00** restantes y verifica el nuevo comprobante como propietario. Con el saldo en **USD 0,00**, marca **El cliente confirmó la recepción del pedido** y guarda la entrega. Tras recargar, el cliente y el propietario deben ver **Entregado** y el empleado debe dejar de ver ese pedido.
4. En la ficha de otro pedido activo, selecciona **Registrar cancelación solicitada por el cliente**. Verifica que figure **Cancelado** para el propietario y el cliente, que se conserve el historial y cualquier abono, y que el pedido salga de la vista del empleado.

Cada cambio de estado queda en el historial del pedido con su fecha. **Entregado** y **Cancelado** cierran el flujo de estados.

## Datos de la demostración

- **`localStorage`** guarda las cuentas registradas, los pedidos y los comprobantes con las claves `atempo.cuenta.*`, `atempo.pedido.*` y `atempo.comprobante.*`. El propietario y el cliente comparten `atempo.productos`. El precio y el anticipo unitario se guardan en centavos. El detalle del cliente y la vista del empleado consultan `atempo.emprendimiento.<id>` cuando existe y usan los datos de demostración como respaldo.
- **`sessionStorage`** guarda el usuario, rol y negocio de la sesión en `atempo.sesion`. La sesión se conserva al recargar la pestaña. **Salir** la elimina para los tres roles. Las cinco pantallas administrativas comprueban el rol de propietario y limitan la consulta de pedidos al emprendimiento de la sesión.
- Los registros son locales al navegador y al origen. Para empezar una prueba limpia, usa un perfil de navegador separado. El prototipo guarda contraseñas de prueba en texto plano y aplica los controles de rol en el navegador. Usa exclusivamente cuentas y comprobantes ficticios.

## Mejoras pendientes

- Guardar los datos bancarios, vincular empleados desde **Negocio** y mostrar los productos en el detalle del cliente. Incorporar la carga de imágenes del catálogo y probar el recorrido con teclado, lector de pantalla y móvil.
- Incorporar la carga de fotos de comprobantes.

## Créditos

El historial del repositorio registra contribuciones de **Jostyn Sandoval** y **Edison Rodriguez**.

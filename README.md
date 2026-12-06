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
| `cliente-catalogo.html` | Elegir cantidades en el catálogo de Dulces ESPE, ver el total y confirmar un pedido. |
| `cliente-pedidos.html`, `cliente-detalle.html` | Consultar los pedidos de la cuenta, estado, fecha prevista y saldo. El detalle muestra el anticipo y los abonos. El formulario de comprobantes se habilita cuando el pedido está activo, tiene saldo, tiene un anticipo positivo y el negocio tiene datos bancarios completos. |
| `empleado-pedidos.html` | Consultar, en modo de solo lectura, el identificador, estado y fecha prevista de los pedidos `pendiente`, `en_preparacion` o `listo` de su emprendimiento. Los pedidos con fecha se ordenan primero, de la más próxima a la más lejana. |
| `admin-resumen.html`, `admin-pedidos.html`, `admin-gestionar.html` | Consultar los pedidos y cobros del emprendimiento. En cada ficha puedes guardar la fecha y el anticipo, revisar comprobantes, cambiar el estado y consultar el historial. |
| `admin-catalogo.html`, `admin-negocio.html` | Recorrer los formularios de maqueta de catálogo, datos bancarios y vinculación de empleados con una sesión de propietario. |
| `css/styles.css` | Estilos compartidos para la navegación, tarjetas, estados y foco del teclado. |
| `js/datos-demo.js`, `js/app.js` | Cuentas, negocio y productos ficticios. Lógica de registro, sesión, pedidos y comprobantes para los tres roles. |

El catálogo referencia `img/brownies.jpg` e `img/galletas.jpg`. Esos archivos faltan en el repositorio y el catálogo retira la imagen si su carga falla.

## Probar el recorrido de dos pedidos

1. Entra como cliente y confirma un pedido de una caja de brownies por **USD 12,50**. Desde **Mis pedidos**, selecciona **Nuevo pedido** y confirma dos cajas de galletas por **USD 30,00**. Anota los dos identificadores `AT-…`.
2. Selecciona **Salir** e inicia sesión como propietario. En **Pedidos**, abre cada enlace **Ver detalle** y verifica que el identificador, los productos y el total correspondan. Ambos pedidos deben aparecer como **Pendiente**, con entrega y anticipo **Por definir**. Si partes de un perfil sin pedidos, el resumen debe mostrar **2 pedidos** pendientes, **USD 0,00** de abonos y **USD 42,50** de saldo por cobrar.
3. Sal de la sesión del propietario y entra como empleado. Busca los mismos identificadores en **Pedidos por entregar**. El empleado ve solo los pedidos activos de su emprendimiento.
4. Vuelve a entrar como cliente e intenta abrir `admin-pedidos.html` desde el mismo origen. Atempo te devuelve a la pantalla de acceso. Un propietario sin emprendimiento asignado recibe un aviso al abrir el módulo administrativo.

## Guardar la entrega y verificar un comprobante

1. Entra como cliente y crea un pedido con dos cajas de brownies y una de galletas. El total debe ser **USD 40,00**. Anota el identificador del pedido.
2. Sal y entra como propietario. En **Pedidos**, abre esa ficha. Indica una fecha de entrega y un anticipo de **USD 15,00**, y guarda. La fecha debe ser válida y el anticipo positivo y de hasta el total del pedido. Recarga la ficha para comprobar los valores.
3. Como cliente, abre el detalle del mismo pedido y comprueba la fecha y el anticipo. Ingresa un número de comprobante ficticio. Después de reportarlo, debe figurar **Pendiente de verificación** y el saldo debe seguir en **USD 40,00**. El empleado puede comprobar la fecha en **Pedidos por entregar**.
4. Vuelve a la ficha del propietario, ingresa **USD 15,00** como importe verificado y confirma el abono. Tras recargar, el comprobante debe figurar **Verificado** y el saldo debe ser **USD 25,00** para ambos roles.

La revisión guarda la decisión en el comprobante original y cada comprobante se revisa una vez. El saldo solo descuenta los importes confirmados de comprobantes verificados. Los comprobantes pendientes y los marcados como **No verificado** no descuentan del saldo.

## Completar la entrega y probar una cancelación

1. Continúa con el pedido de **USD 40,00** y el anticipo verificado de **USD 15,00**. En la ficha del propietario, selecciona **Pasar a En preparación** y luego **Pasar a Listo**. Para iniciar la preparación, los abonos verificados deben cubrir el anticipo.
2. Intenta **Marcar como Entregado**. Atempo debe bloquear el cambio e indicar que aún quedan **USD 25,00** por pagar.
3. Como cliente, reporta otro comprobante. Como propietario, verifica los **USD 25,00** restantes. Con el saldo en **USD 0,00**, marca **El cliente confirmó la recepción del pedido** y guarda la entrega. Tras recargar, el cliente y el propietario deben ver **Entregado** y el empleado debe dejar de ver ese pedido.
4. En la ficha de otro pedido activo, selecciona **Registrar cancelación solicitada por el cliente**. Verifica que figure **Cancelado** para el propietario y el cliente, que se conserve el historial y cualquier abono, y que el pedido salga de la vista del empleado.

Cada cambio de estado queda en el historial del pedido con su fecha. **Entregado** y **Cancelado** cierran el flujo de estados.

La prueba en Brave con Apache de XAMPP confirmó este recorrido. El segundo pedido, de **USD 12,50**, conservó su abono verificado de **USD 5,00** al cancelarse. Tras recargar, ambos pedidos conservaron su estado final y quedaron fuera de la lista del empleado.

## Datos de la demostración

- **`localStorage`** guarda las cuentas registradas, los pedidos y los comprobantes con las claves `atempo.cuenta.*`, `atempo.pedido.*` y `atempo.comprobante.*`. El catálogo admite datos en `atempo.productos`. El detalle del cliente y la vista del empleado consultan `atempo.emprendimiento.<id>` cuando existe y usan los datos de demostración como respaldo.
- **`sessionStorage`** guarda el usuario, rol y negocio de la sesión en `atempo.sesion`. La sesión se conserva al recargar la pestaña. **Salir** la elimina para los tres roles. Las cinco pantallas administrativas comprueban el rol de propietario y limitan la consulta de pedidos al emprendimiento de la sesión.
- Los registros son locales al navegador y al origen. Para empezar una prueba limpia, usa un perfil de navegador separado. El prototipo guarda contraseñas de prueba en texto plano y aplica los controles de rol en el navegador. Usa exclusivamente cuentas y comprobantes ficticios.

## Mejoras pendientes

- Guardar el catálogo y los datos bancarios, vincular empleados desde **Negocio** y mostrar los productos en el detalle del cliente. Incorporar las imágenes y probar el recorrido con teclado, lector de pantalla y móvil.

## Créditos

El historial del repositorio registra contribuciones de **Jostyn Sandoval** y **Edison Rodriguez**.

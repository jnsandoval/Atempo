const prefijoCuentas = "atempo.cuenta.";
const prefijoPedidos = "atempo.pedido.";
const prefijoComprobantes = "atempo.comprobante.";
const claveSesionAtempo = "atempo.sesion";
const claveProductosAtempo = "atempo.productos";
const claveDemoInicializado = "atempo.demoInicializado";

const estadosPedido = new Map([
  ["pendiente", ["Pendiente", "badge-pendiente"]],
  ["en_preparacion", ["En preparación", "badge-preparacion"]],
  ["listo", ["Listo", "badge-listo"]],
  ["entregado", ["Entregado", "badge-entregado"]],
  ["cancelado", ["Cancelado", "badge-cancelado"]]
]);

const estadosComprobanteMeta = {
  pendiente_verificacion: ["Por verificar", "badge-por-verificar"],
  verificado: ["Verificado", "badge-verificado"],
  no_verificado: ["No verificado", "badge-no-verificado"]
};

const estadosActivos = new Set(["pendiente", "en_preparacion", "listo"]);
const estadoPorConfirmar = ["Estado por confirmar", "badge-info"];

const monedaAtempo = new Intl.NumberFormat("es-EC", {
  style: "currency",
  currency: "USD",
  currencyDisplay: "code"
});

function leerSesion() {
  try {
    return JSON.parse(sessionStorage.getItem(claveSesionAtempo));
  } catch {
    return null;
  }
}

function guardarSesion(sesion) {
  sessionStorage.setItem(claveSesionAtempo, JSON.stringify(sesion));
}

function configurarSalida(idEnlace) {
  document.getElementById(idEnlace)?.addEventListener("click", () => {
    sessionStorage.removeItem(claveSesionAtempo);
  });
}

function obtenerFechasEcuador() {
  const fechaEcuador = new Intl.DateTimeFormat("es-EC", {
    timeZone: "America/Guayaquil",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  });

  const partes = Object.fromEntries(
    fechaEcuador.formatToParts(new Date()).map(({ type, value }) => [type, value])
  );
  const hoy = `${partes.year}-${partes.month}-${partes.day}`;

  const diaSiguiente = new Date(`${hoy}T00:00:00Z`);
  diaSiguiente.setUTCDate(diaSiguiente.getUTCDate() + 1);
  const manana = diaSiguiente.toISOString().slice(0, 10);

  const pasado = new Date(`${hoy}T00:00:00Z`);
  pasado.setUTCDate(pasado.getUTCDate() + 2);
  const pasadoManana = pasado.toISOString().slice(0, 10);

  return { hoy, manana, pasadoManana };
}

function inicializarDatosDemo() {
  try {
    if (localStorage.getItem(claveDemoInicializado)) {
      return;
    }

    const pedidosExistentes = leerRegistrosAtempo(prefijoPedidos);
    if (pedidosExistentes.length === 0) {
      const { manana, pasadoManana } = obtenerFechasEcuador();

      const pedidoDemo1 = {
        id: "AT-001",
        clienteId: "CLI-001",
        emprendimientoId: "EM-001",
        productos: [
          {
            productoId: "PRD-001",
            nombre: "Caja de brownies",
            cantidad: 2,
            precioUnitarioCentavos: 1250
          },
          {
            productoId: "PRD-002",
            nombre: "Caja de galletas",
            cantidad: 1,
            precioUnitarioCentavos: 1500
          }
        ],
        totalCentavos: 4000,
        estado: "pendiente",
        fechaRegistro: new Date(Date.now() - 3600000).toISOString(),
        fechaEntrega: manana,
        anticipoCentavos: 1500,
        recepcionConfirmada: false
      };

      const comprobanteDemo1 = {
        pedidoId: "AT-001",
        emprendimientoId: "EM-001",
        numeroComprobante: "000812",
        medioPago: "transferencia_bancaria",
        estado: "pendiente_verificacion",
        montoConfirmadoCentavos: null,
        fechaReporte: new Date(Date.now() - 1800000).toISOString()
      };

      const pedidoDemo2 = {
        id: "AT-002",
        clienteId: "CLI-001",
        emprendimientoId: "EM-001",
        productos: [
          {
            productoId: "PRD-002",
            nombre: "Caja de galletas",
            cantidad: 2,
            precioUnitarioCentavos: 1500
          }
        ],
        totalCentavos: 3000,
        estado: "listo",
        fechaRegistro: new Date(Date.now() - 86400000).toISOString(),
        fechaEntrega: pasadoManana,
        anticipoCentavos: 1500,
        recepcionConfirmada: false
      };

      const comprobanteDemo2 = {
        pedidoId: "AT-002",
        emprendimientoId: "EM-001",
        numeroComprobante: "000790",
        medioPago: "transferencia_bancaria",
        estado: "verificado",
        montoConfirmadoCentavos: 3000,
        fechaReporte: new Date(Date.now() - 80000000).toISOString()
      };

      localStorage.setItem(prefijoPedidos + pedidoDemo1.id, JSON.stringify(pedidoDemo1));
      localStorage.setItem(
        claveComprobante(comprobanteDemo1),
        JSON.stringify(comprobanteDemo1)
      );
      localStorage.setItem(prefijoPedidos + pedidoDemo2.id, JSON.stringify(pedidoDemo2));
      localStorage.setItem(
        claveComprobante(comprobanteDemo2),
        JSON.stringify(comprobanteDemo2)
      );
    }

    localStorage.setItem(claveDemoInicializado, "1");
  } catch {
    // Si localStorage no está disponible, se continúa sin datos semilla.
  }
}

function claveComprobante(comprobante) {
  return `${prefijoComprobantes}${comprobante.emprendimientoId}.${comprobante.numeroComprobante}`;
}

function leerEmprendimiento(id) {
  if (!id) {
    return null;
  }
  const guardado = localStorage.getItem(`atempo.emprendimiento.${id}`);
  return guardado
    ? JSON.parse(guardado)
    : datosDemo.emprendimientos.find((item) => item.id === id) ?? null;
}

function guardarEmprendimiento(negocio) {
  localStorage.setItem(`atempo.emprendimiento.${negocio.id}`, JSON.stringify(negocio));
}

function buscarCuenta(correo) {
  const cuentaGuardada = localStorage.getItem(prefijoCuentas + correo);
  if (cuentaGuardada) {
    return JSON.parse(cuentaGuardada);
  }
  return datosDemo.cuentas.find((cuenta) => cuenta.correo === correo) ?? null;
}

function obtenerTodasLasCuentas() {
  const mapa = new Map();
  for (const cuenta of datosDemo.cuentas) {
    mapa.set(cuenta.correo, cuenta);
  }
  for (const cuenta of leerRegistrosAtempo(prefijoCuentas)) {
    if (cuenta?.correo) {
      mapa.set(cuenta.correo, cuenta);
    }
  }
  return Array.from(mapa.values());
}

function leerProductosCatalogo() {
  const guardados = localStorage.getItem(claveProductosAtempo);
  return guardados ? JSON.parse(guardados) : [...datosDemo.productos];
}

function guardarProductosCatalogo(productos) {
  localStorage.setItem(claveProductosAtempo, JSON.stringify(productos));
}

function leerRegistrosAtempo(prefijo) {
  const registros = [];

  for (let indice = 0; indice < localStorage.length; indice++) {
    const clave = localStorage.key(indice);

    if (clave?.startsWith(prefijo)) {
      const registro = JSON.parse(localStorage.getItem(clave));
      if (registro) {
        registros.push(registro);
      }
    }
  }

  return registros;
}

function formatearMonto(centavos) {
  return monedaAtempo.format((centavos ?? 0) / 100);
}

function formatearFechaEntrega(fecha) {
  return fecha ? fecha.split("-").reverse().join("/") : "Por definir";
}

function importeConfirmado(comprobante) {
  const monto = comprobante.montoConfirmadoCentavos;
  if (comprobante.estado === "verificado" && Number.isSafeInteger(monto) && monto > 0) {
    return monto;
  }
  return 0;
}

function calcularSaldo(pedido, abonado) {
  return Math.max(0, pedido.totalCentavos - abonado);
}

function mostrarError(campo, mensaje) {
  const error = document.getElementById(`error-${campo.id}`);
  const invalido = Boolean(mensaje);

  if (error) {
    error.textContent = mensaje;
  }
  campo.classList.toggle("is-invalid", invalido);
  campo.setAttribute("aria-invalid", String(invalido));
}

function limpiarErroresAlEscribir(campos, aviso) {
  for (const campo of campos) {
    campo.addEventListener("input", () => {
      mostrarError(campo, "");
      if (aviso) {
        aviso.textContent = "";
      }
    });
  }
}

function errorDeCorreo(campo, mensajeFormato) {
  if (!campo.value.trim()) {
    return "Ingresa tu correo electrónico.";
  }
  return campo.validity.typeMismatch ? mensajeFormato : "";
}

function mostrarErrores(errores) {
  for (const [campo, mensaje] of errores) {
    mostrarError(campo, mensaje);
  }

  const primerError = errores.find(([, mensaje]) => mensaje);
  if (!primerError) {
    return false;
  }

  primerError[0].focus();
  return true;
}

function obtenerContextoPropietario(vista) {
  const sesion = leerSesion();

  if (sesion?.rol !== "propietario" || !sesion.usuarioId) {
    if (vista) {
      vista.hidden = true;
    }
    window.location.replace("index.html");
    return null;
  }

  let emprendimientoId = sesion.emprendimientoId;
  let negocio = leerEmprendimiento(emprendimientoId);

  if (!negocio) {
    emprendimientoId = emprendimientoId || `EM-${crypto.randomUUID().slice(0, 8)}`;
    negocio = {
      id: emprendimientoId,
      nombre: "Mi Emprendimiento",
      datosBancarios: {
        banco: "",
        titular: "",
        numeroCuenta: ""
      }
    };
    guardarEmprendimiento(negocio);
    sesion.emprendimientoId = emprendimientoId;
    guardarSesion(sesion);
  }

  const botonNegocio = document.getElementById("admin-nombre-negocio");
  if (botonNegocio) {
    botonNegocio.textContent = negocio.nombre;
  }

  if (vista) {
    vista.hidden = false;
  }

  return { sesion, negocio };
}

/* =========================================================
   ACCESO Y REGISTRO
   ========================================================= */

function iniciarAcceso(formulario) {
  const campoCorreo = document.getElementById("correo");
  const campoContrasena = document.getElementById("contrasena");
  const aviso = document.getElementById("aviso-acceso");

  const destinos = {
    cliente: "cliente-catalogo.html",
    propietario: "admin-resumen.html",
    empleado: "empleado-pedidos.html"
  };

  limpiarErroresAlEscribir([campoCorreo, campoContrasena], aviso);

  formulario.addEventListener("submit", (evento) => {
    evento.preventDefault();
    aviso.textContent = "";

    const correo = campoCorreo.value.trim().toLowerCase();
    const contrasena = campoContrasena.value;
    const errorCorreo = errorDeCorreo(
      campoCorreo,
      "Ingresa un correo válido, como nombre@atempo.test."
    );

    const errores = [
      [campoCorreo, errorCorreo],
      [campoContrasena, contrasena ? "" : "Ingresa tu contraseña."]
    ];

    if (mostrarErrores(errores)) {
      return;
    }

    let cuenta;
    try {
      cuenta = buscarCuenta(correo);
    } catch {
      aviso.textContent = "No se pudieron consultar las cuentas en este navegador.";
      return;
    }

    if (!cuenta || cuenta.contrasena !== contrasena) {
      aviso.textContent = "El correo electrónico o la contraseña son incorrectos.";
      return;
    }

    if (cuenta.rol === "empleado" && !cuenta.emprendimientoId) {
      aviso.textContent = "Tu cuenta todavía no está vinculada a un emprendimiento.";
      return;
    }

    const sesion = {
      usuarioId: cuenta.id,
      nombre: cuenta.nombre,
      rol: cuenta.rol,
      emprendimientoId: cuenta.emprendimientoId
    };

    try {
      guardarSesion(sesion);
    } catch {
      aviso.textContent = "No se pudo guardar la sesión. Abre Atempo desde un servidor local.";
      return;
    }

    window.location.assign(destinos[cuenta.rol]);
  });

  if (new URLSearchParams(window.location.search).get("registro") === "ok") {
    const confirmacion = document.createElement("p");
    confirmacion.className = "alert alert-success small";
    confirmacion.setAttribute("role", "status");
    confirmacion.textContent = "Cuenta creada. Ya puedes iniciar sesión.";
    formulario.before(confirmacion);
  }
}

function iniciarRegistro(formulario) {
  const campoNombre = formulario.elements.nombre;
  const campoCorreo = formulario.elements.correo;
  const campoContrasena = formulario.elements.contrasena;
  const aviso = document.getElementById("aviso-registro");

  limpiarErroresAlEscribir([campoNombre, campoCorreo, campoContrasena], aviso);

  formulario.addEventListener("submit", (evento) => {
    evento.preventDefault();
    aviso.textContent = "";

    const nombre = campoNombre.value.trim();
    const correo = campoCorreo.value.trim().toLowerCase();
    const contrasena = campoContrasena.value;
    const rol = formulario.elements.rol.value;
    const errorContrasena = contrasena.length < campoContrasena.minLength
      ? "Ingresa una contraseña de al menos 8 caracteres."
      : "";

    const errores = [
      [campoNombre, nombre ? "" : "Ingresa tu nombre completo."],
      [campoCorreo, errorDeCorreo(campoCorreo, "Ingresa un correo electrónico válido.")],
      [campoContrasena, errorContrasena]
    ];

    if (mostrarErrores(errores)) {
      return;
    }

    if (rol !== "cliente" && rol !== "propietario") {
      aviso.textContent = "Selecciona Cliente o Propietario.";
      return;
    }

    try {
      if (buscarCuenta(correo)) {
        mostrarError(campoCorreo, "Ya existe una cuenta con este correo.");
        campoCorreo.focus();
        return;
      }

      let emprendimientoId = null;
      if (rol === "propietario") {
        emprendimientoId = `EM-${crypto.randomUUID().slice(0, 8)}`;
        guardarEmprendimiento({
          id: emprendimientoId,
          nombre: `Emprendimiento de ${nombre}`,
          datosBancarios: {
            banco: "",
            titular: nombre,
            numeroCuenta: ""
          }
        });
      }

      const prefijoId = rol === "cliente" ? "CLI-" : "PRO-";
      const cuenta = {
        id: prefijoId + crypto.randomUUID(),
        nombre,
        correo,
        contrasena,
        rol,
        emprendimientoId
      };

      localStorage.setItem(prefijoCuentas + correo, JSON.stringify(cuenta));
    } catch {
      aviso.textContent = "No se pudo guardar la cuenta de prueba.";
      return;
    }

    window.location.assign("index.html?registro=ok");
  });
}

/* =========================================================
   VISTAS DE CLIENTE
   ========================================================= */

function iniciarCatalogoCliente(formulario) {
  const sesion = leerSesion();

  if (sesion?.rol !== "cliente" || !sesion.usuarioId) {
    window.location.replace("index.html");
    return;
  }

  configurarSalida("salir-catalogo");

  const negocio = leerEmprendimiento("EM-001");
  const lista = document.getElementById("catalogo-productos");
  const plantilla = document.getElementById("plantilla-producto");
  const total = document.getElementById("catalogo-total");
  const confirmar = document.getElementById("confirmar-pedido");
  const aviso = document.getElementById("catalogo-aviso");
  const vacio = document.getElementById("catalogo-vacio");
  const cantidades = new Map();

  if (!negocio) {
    aviso.textContent = "El emprendimiento del catálogo no está disponible.";
    return;
  }

  document.getElementById("catalogo-negocio").textContent = negocio.nombre;

  function leerProductosDelNegocio() {
    return leerProductosCatalogo().filter(
      (producto) => producto.emprendimientoId === negocio.id
    );
  }

  let productos;
  try {
    productos = leerProductosDelNegocio();
  } catch {
    aviso.textContent = "No se pudo cargar el catálogo.";
    return;
  }

  function obtenerSeleccion() {
    return productos
      .filter((producto) => (cantidades.get(producto.id) ?? 0) > 0)
      .map((producto) => ({
        productoId: producto.id,
        nombre: producto.nombre,
        cantidad: cantidades.get(producto.id),
        precioUnitarioCentavos: producto.precioCentavos
      }));
  }

  function calcularTotal(seleccion) {
    return seleccion.reduce((suma, producto) => {
      return suma + producto.cantidad * producto.precioUnitarioCentavos;
    }, 0);
  }

  function actualizarTotal() {
    const seleccion = obtenerSeleccion();
    total.value = formatearMonto(calcularTotal(seleccion));
    confirmar.disabled = seleccion.length === 0;
  }

  function mostrarProductos() {
    lista.replaceChildren();
    vacio.hidden = productos.length > 0;

    for (const producto of productos) {
      const tarjeta = plantilla.content.cloneNode(true);
      const foto = tarjeta.querySelector("img");
      const cantidad = tarjeta.querySelector("[data-cantidad]");
      const restar = tarjeta.querySelector("[data-restar]");
      const sumar = tarjeta.querySelector("[data-sumar]");

      tarjeta.querySelector("[data-nombre]").textContent = producto.nombre;
      tarjeta.querySelector("[data-precio]").textContent =
        formatearMonto(producto.precioCentavos);

      if (producto.imagen) {
        foto.alt = producto.textoAlternativo || producto.nombre;
        foto.addEventListener("error", () => foto.remove());
        foto.src = producto.imagen;
      } else {
        foto.remove();
      }

      restar.setAttribute("aria-label", `Quitar una unidad de ${producto.nombre}`);
      sumar.setAttribute("aria-label", `Añadir una unidad de ${producto.nombre}`);

      let unidades = cantidades.get(producto.id) ?? 0;
      cantidad.textContent = unidades;
      restar.disabled = unidades === 0;

      function cambiarCantidad(cambio) {
        unidades = Math.max(0, unidades + cambio);
        cantidades.set(producto.id, unidades);
        cantidad.textContent = unidades;
        restar.disabled = unidades === 0;
        aviso.textContent = "";
        actualizarTotal();
      }

      restar.addEventListener("click", () => cambiarCantidad(-1));
      sumar.addEventListener("click", () => cambiarCantidad(1));

      lista.append(tarjeta);
    }

    actualizarTotal();
  }

  formulario.addEventListener("submit", (evento) => {
    evento.preventDefault();

    const seleccion = obtenerSeleccion();
    if (confirmar.disabled || seleccion.length === 0) {
      return;
    }

    try {
      const productosVigentes = leerProductosDelNegocio();
      const catalogoCambio = seleccion.some((linea) => {
        const vigente = productosVigentes.find((item) => item.id === linea.productoId);
        return !vigente || vigente.precioCentavos !== linea.precioUnitarioCentavos;
      });

      if (catalogoCambio) {
        productos = productosVigentes;
        mostrarProductos();
        aviso.textContent = "El catálogo cambió. Revisa la selección y confirma de nuevo.";
        return;
      }

      const id = `AT-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
      const pedido = {
        id,
        clienteId: sesion.usuarioId,
        emprendimientoId: negocio.id,
        productos: seleccion,
        totalCentavos: calcularTotal(seleccion),
        estado: "pendiente",
        fechaRegistro: new Date().toISOString(),
        fechaEntrega: null,
        anticipoCentavos: null,
        recepcionConfirmada: false
      };

      localStorage.setItem(prefijoPedidos + id, JSON.stringify(pedido));
    } catch {
      aviso.textContent = "No se pudo guardar el pedido. Inténtalo de nuevo.";
      return;
    }

    confirmar.disabled = true;
    window.location.assign("cliente-pedidos.html");
  });

  mostrarProductos();
}

function mostrarPedidosCliente(vista) {
  const sesion = leerSesion();

  if (sesion?.rol !== "cliente" || !sesion.usuarioId) {
    vista.hidden = true;
    window.location.replace("index.html");
    return;
  }

  vista.hidden = false;

  const lista = vista.querySelector("#pedidos-lista");
  const avisos = vista.querySelector("#pedidos-avisos");
  const mensaje = vista.querySelector("#pedidos-mensaje");
  const plantilla = vista.querySelector("#plantilla-pedido-cliente");

  lista.replaceChildren();
  avisos.replaceChildren();
  mensaje.hidden = true;

  let pedidos;
  let comprobantes;

  try {
    pedidos = leerRegistrosAtempo(prefijoPedidos)
      .filter((pedido) => pedido.clienteId === sesion.usuarioId)
      .sort((a, b) => (b.fechaRegistro ?? "").localeCompare(a.fechaRegistro ?? ""));

    comprobantes = leerRegistrosAtempo(prefijoComprobantes);
  } catch {
    mensaje.textContent = "No se pudieron cargar tus pedidos.";
    mensaje.hidden = false;
    return;
  }

  if (pedidos.length === 0) {
    mensaje.textContent = "Todavía no tienes pedidos. Puedes crear uno desde el catálogo.";
    mensaje.hidden = false;
    return;
  }

  const { hoy, manana } = obtenerFechasEcuador();
  const abonosPorPedido = new Map();

  for (const comprobante of comprobantes) {
    const monto = importeConfirmado(comprobante);
    if (monto > 0) {
      const acumulado = abonosPorPedido.get(comprobante.pedidoId) ?? 0;
      abonosPorPedido.set(comprobante.pedidoId, acumulado + monto);
    }
  }

  for (const pedido of pedidos) {
    const tarjeta = plantilla.content.cloneNode(true);
    const negocio = leerEmprendimiento(pedido.emprendimientoId);

    const [textoEstado, claseEstado] = estadosPedido.get(pedido.estado) ?? estadoPorConfirmar;
    const fecha = formatearFechaEntrega(pedido.fechaEntrega);
    const abonado = abonosPorPedido.get(pedido.id) ?? 0;
    const saldo = calcularSaldo(pedido, abonado);
    let etiquetaSaldo = saldo === 0 ? "Pago completo · Saldo" : "Saldo pendiente";

    if (pedido.estado === "cancelado") {
      etiquetaSaldo = "Saldo al cierre";
    }

    tarjeta.querySelector("[data-pedido-id]").textContent = `Pedido #${pedido.id}`;
    tarjeta.querySelector("[data-negocio]").textContent =
      negocio?.nombre ?? pedido.emprendimientoId;
    tarjeta.querySelector("[data-fecha]").textContent = `Entrega prevista: ${fecha}`;
    tarjeta.querySelector("[data-saldo]").textContent =
      `${etiquetaSaldo}: ${formatearMonto(saldo)}`;

    const estado = tarjeta.querySelector("[data-estado]");
    estado.textContent = textoEstado;
    estado.classList.add(claseEstado);

    const detalle = tarjeta.querySelector("[data-detalle]");
    detalle.href = `cliente-detalle.html?id=${encodeURIComponent(pedido.id)}`;
    detalle.setAttribute("aria-label", `Ver detalle del pedido ${pedido.id}`);

    lista.append(tarjeta);

    if (estadosActivos.has(pedido.estado) &&
        (pedido.fechaEntrega === hoy || pedido.fechaEntrega === manana)) {
      const aviso = document.createElement("p");
      aviso.className = "alerta-entrega text-break";
      const cuando = pedido.fechaEntrega === hoy ? "hoy" : "mañana";
      aviso.textContent =
        `El pedido #${pedido.id} tiene entrega prevista para ${cuando} (${fecha}).`;
      avisos.append(aviso);
    }
  }
}

function iniciarDetalleCliente(vista) {
  const idPedido = new URLSearchParams(window.location.search).get("id");
  const contenido = vista.querySelector("#detalle-contenido");
  const mensaje = vista.querySelector("#detalle-mensaje");
  const formulario = vista.querySelector("#form-comprobante");
  const campoNumero = vista.querySelector("#numero-comprobante");
  const aviso = vista.querySelector("#aviso-comprobante");
  const listaComprobantes = vista.querySelector("#detalle-comprobantes");

  const estadosComprobante = {
    pendiente_verificacion: "Pendiente de verificación",
    verificado: "Verificado",
    no_verificado: "No verificado"
  };

  function condicionDePago(pedido, cuenta, saldo) {
    if (!estadosActivos.has(pedido.estado)) {
      return "Este pedido está cerrado.";
    }
    if (saldo === 0) {
      return "El pago del pedido está completo.";
    }
    if (!Number.isSafeInteger(pedido.anticipoCentavos) || pedido.anticipoCentavos <= 0) {
      return "El propietario aún debe definir el anticipo.";
    }
    if (!cuenta?.banco || !cuenta.titular || !cuenta.numeroCuenta) {
      return "El emprendimiento aún debe completar sus datos de transferencia.";
    }
    return "";
  }

  function leerDetalle() {
    mensaje.textContent = "";

    const sesion = leerSesion();
    if (sesion?.rol !== "cliente" || !sesion.usuarioId) {
      contenido.hidden = true;
      window.location.replace("index.html");
      return null;
    }

    try {
      const guardado = idPedido && localStorage.getItem(prefijoPedidos + idPedido);
      const pedido = guardado ? JSON.parse(guardado) : null;

      if (!pedido || pedido.id !== idPedido || pedido.clienteId !== sesion.usuarioId) {
        contenido.hidden = true;
        mensaje.textContent = "No se encontró este pedido en tu cuenta.";
        return null;
      }

      const negocio = leerEmprendimiento(pedido.emprendimientoId);
      const cuenta = negocio?.datosBancarios;

      const comprobantes = leerRegistrosAtempo(prefijoComprobantes)
        .filter((item) => item.pedidoId === pedido.id)
        .sort((a, b) => (b.fechaReporte ?? "").localeCompare(a.fechaReporte ?? ""));

      const abonado = comprobantes.reduce(
        (suma, item) => suma + importeConfirmado(item), 0
      );
      const saldo = calcularSaldo(pedido, abonado);
      const condicion = condicionDePago(pedido, cuenta, saldo);

      return { pedido, negocio, cuenta, comprobantes, abonado, saldo, condicion };
    } catch {
      contenido.hidden = true;
      mensaje.textContent = "No se pudo cargar el detalle del pedido.";
      return null;
    }
  }

  function mostrarDetalle(detalle = leerDetalle()) {
    if (!detalle) {
      return;
    }

    const { pedido, negocio, cuenta, comprobantes, abonado, saldo, condicion } = detalle;
    const [textoEstado, claseEstado] = estadosPedido.get(pedido.estado) ?? estadoPorConfirmar;
    const fecha = formatearFechaEntrega(pedido.fechaEntrega);

    contenido.hidden = false;
    vista.querySelector("#detalle-titulo").textContent = `Pedido #${pedido.id}`;
    vista.querySelector("#detalle-negocio").textContent =
      negocio?.nombre ?? pedido.emprendimientoId;
    vista.querySelector("#detalle-fecha").textContent = `Entrega prevista: ${fecha}`;
    vista.querySelector("#detalle-total").textContent = formatearMonto(pedido.totalCentavos);
    vista.querySelector("#detalle-anticipo").textContent = pedido.anticipoCentavos == null
      ? "Por definir"
      : formatearMonto(pedido.anticipoCentavos);
    vista.querySelector("#detalle-abonado").textContent = formatearMonto(abonado);
    vista.querySelector("#detalle-saldo").textContent = formatearMonto(saldo);
    vista.querySelector("#detalle-etiqueta-saldo").textContent =
      pedido.estado === "cancelado" ? "Saldo al cierre" : "Saldo pendiente";

    const estado = vista.querySelector("#detalle-estado");
    estado.className = `badge-estado ${claseEstado}`;
    estado.textContent = textoEstado;

    const condicionPago = vista.querySelector("#detalle-condicion");
    condicionPago.hidden = !condicion;
    condicionPago.textContent = condicion;

    vista.querySelector("#detalle-transferencia").hidden = Boolean(condicion);
    vista.querySelector("#detalle-cuenta-bancaria").textContent = condicion
      ? ""
      : `${cuenta.banco} · Titular: ${cuenta.titular} · Cuenta: ${cuenta.numeroCuenta}`;

    listaComprobantes.replaceChildren();
    vista.querySelector("#detalle-sin-comprobantes").hidden = comprobantes.length > 0;

    for (const comprobante of comprobantes) {
      const item = document.createElement("li");
      item.className = "list-group-item px-0 small text-break";

      const etiqueta = estadosComprobante[comprobante.estado] ?? "Estado por confirmar";
      const importe = importeConfirmado(comprobante);
      const monto = importe > 0 ? ` · ${formatearMonto(importe)}` : "";

      item.textContent = `#${comprobante.numeroComprobante} · ${etiqueta}${monto}`;
      listaComprobantes.append(item);
    }
  }

  limpiarErroresAlEscribir([campoNumero], aviso);

  formulario.addEventListener("submit", (evento) => {
    evento.preventDefault();
    aviso.textContent = "";
    mostrarError(campoNumero, "");

    const numero = campoNumero.value.trim();
    if (!numero) {
      mostrarError(campoNumero, "Ingresa el número del comprobante.");
      campoNumero.focus();
      return;
    }

    const detalle = leerDetalle();
    if (!detalle) {
      return;
    }
    if (detalle.condicion) {
      mostrarDetalle(detalle);
      return;
    }

    const { pedido } = detalle;
    const clave = `${prefijoComprobantes}${pedido.emprendimientoId}.${numero}`;

    try {
      if (localStorage.getItem(clave) !== null) {
        mostrarError(campoNumero, "Este comprobante ya fue reportado para el emprendimiento.");
        campoNumero.focus();
        return;
      }

      const comprobante = {
        pedidoId: pedido.id,
        emprendimientoId: pedido.emprendimientoId,
        numeroComprobante: numero,
        medioPago: "transferencia_bancaria",
        estado: "pendiente_verificacion",
        montoConfirmadoCentavos: null,
        fechaReporte: new Date().toISOString()
      };

      localStorage.setItem(clave, JSON.stringify(comprobante));
    } catch {
      aviso.textContent = "No se pudo guardar el comprobante. Inténtalo de nuevo.";
      return;
    }

    formulario.reset();
    mostrarDetalle();
    aviso.textContent = "Comprobante reportado. Queda pendiente de verificación.";
  });

  mostrarDetalle();
  window.addEventListener("pageshow", (evento) => {
    if (evento.persisted) {
      mostrarDetalle();
    }
  });
}

/* =========================================================
   VISTA DE EMPLEADO (SOLO LECTURA)
   ========================================================= */

function mostrarPedidosEmpleado(vista) {
  const sesion = leerSesion();

  if (sesion?.rol !== "empleado" || !sesion.usuarioId || !sesion.emprendimientoId) {
    vista.hidden = true;
    window.location.replace("index.html");
    return;
  }

  const lista = vista.querySelector("#empleado-lista");
  const mensaje = vista.querySelector("#empleado-mensaje");
  const nombreNegocio = vista.querySelector("#empleado-negocio");
  const plantilla = vista.querySelector("#plantilla-pedido-empleado");

  vista.hidden = false;
  lista.replaceChildren();
  mensaje.hidden = true;
  nombreNegocio.textContent = sesion.emprendimientoId;

  let pedidos;

  try {
    const negocio = leerEmprendimiento(sesion.emprendimientoId);
    nombreNegocio.textContent = negocio?.nombre ?? sesion.emprendimientoId;

    pedidos = leerRegistrosAtempo(prefijoPedidos).filter((pedido) =>
      pedido.emprendimientoId === sesion.emprendimientoId &&
      estadosActivos.has(pedido.estado)
    );
  } catch {
    mensaje.textContent = "No se pudieron cargar los pedidos por entregar.";
    mensaje.hidden = false;
    return;
  }

  if (pedidos.length === 0) {
    mensaje.textContent = "Tu emprendimiento aún no tiene pedidos por entregar.";
    mensaje.hidden = false;
    return;
  }

  pedidos.sort((a, b) => {
    if (!a.fechaEntrega) {
      return b.fechaEntrega ? 1 : 0;
    }
    if (!b.fechaEntrega) {
      return -1;
    }
    return a.fechaEntrega.localeCompare(b.fechaEntrega);
  });

  for (const pedido of pedidos) {
    const tarjeta = plantilla.content.cloneNode(true);
    const [textoEstado, claseEstado] = estadosPedido.get(pedido.estado) ?? estadoPorConfirmar;
    const fecha = formatearFechaEntrega(pedido.fechaEntrega);

    tarjeta.querySelector("[data-pedido-id]").textContent = `Pedido #${pedido.id}`;
    tarjeta.querySelector("[data-fecha]").textContent = `Fecha prevista de entrega: ${fecha}`;

    const estado = tarjeta.querySelector("[data-estado]");
    estado.textContent = textoEstado;
    estado.classList.add(claseEstado);

    lista.append(tarjeta);
  }
}

/* =========================================================
   VISTAS DE PROPIETARIO (ADMIN)
   ========================================================= */

function mostrarResumenAdmin(vista) {
  const contexto = obtenerContextoPropietario(vista);
  if (!contexto) {
    return;
  }

  const { negocio } = contexto;
  const pedidos = leerRegistrosAtempo(prefijoPedidos).filter(
    (pedido) => pedido.emprendimientoId === negocio.id
  );
  const comprobantes = leerRegistrosAtempo(prefijoComprobantes).filter(
    (item) => item.emprendimientoId === negocio.id
  );

  const abonosPorPedido = new Map();
  for (const comprobante of comprobantes) {
    const monto = importeConfirmado(comprobante);
    if (monto > 0) {
      abonosPorPedido.set(
        comprobante.pedidoId,
        (abonosPorPedido.get(comprobante.pedidoId) ?? 0) + monto
      );
    }
  }

  let totalAbonos = 0;
  let totalPorCobrar = 0;
  const conteos = {
    pendiente: 0,
    en_preparacion: 0,
    listo: 0,
    entregado: 0,
    cancelado: 0
  };

  for (const pedido of pedidos) {
    const abonado = abonosPorPedido.get(pedido.id) ?? 0;
    totalAbonos += abonado;

    if (estadosActivos.has(pedido.estado)) {
      totalPorCobrar += calcularSaldo(pedido, abonado);
    }

    if (Object.hasOwn(conteos, pedido.estado)) {
      conteos[pedido.estado] += 1;
    }
  }

  vista.querySelector("#resumen-abonos").textContent = formatearMonto(totalAbonos);
  vista.querySelector("#resumen-saldo").textContent = formatearMonto(totalPorCobrar);

  for (const [estado, cantidad] of Object.entries(conteos)) {
    const elemento = vista.querySelector(`#conteo-${estado}`);
    if (elemento) {
      elemento.textContent = `${cantidad} ${cantidad === 1 ? "pedido" : "pedidos"}`;
    }
  }
}

function mostrarPedidosAdmin(vista) {
  const contexto = obtenerContextoPropietario(vista);
  if (!contexto) {
    return;
  }

  const { negocio } = contexto;
  const lista = vista.querySelector("#admin-pedidos-lista");
  const avisos = vista.querySelector("#admin-pedidos-avisos");
  const mensaje = vista.querySelector("#admin-pedidos-mensaje");
  const plantilla = vista.querySelector("#plantilla-pedido-admin");

  lista.replaceChildren();
  avisos.replaceChildren();
  mensaje.hidden = true;

  const clientesPorId = new Map(
    obtenerTodasLasCuentas().map((cuenta) => [cuenta.id, cuenta.nombre])
  );

  const pedidos = leerRegistrosAtempo(prefijoPedidos)
    .filter((pedido) => pedido.emprendimientoId === negocio.id)
    .sort((a, b) => (b.fechaRegistro ?? "").localeCompare(a.fechaRegistro ?? ""));

  if (pedidos.length === 0) {
    mensaje.textContent = "Aún no tienes pedidos registrados.";
    mensaje.hidden = false;
    return;
  }

  const comprobantes = leerRegistrosAtempo(prefijoComprobantes).filter(
    (item) => item.emprendimientoId === negocio.id
  );
  const abonosPorPedido = new Map();

  for (const comprobante of comprobantes) {
    const monto = importeConfirmado(comprobante);
    if (monto > 0) {
      abonosPorPedido.set(
        comprobante.pedidoId,
        (abonosPorPedido.get(comprobante.pedidoId) ?? 0) + monto
      );
    }
  }

  const { hoy, manana } = obtenerFechasEcuador();

  for (const pedido of pedidos) {
    const tarjeta = plantilla.content.cloneNode(true);
    const nombreCliente = clientesPorId.get(pedido.clienteId) ?? pedido.clienteId;
    const [textoEstado, claseEstado] = estadosPedido.get(pedido.estado) ?? estadoPorConfirmar;
    const fecha = formatearFechaEntrega(pedido.fechaEntrega);
    const abonado = abonosPorPedido.get(pedido.id) ?? 0;
    const saldo = calcularSaldo(pedido, abonado);

    tarjeta.querySelector("[data-pedido-titulo]").textContent =
      `#${pedido.id} · ${nombreCliente}`;

    const badge = tarjeta.querySelector("[data-estado]");
    badge.textContent = textoEstado;
    badge.classList.add(claseEstado);

    tarjeta.querySelector("[data-fecha]").textContent = fecha;
    tarjeta.querySelector("[data-resumen-pago]").textContent = saldo === 0
      ? `Pago completo · Saldo: ${formatearMonto(0)}`
      : `Total: ${formatearMonto(pedido.totalCentavos)} · Saldo: ${formatearMonto(saldo)}`;

    const enlace = tarjeta.querySelector("[data-gestionar]");
    enlace.href = `admin-gestionar.html?id=${encodeURIComponent(pedido.id)}`;
    enlace.setAttribute("aria-label", `Gestionar pedido ${pedido.id}`);

    lista.append(tarjeta);

    if (estadosActivos.has(pedido.estado) &&
        (pedido.fechaEntrega === hoy || pedido.fechaEntrega === manana)) {
      const alerta = document.createElement("div");
      alerta.className = "alerta-entrega";
      alerta.setAttribute("role", "status");
      const cuando = pedido.fechaEntrega === hoy ? "hoy" : "mañana";
      alerta.textContent =
        `Entrega ${cuando} (${fecha}): Pedido #${pedido.id} (${nombreCliente}).`;
      avisos.append(alerta);
    }
  }
}

function iniciarGestionarPedidoAdmin(vista) {
  const contexto = obtenerContextoPropietario();
  if (!contexto) {
    return;
  }

  const { negocio } = contexto;
  const idPedido = new URLSearchParams(window.location.search).get("id");

  const mensaje = vista.querySelector("#gestionar-mensaje");
  const contenido = vista.querySelector("#gestionar-contenido");
  const formFechaAnticipo = vista.querySelector("#form-fecha-anticipo");
  const campoFecha = vista.querySelector("#fecha-entrega");
  const campoAnticipo = vista.querySelector("#monto-anticipo");
  const avisoFechaAnticipo = vista.querySelector("#aviso-fecha-anticipo");

  const listaComprobantes = vista.querySelector("#gestionar-lista-comprobantes");
  const sinComprobantes = vista.querySelector("#gestionar-sin-comprobantes");
  const avisoComprobantes = vista.querySelector("#aviso-comprobantes-admin");

  const formEstado = vista.querySelector("#form-estado-pedido");
  const selectEstado = vista.querySelector("#estado-pedido");
  const checkRecepcion = vista.querySelector("#recepcion-confirmada");
  const reglaAnticipo = vista.querySelector("#regla-anticipo");
  const avisoEstado = vista.querySelector("#aviso-estado-pedido");

  const seccionCancelacion = vista.querySelector("#seccion-cancelacion");
  const btnCancelar = vista.querySelector("#btn-cancelar-pedido");
  const bloqueConfirmar = vista.querySelector("#confirmacion-cancelar");
  const btnConfirmarCancelar = vista.querySelector("#btn-confirmar-cancelar");
  const btnAbortarCancelar = vista.querySelector("#btn-abortar-cancelar");
  const avisoCancelacion = vista.querySelector("#aviso-cancelacion");

  function cargarDatosPedido() {
    if (!idPedido) {
      return null;
    }
    const guardado = localStorage.getItem(prefijoPedidos + idPedido);
    const pedido = guardado ? JSON.parse(guardado) : null;
    if (!pedido || pedido.emprendimientoId !== negocio.id) {
      return null;
    }

    const comprobantes = leerRegistrosAtempo(prefijoComprobantes)
      .filter((item) => item.pedidoId === pedido.id)
      .sort((a, b) => (b.fechaReporte ?? "").localeCompare(a.fechaReporte ?? ""));

    const abonado = comprobantes.reduce(
      (suma, item) => suma + importeConfirmado(item), 0
    );
    const saldo = calcularSaldo(pedido, abonado);
    const cliente = obtenerTodasLasCuentas().find((c) => c.id === pedido.clienteId);

    return {
      pedido,
      comprobantes,
      abonado,
      saldo,
      nombreCliente: cliente?.nombre ?? pedido.clienteId
    };
  }

  function guardarPedido(pedido) {
    localStorage.setItem(prefijoPedidos + pedido.id, JSON.stringify(pedido));
  }

  function renderizar() {
    const datos = cargarDatosPedido();
    if (!datos) {
      contenido.hidden = true;
      mensaje.textContent = "No se encontró el pedido solicitado.";
      return;
    }

    const { pedido, comprobantes, abonado, saldo, nombreCliente } = datos;
    const [textoEstado, claseEstado] = estadosPedido.get(pedido.estado) ?? estadoPorConfirmar;
    const activo = estadosActivos.has(pedido.estado);

    mensaje.textContent = "";
    contenido.hidden = false;

    vista.querySelector("#gestionar-titulo").textContent = `Pedido #${pedido.id}`;
    const badge = vista.querySelector("#gestionar-estado-badge");
    badge.className = `badge-estado ${claseEstado}`;
    badge.textContent = textoEstado;

    vista.querySelector("#gestionar-resumen").textContent =
      `Cliente: ${nombreCliente} · Total: ${formatearMonto(pedido.totalCentavos)} · ` +
      `Abonado: ${formatearMonto(abonado)} · Saldo: ${formatearMonto(saldo)}`;

    const listaProductos = vista.querySelector("#gestionar-productos");
    listaProductos.replaceChildren();
    for (const linea of pedido.productos ?? []) {
      const li = document.createElement("li");
      li.textContent =
        `${linea.cantidad} × ${linea.nombre} (${formatearMonto(linea.precioUnitarioCentavos)})`;
      listaProductos.append(li);
    }

    campoFecha.value = pedido.fechaEntrega ?? "";
    campoAnticipo.max = (pedido.totalCentavos / 100).toFixed(2);
    campoAnticipo.value = pedido.anticipoCentavos != null
      ? (pedido.anticipoCentavos / 100).toFixed(2)
      : "";

    campoFecha.disabled = !activo;
    campoAnticipo.disabled = !activo;
    formFechaAnticipo.querySelector("button[type='submit']").disabled = !activo;

    reglaAnticipo.textContent = pedido.anticipoCentavos
      ? `En preparación: requiere confirmar el anticipo (${formatearMonto(pedido.anticipoCentavos)}).`
      : "En preparación: primero define y confirma el anticipo.";

    selectEstado.value = pedido.estado === "cancelado" ? "pendiente" : pedido.estado;
    selectEstado.disabled = !activo;
    checkRecepcion.checked = Boolean(pedido.recepcionConfirmada);
    checkRecepcion.disabled = !activo;
    formEstado.querySelector("button[type='submit']").disabled = !activo;

    seccionCancelacion.hidden = !activo;
    if (!activo) {
      bloqueConfirmar.hidden = true;
    }

    listaComprobantes.replaceChildren();
    sinComprobantes.hidden = comprobantes.length > 0;

    for (const comprobante of comprobantes) {
      const [etiquetaComp, claseComp] =
        estadosComprobanteMeta[comprobante.estado] ?? estadoPorConfirmar;

      const bloque = document.createElement("div");
      bloque.className = "border rounded p-2 mb-2";

      const cabecera = document.createElement("div");
      cabecera.className = "d-flex justify-content-between align-items-center mb-2";

      const tituloComp = document.createElement("strong");
      tituloComp.className = "small";
      tituloComp.textContent = `Comprobante #${comprobante.numeroComprobante}`;

      const badgeComp = document.createElement("span");
      badgeComp.className = `badge-estado ${claseComp}`;
      badgeComp.textContent = etiquetaComp;

      cabecera.append(tituloComp, badgeComp);
      bloque.append(cabecera);

      if (comprobante.estado === "pendiente_verificacion" && activo) {
        const formComp = document.createElement("form");
        formComp.noValidate = true;

        const idInput = `monto-comp-${comprobante.numeroComprobante}`;
        const label = document.createElement("label");
        label.className = "form-label small fw-semibold";
        label.htmlFor = idInput;
        label.textContent = "Monto verificado en banco (USD)";

        const input = document.createElement("input");
        input.type = "number";
        input.id = idInput;
        input.className = "form-control form-control-sm mb-2";
        input.step = "0.01";
        input.min = "0.01";
        input.required = true;
        const sugerido = pedido.anticipoCentavos && abonado === 0
          ? Math.min(pedido.anticipoCentavos, saldo)
          : saldo;
        if (sugerido > 0) {
          input.value = (sugerido / 100).toFixed(2);
        }

        const fila = document.createElement("div");
        fila.className = "row g-2";

        const col1 = document.createElement("div");
        col1.className = "col-6";
        const btnConfirmar = document.createElement("button");
        btnConfirmar.type = "submit";
        btnConfirmar.className = "btn btn-sm btn-atempo-primary w-100";
        btnConfirmar.textContent = "Confirmar abono";
        col1.append(btnConfirmar);

        const col2 = document.createElement("div");
        col2.className = "col-6";
        const btnRechazar = document.createElement("button");
        btnRechazar.type = "button";
        btnRechazar.className = "btn btn-sm btn-atempo-outline w-100";
        btnRechazar.textContent = "No verificado";
        col2.append(btnRechazar);

        fila.append(col1, col2);
        formComp.append(label, input, fila);

        formComp.addEventListener("submit", (evento) => {
          evento.preventDefault();
          avisoComprobantes.textContent = "";
          const monto = Number.parseFloat(input.value);
          if (!Number.isFinite(monto) || monto <= 0) {
            avisoComprobantes.textContent = "Ingresa un monto verificado mayor a 0.";
            input.focus();
            return;
          }

          comprobante.estado = "verificado";
          comprobante.montoConfirmadoCentavos = Math.round(monto * 100);
          localStorage.setItem(claveComprobante(comprobante), JSON.stringify(comprobante));
          avisoComprobantes.textContent =
            `Abono de ${formatearMonto(comprobante.montoConfirmadoCentavos)} confirmado.`;
          renderizar();
        });

        btnRechazar.addEventListener("click", () => {
          comprobante.estado = "no_verificado";
          comprobante.montoConfirmadoCentavos = null;
          localStorage.setItem(claveComprobante(comprobante), JSON.stringify(comprobante));
          avisoComprobantes.textContent =
            `Comprobante #${comprobante.numeroComprobante} marcado como no verificado.`;
          renderizar();
        });

        bloque.append(formComp);
      } else if (comprobante.estado === "verificado") {
        const detalleMonto = document.createElement("p");
        detalleMonto.className = "small text-muted mb-0";
        detalleMonto.textContent =
          `Abono confirmado: ${formatearMonto(comprobante.montoConfirmadoCentavos)}`;
        bloque.append(detalleMonto);
      }

      listaComprobantes.append(bloque);
    }
  }

  limpiarErroresAlEscribir([campoFecha, campoAnticipo], avisoFechaAnticipo);

  formFechaAnticipo.addEventListener("submit", (evento) => {
    evento.preventDefault();
    avisoFechaAnticipo.textContent = "";

    const datos = cargarDatosPedido();
    if (!datos || !estadosActivos.has(datos.pedido.estado)) {
      return;
    }

    const fecha = campoFecha.value;
    const anticipoUsd = Number.parseFloat(campoAnticipo.value);
    const totalUsd = datos.pedido.totalCentavos / 100;

    let errorAnticipo = "";
    if (!Number.isFinite(anticipoUsd) || anticipoUsd <= 0) {
      errorAnticipo = "Ingresa un anticipo mayor a 0.";
    } else if (anticipoUsd > totalUsd) {
      errorAnticipo = `El anticipo no puede superar ${formatearMonto(datos.pedido.totalCentavos)}.`;
    }

    const errores = [
      [campoFecha, fecha ? "" : "Selecciona una fecha de entrega."],
      [campoAnticipo, errorAnticipo]
    ];

    if (mostrarErrores(errores)) {
      return;
    }

    datos.pedido.fechaEntrega = fecha;
    datos.pedido.anticipoCentavos = Math.round(anticipoUsd * 100);
    guardarPedido(datos.pedido);
    avisoFechaAnticipo.textContent = "Fecha de entrega y anticipo guardados.";
    renderizar();
  });

  formEstado.addEventListener("submit", (evento) => {
    evento.preventDefault();
    avisoEstado.textContent = "";

    const datos = cargarDatosPedido();
    if (!datos || !estadosActivos.has(datos.pedido.estado)) {
      return;
    }

    const { pedido, abonado, saldo } = datos;
    const nuevoEstado = selectEstado.value;
    const recepcion = checkRecepcion.checked;

    if (nuevoEstado === "en_preparacion" || nuevoEstado === "listo") {
      if (!pedido.anticipoCentavos || abonado < pedido.anticipoCentavos) {
        avisoEstado.textContent =
          "Para pasar a este estado primero debes definir y confirmar el anticipo.";
        return;
      }
    }

    if (nuevoEstado === "entregado") {
      if (saldo > 0) {
        avisoEstado.textContent =
          "Para marcar como Entregado el saldo pendiente debe ser USD 0,00.";
        return;
      }
      if (!recepcion) {
        avisoEstado.textContent =
          "Debes marcar la recepción confirmada por el cliente.";
        return;
      }
    }

    pedido.estado = nuevoEstado;
    pedido.recepcionConfirmada = recepcion;
    guardarPedido(pedido);
    avisoEstado.textContent = "Estado del pedido actualizado.";
    renderizar();
  });

  btnCancelar.addEventListener("click", () => {
    bloqueConfirmar.hidden = false;
    avisoCancelacion.textContent = "";
  });

  btnAbortarCancelar.addEventListener("click", () => {
    bloqueConfirmar.hidden = true;
  });

  btnConfirmarCancelar.addEventListener("click", () => {
    const datos = cargarDatosPedido();
    if (!datos || !estadosActivos.has(datos.pedido.estado)) {
      return;
    }
    datos.pedido.estado = "cancelado";
    guardarPedido(datos.pedido);
    bloqueConfirmar.hidden = true;
    avisoCancelacion.textContent = "Cancelación registrada.";
    renderizar();
  });

  renderizar();
}

function iniciarCatalogoAdmin(vista) {
  const contexto = obtenerContextoPropietario(vista);
  if (!contexto) {
    return;
  }

  const { negocio } = contexto;
  const formulario = vista.querySelector("#form-admin-producto");
  const tituloForm = vista.querySelector("#titulo-form-producto");
  const campoId = vista.querySelector("#prod-id");
  const campoNombre = vista.querySelector("#prod-nombre");
  const campoPrecio = vista.querySelector("#prod-precio");
  const campoImagen = vista.querySelector("#prod-imagen");
  const campoAlt = vista.querySelector("#prod-alt");
  const btnCancelarEdicion = vista.querySelector("#btn-cancelar-edicion");
  const aviso = vista.querySelector("#aviso-catalogo-admin");
  const lista = vista.querySelector("#admin-catalogo-lista");
  const vacio = vista.querySelector("#admin-catalogo-vacio");
  const plantilla = vista.querySelector("#plantilla-producto-admin");

  function reiniciarFormulario() {
    formulario.reset();
    campoId.value = "";
    tituloForm.textContent = "Nuevo producto";
    btnCancelarEdicion.hidden = true;
    mostrarError(campoNombre, "");
    mostrarError(campoPrecio, "");
    mostrarError(campoImagen, "");
  }

  function renderizarLista() {
    const productos = leerProductosCatalogo().filter(
      (item) => item.emprendimientoId === negocio.id
    );

    lista.replaceChildren();
    vacio.hidden = productos.length > 0;

    for (const producto of productos) {
      const fila = plantilla.content.cloneNode(true);
      fila.querySelector("[data-nombre]").textContent = producto.nombre;
      fila.querySelector("[data-precio]").textContent =
        formatearMonto(producto.precioCentavos);

      const btnEditar = fila.querySelector("[data-editar]");
      btnEditar.addEventListener("click", () => {
        campoId.value = producto.id;
        campoNombre.value = producto.nombre;
        campoPrecio.value = (producto.precioCentavos / 100).toFixed(2);
        campoAlt.value = producto.textoAlternativo ?? "";
        campoImagen.value = "";
        tituloForm.textContent = "Editar producto";
        btnCancelarEdicion.hidden = false;
        aviso.textContent = "";
        campoNombre.focus();
      });

      const btnEliminar = fila.querySelector("[data-eliminar]");
      btnEliminar.addEventListener("click", () => {
        const restantes = leerProductosCatalogo().filter((item) => item.id !== producto.id);
        guardarProductosCatalogo(restantes);
        if (campoId.value === producto.id) {
          reiniciarFormulario();
        }
        aviso.textContent = `Producto "${producto.nombre}" eliminado.`;
        renderizarLista();
      });

      lista.append(fila);
    }
  }

  function guardarProducto(imagenDataUrl) {
    const nombre = campoNombre.value.trim();
    const precioCentavos = Math.round(Number.parseFloat(campoPrecio.value) * 100);
    const textoAlternativo = campoAlt.value.trim() || nombre;
    const idEditando = campoId.value;

    const catalogo = leerProductosCatalogo();

    if (idEditando) {
      const indice = catalogo.findIndex((item) => item.id === idEditando);
      if (indice !== -1) {
        catalogo[indice] = {
          ...catalogo[indice],
          nombre,
          precioCentavos,
          textoAlternativo,
          imagen: imagenDataUrl ?? catalogo[indice].imagen
        };
      }
    } else {
      catalogo.push({
        id: `PRD-${crypto.randomUUID().slice(0, 8)}`,
        emprendimientoId: negocio.id,
        nombre,
        precioCentavos,
        imagen: imagenDataUrl ?? "",
        textoAlternativo
      });
    }

    try {
      guardarProductosCatalogo(catalogo);
    } catch {
      aviso.textContent = "No se pudo guardar el producto (la imagen puede ser muy pesada).";
      return;
    }

    reiniciarFormulario();
    renderizarLista();
    aviso.textContent = idEditando ? "Producto actualizado." : "Producto guardado en el catálogo.";
  }

  limpiarErroresAlEscribir([campoNombre, campoPrecio, campoAlt], aviso);
  btnCancelarEdicion.addEventListener("click", () => {
    reiniciarFormulario();
    aviso.textContent = "";
  });

  formulario.addEventListener("submit", (evento) => {
    evento.preventDefault();
    aviso.textContent = "";

    const nombre = campoNombre.value.trim();
    const precio = Number.parseFloat(campoPrecio.value);

    const errores = [
      [campoNombre, nombre ? "" : "Ingresa el nombre del producto."],
      [campoPrecio, Number.isFinite(precio) && precio > 0 ? "" : "Ingresa un precio válido mayor a 0."]
    ];

    if (mostrarErrores(errores)) {
      return;
    }

    const archivo = campoImagen.files?.[0];
    if (archivo) {
      if (archivo.size > 500 * 1024) {
        mostrarError(campoImagen, "La imagen no debe superar los 500 KB.");
        campoImagen.focus();
        return;
      }

      const lector = new FileReader();
      lector.onload = () => guardarProducto(String(lector.result));
      lector.onerror = () => {
        aviso.textContent = "No se pudo leer la imagen seleccionada.";
      };
      lector.readAsDataURL(archivo);
      return;
    }

    guardarProducto(null);
  });

  renderizarLista();
}

function iniciarNegocioAdmin(vista) {
  const contexto = obtenerContextoPropietario(vista);
  if (!contexto) {
    return;
  }

  configurarSalida("salir-admin");

  let { negocio } = contexto;
  const formNegocio = vista.querySelector("#form-datos-negocio");
  const campoNombre = vista.querySelector("#negocio-nombre");
  const campoTitular = vista.querySelector("#negocio-titular");
  const campoBanco = vista.querySelector("#negocio-banco");
  const campoCuenta = vista.querySelector("#negocio-numero-cuenta");
  const avisoNegocio = vista.querySelector("#aviso-negocio");

  const formEmpleado = vista.querySelector("#form-vincular-empleado");
  const campoCorreoEmpleado = vista.querySelector("#empleado-correo");
  const avisoEmpleado = vista.querySelector("#aviso-empleado");
  const listaEmpleados = vista.querySelector("#lista-empleados-vinculados");

  campoNombre.value = negocio.nombre ?? "";
  campoTitular.value = negocio.datosBancarios?.titular ?? "";
  campoBanco.value = negocio.datosBancarios?.banco ?? "";
  campoCuenta.value = negocio.datosBancarios?.numeroCuenta ?? "";

  function renderizarEmpleados() {
    const vinculados = obtenerTodasLasCuentas().filter(
      (cuenta) => cuenta.rol === "empleado" && cuenta.emprendimientoId === negocio.id
    );

    if (vinculados.length === 0) {
      listaEmpleados.textContent = "Ningún colaborador vinculado aún.";
      return;
    }

    listaEmpleados.textContent =
      `Vinculados activos: ${vinculados.map((c) => c.correo).join(", ")}`;
  }

  limpiarErroresAlEscribir(
    [campoNombre, campoTitular, campoBanco, campoCuenta],
    avisoNegocio
  );
  limpiarErroresAlEscribir([campoCorreoEmpleado], avisoEmpleado);

  formNegocio.addEventListener("submit", (evento) => {
    evento.preventDefault();
    avisoNegocio.textContent = "";

    const nombre = campoNombre.value.trim();
    const titular = campoTitular.value.trim();
    const banco = campoBanco.value.trim();
    const numeroCuenta = campoCuenta.value.trim();

    const errores = [
      [campoNombre, nombre ? "" : "Ingresa el nombre del emprendimiento."],
      [campoTitular, titular ? "" : "Ingresa el titular de la cuenta."],
      [campoBanco, banco ? "" : "Ingresa la institución bancaria."],
      [campoCuenta, numeroCuenta ? "" : "Ingresa el número de cuenta."]
    ];

    if (mostrarErrores(errores)) {
      return;
    }

    negocio = {
      ...negocio,
      nombre,
      datosBancarios: { banco, titular, numeroCuenta }
    };

    guardarEmprendimiento(negocio);
    avisoNegocio.textContent = "Datos del emprendimiento guardados.";
  });

  formEmpleado.addEventListener("submit", (evento) => {
    evento.preventDefault();
    avisoEmpleado.textContent = "";

    const correo = campoCorreoEmpleado.value.trim().toLowerCase();
    const errorCorreo = errorDeCorreo(
      campoCorreoEmpleado,
      "Ingresa un correo electrónico válido."
    );

    if (mostrarErrores([[campoCorreoEmpleado, errorCorreo]])) {
      return;
    }

    const cuenta = buscarCuenta(correo);
    if (!cuenta) {
      mostrarError(campoCorreoEmpleado, "No existe una cuenta registrada con ese correo.");
      campoCorreoEmpleado.focus();
      return;
    }

    if (cuenta.rol === "propietario") {
      mostrarError(campoCorreoEmpleado, "No se puede vincular una cuenta de propietario.");
      campoCorreoEmpleado.focus();
      return;
    }

    if (cuenta.rol === "empleado" &&
        cuenta.emprendimientoId &&
        cuenta.emprendimientoId !== negocio.id) {
      mostrarError(
        campoCorreoEmpleado,
        "Esta cuenta ya está vinculada a otro emprendimiento."
      );
      campoCorreoEmpleado.focus();
      return;
    }

    const cuentaActualizada = {
      ...cuenta,
      rol: "empleado",
      emprendimientoId: negocio.id
    };

    localStorage.setItem(prefijoCuentas + correo, JSON.stringify(cuentaActualizada));
    formEmpleado.reset();
    renderizarEmpleados();
    avisoEmpleado.textContent = `Colaborador ${correo} vinculado en modo solo lectura.`;
  });

  renderizarEmpleados();
}

/* =========================================================
   INICIALIZACIÓN DE PANTALLAS
   ========================================================= */

inicializarDatosDemo();

const pantallasAtempo = [
  ["form-acceso", iniciarAcceso],
  ["form-registro", iniciarRegistro],
  ["form-catalogo", iniciarCatalogoCliente],
  ["vista-pedidos-cliente", (vista) => {
    configurarSalida("salir-pedidos");
    mostrarPedidosCliente(vista);
    window.addEventListener("pageshow", (evento) => {
      if (evento.persisted) {
        mostrarPedidosCliente(vista);
      }
    });
  }],
  ["vista-detalle-cliente", iniciarDetalleCliente],
  ["vista-pedidos-empleado", (vista) => {
    configurarSalida("salir-empleado");
    mostrarPedidosEmpleado(vista);
    window.addEventListener("pageshow", (evento) => {
      if (evento.persisted) {
        mostrarPedidosEmpleado(vista);
      }
    });
  }],
  ["vista-admin-resumen", (vista) => {
    mostrarResumenAdmin(vista);
    window.addEventListener("pageshow", (evento) => {
      if (evento.persisted) {
        mostrarResumenAdmin(vista);
      }
    });
  }],
  ["vista-admin-pedidos", (vista) => {
    mostrarPedidosAdmin(vista);
    window.addEventListener("pageshow", (evento) => {
      if (evento.persisted) {
        mostrarPedidosAdmin(vista);
      }
    });
  }],
  ["vista-admin-gestionar", iniciarGestionarPedidoAdmin],
  ["vista-admin-catalogo", iniciarCatalogoAdmin],
  ["vista-admin-negocio", iniciarNegocioAdmin]
];

for (const [id, iniciar] of pantallasAtempo) {
  const elemento = document.getElementById(id);
  if (elemento) {
    iniciar(elemento);
  }
}
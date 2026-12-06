const prefijoCuentas = "atempo.cuenta.";
const prefijoPedidos = "atempo.pedido.";
const prefijoComprobantes = "atempo.comprobante.";
const claveSesionAtempo = "atempo.sesion";

const estadosPedido = new Map([
  ["pendiente", ["Pendiente", "badge-pendiente"]],
  ["en_preparacion", ["En preparación", "badge-preparacion"]],
  ["listo", ["Listo", "badge-listo"]],
  ["entregado", ["Entregado", "badge-entregado"]],
  ["cancelado", ["Cancelado", "badge-cancelado"]]
]);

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

function configurarSalida(idEnlace) {
  document.getElementById(idEnlace).addEventListener("click", () => {
    sessionStorage.removeItem(claveSesionAtempo);
  });
}

function leerEmprendimiento(id) {
  const guardado = localStorage.getItem(`atempo.emprendimiento.${id}`);
  return guardado
    ? JSON.parse(guardado)
    : datosDemo.emprendimientos.find((item) => item.id === id);
}

function buscarCuenta(correo) {
  const cuentaDemo = datosDemo.cuentas.find((cuenta) => cuenta.correo === correo);
  if (cuentaDemo) {
    return cuentaDemo;
  }

  const cuentaGuardada = localStorage.getItem(prefijoCuentas + correo);
  return cuentaGuardada ? JSON.parse(cuentaGuardada) : null;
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
  return monedaAtempo.format(centavos / 100);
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

  error.textContent = mensaje;
  campo.classList.toggle("is-invalid", invalido);
  campo.setAttribute("aria-invalid", String(invalido));
}

function limpiarErroresAlEscribir(campos, aviso) {
  for (const campo of campos) {
    campo.addEventListener("input", () => {
      mostrarError(campo, "");
      aviso.textContent = "";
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
      sessionStorage.setItem(claveSesionAtempo, JSON.stringify(sesion));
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

      const prefijoId = rol === "cliente" ? "CLI-" : "PRO-";
      const cuenta = {
        id: prefijoId + crypto.randomUUID(),
        nombre,
        correo,
        contrasena,
        rol,
        emprendimientoId: null
      };

      localStorage.setItem(prefijoCuentas + correo, JSON.stringify(cuenta));
    } catch {
      aviso.textContent = "No se pudo guardar la cuenta de prueba.";
      return;
    }

    window.location.assign("index.html?registro=ok");
  });
}

function iniciarCatalogoCliente(formulario) {
  const sesion = leerSesion();

  if (sesion?.rol !== "cliente" || !sesion.usuarioId) {
    window.location.replace("index.html");
    return;
  }

  configurarSalida("salir-catalogo");

  const negocio = datosDemo.emprendimientos.find((item) => item.id === "EM-001");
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

  let productos;
  try {
    productos = leerProductosDelNegocio();
  } catch {
    aviso.textContent = "No se pudo cargar el catálogo.";
    return;
  }

  function leerProductosDelNegocio() {
    const guardados = localStorage.getItem("atempo.productos");
    const catalogo = guardados ? JSON.parse(guardados) : datosDemo.productos;
    return catalogo.filter((producto) => producto.emprendimientoId === negocio.id);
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

      const id = `AT-${crypto.randomUUID()}`;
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
    const negocio = datosDemo.emprendimientos.find(
      (item) => item.id === pedido.emprendimientoId
    );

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

  window.addEventListener("pageshow", () => mostrarDetalle());
}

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
    const [textoEstado, claseEstado] = estadosPedido.get(pedido.estado);
    const fecha = formatearFechaEntrega(pedido.fechaEntrega);

    tarjeta.querySelector("[data-pedido-id]").textContent = `Pedido #${pedido.id}`;
    tarjeta.querySelector("[data-fecha]").textContent = `Fecha prevista de entrega: ${fecha}`;

    const estado = tarjeta.querySelector("[data-estado]");
    estado.textContent = textoEstado;
    estado.classList.add(claseEstado);

    lista.append(tarjeta);
  }
}

const pantallasAtempo = [
  ["form-acceso", iniciarAcceso],
  ["form-registro", iniciarRegistro],
  ["form-catalogo", iniciarCatalogoCliente],
  ["vista-pedidos-cliente", (vista) => {
    configurarSalida("salir-pedidos");
    window.addEventListener("pageshow", () => mostrarPedidosCliente(vista));
  }],
  ["vista-detalle-cliente", iniciarDetalleCliente],
  ["vista-pedidos-empleado", (vista) => {
    configurarSalida("salir-empleado");
    window.addEventListener("pageshow", () => mostrarPedidosEmpleado(vista));
  }]
];

for (const [id, iniciar] of pantallasAtempo) {
  const elemento = document.getElementById(id);
  if (elemento) {
    iniciar(elemento);
  }
}
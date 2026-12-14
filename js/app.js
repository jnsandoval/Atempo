const prefijoCuentas = "atempo.cuenta.";
const prefijoPedidos = "atempo.pedido.";
const prefijoComprobantes = "atempo.comprobante.";
const claveCatalogoAtempo = "atempo.productos";
const claveSesionAtempo = "atempo.sesion";

const estadosPedido = new Map([
  ["pendiente", ["Pendiente", "badge-pendiente"]],
  ["en_preparacion", ["En preparación", "badge-preparacion"]],
  ["listo", ["Listo", "badge-listo"]],
  ["entregado", ["Entregado", "badge-entregado"]],
  ["cancelado", ["Cancelado", "badge-cancelado"]]
]);

const siguienteEstadoPedido = new Map([
  ["pendiente", "en_preparacion"],
  ["en_preparacion", "listo"],
  ["listo", "entregado"]
]);
const estadosActivos = new Set(siguienteEstadoPedido.keys());
const estadoPorConfirmar = ["Estado por confirmar", "badge-info"];
const estadosComprobante = new Map([
  ["pendiente_verificacion", ["Pendiente de verificación", "badge-por-verificar", "bi-hourglass-split"]],
  ["verificado", ["Verificado", "badge-verificado", "bi-check-circle"]],
  ["no_verificado", ["No verificado", "badge-cancelado", "bi-exclamation-triangle"]]
]);

const modalidadesEntrega = new Map([
  ["domicilio", "Entrega a domicilio"],
  ["retiro", "Retiro en el local"]
]);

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
  const enlace = document.getElementById(idEnlace);
  if (!enlace) {
    return;
  }
  enlace.addEventListener("click", () => {
    sessionStorage.removeItem(claveSesionAtempo);
  });
}

function leerEmprendimiento(id) {
  const guardado = localStorage.getItem(`atempo.emprendimiento.${id}`);
  return guardado
    ? JSON.parse(guardado)
    : datosDemo.emprendimientos.find((item) => item.id === id);
}

function leerCatalogo() {
  const guardado = localStorage.getItem(claveCatalogoAtempo);
  return guardado ? JSON.parse(guardado) : datosDemo.productos;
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

function leerPedido(id) {
  const guardado = id && localStorage.getItem(prefijoPedidos + id);
  const pedido = guardado ? JSON.parse(guardado) : null;
  return pedido?.id === id ? pedido : null;
}

function claveComprobante(emprendimientoId, numero) {
  return `${prefijoComprobantes}${emprendimientoId}.${numero}`;
}

function guardarConBloqueoLocal(clave, guardar) {
  const bloqueos = window.navigator?.locks;
  return bloqueos ? bloqueos.request(clave, guardar) : guardar();
}

function formatearMonto(centavos) {
  return monedaAtempo.format(centavos / 100);
}

function configurarImagenProducto(foto, producto) {
  if (!producto.imagen) {
    foto.remove();
    return;
  }

  foto.alt = producto.textoAlternativo || producto.nombre;
  foto.addEventListener("error", () => foto.remove());
  foto.src = producto.imagen;
}

function formatearFechaEntrega(fecha) {
  return fecha ? fecha.split("-").reverse().join("/") : "Por definir";
}

function mostrarDatosEntrega(lista, entrega) {
  const modalidad = modalidadesEntrega.get(entrega?.modalidad) ?? "Modalidad por definir";
  const datos = [["Modalidad de entrega", modalidad]];
  if (entrega?.modalidad === "domicilio") {
    datos.push(["Dirección", entrega.direccion]);
    if (entrega.referencia) {
      datos.push(["Referencia", entrega.referencia]);
    }
  }

  lista.replaceChildren();
  for (const [etiqueta, valor] of datos) {
    const termino = document.createElement("dt");
    termino.textContent = etiqueta;
    const descripcion = document.createElement("dd");
    descripcion.textContent = valor;
    lista.append(termino, descripcion);
  }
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

function anticipoMinimoDelPedido(pedido) {
  return pedido.anticipoMinimoCentavos ?? pedido.anticipoCentavos;
}

function agruparAbonosPorPedido(pedidos, comprobantes) {
  const abonos = new Map();
  const negociosPorPedido = new Map(pedidos.map((pedido) => [pedido.id, pedido.emprendimientoId]));

  for (const comprobante of comprobantes) {
    const monto = importeConfirmado(comprobante);
    if (monto > 0 && negociosPorPedido.get(comprobante.pedidoId) === comprobante.emprendimientoId) {
      abonos.set(comprobante.pedidoId, (abonos.get(comprobante.pedidoId) ?? 0) + monto);
    }
  }

  return abonos;
}

function comprobantesDelPedido(pedido, comprobantes) {
  return comprobantes.filter((item) => item.pedidoId === pedido.id &&
    item.emprendimientoId === pedido.emprendimientoId)
    .sort((a, b) => (b.fechaReporte ?? "").localeCompare(a.fechaReporte ?? ""));
}

function validarCambioEstado(pedido, destino, abonado, recepcionConfirmada) {
  if (!estadosActivos.has(pedido.estado)) {
    return "El pedido está cerrado y no admite cambios de estado.";
  }
  if (destino === "cancelado") {
    return "";
  }
  if (destino !== siguienteEstadoPedido.get(pedido.estado)) {
    const [siguiente] = estadosPedido.get(siguienteEstadoPedido.get(pedido.estado));
    return `Desde el estado actual, el siguiente paso es ${siguiente}.`;
  }

  if (destino === "en_preparacion") {
    const anticipo = anticipoMinimoDelPedido(pedido);
    if (!Number.isSafeInteger(anticipo) || anticipo <= 0) {
      return "Define un anticipo antes de iniciar la preparación.";
    }
    if (abonado < anticipo) {
      return `Faltan ${formatearMonto(anticipo - abonado)} en abonos verificados para cubrir el anticipo.`;
    }
  }

  if (destino === "entregado") {
    const saldo = calcularSaldo(pedido, abonado);
    if (!Number.isSafeInteger(saldo)) {
      return "No se pudo determinar el saldo del pedido.";
    }
    if (saldo !== 0) {
      return `La entrega requiere saldo cero. El saldo pendiente es ${formatearMonto(saldo)}.`;
    }
    if (!recepcionConfirmada) {
      return "Confirma que el cliente recibió el pedido antes de registrar la entrega.";
    }
  }

  return "";
}

function leerMontoPositivo(valor) {
  if (!/^(?:\d+|\d*\.\d{1,2})$/.test(valor)) {
    return null;
  }

  const [dolares, decimales = ""] = valor.split(".");
  const centavos = Number(dolares + decimales.padEnd(2, "0"));
  return Number.isSafeInteger(centavos) && centavos > 0 ? centavos : null;
}

function fechaEntregaValida(valor) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor) || valor.startsWith("0000-")) {
    return false;
  }

  const fecha = new Date(`${valor}T00:00:00Z`);
  return Number.isFinite(fecha.getTime()) && fecha.toISOString().slice(0, 10) === valor;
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
    if (!campo) continue;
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

function enfocarEnVista(elemento) {
  elemento.focus({ preventScroll: true });
  elemento.scrollIntoView({ block: "center", inline: "nearest" });
}

function mostrarErrores(errores) {
  for (const [campo, mensaje] of errores) {
    mostrarError(campo, mensaje);
  }

  const primerError = errores.find(([, mensaje]) => mensaje);
  if (!primerError) {
    return false;
  }

  enfocarEnVista(primerError[0]);
  return true;
}

function evaluarContrasena(contrasena) {
  const reglas = {
    longitud: contrasena.length >= 8,
    mayuscula: /[A-ZÁÉÍÓÚÑ]/.test(contrasena),
    minuscula: /[a-záéíóúñ]/.test(contrasena),
    numero: /\d/.test(contrasena),
    especial: /[^A-Za-z0-9ÁÉÍÓÚáéíóúÑñ\s]/.test(contrasena)
  };
  const cumplidas = Object.values(reglas).filter(Boolean).length;
  return { reglas, cumplidas, esValida: cumplidas === 5 };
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
  const listaRequisitos = document.getElementById("requisitos-contrasena");
  const barraClave = document.getElementById("clave-barra");
  const nivelClave = document.getElementById("clave-nivel");

  limpiarErroresAlEscribir([campoNombre, campoCorreo, campoContrasena], aviso);

  function actualizarIndicadorClave() {
    const valor = campoContrasena.value;
    const { reglas, cumplidas } = evaluarContrasena(valor);

    if (listaRequisitos) {
      for (const [nombreRegla, ok] of Object.entries(reglas)) {
        const item = listaRequisitos.querySelector(`[data-regla="${nombreRegla}"]`);
        if (item) {
          item.classList.toggle("cumplido", ok);
        }
      }
    }

    if (barraClave && nivelClave) {
      const porcentaje = valor ? (cumplidas / 5) * 100 : 0;
      barraClave.style.width = `${porcentaje}%`;

      if (!valor) {
        barraClave.style.backgroundColor = "#dc2626";
        nivelClave.textContent = "Seguridad de la contraseña: pendiente";
      } else if (cumplidas <= 2) {
        barraClave.style.backgroundColor = "#dc2626";
        nivelClave.textContent = "Seguridad de la contraseña: débil";
      } else if (cumplidas <= 4) {
        barraClave.style.backgroundColor = "#d97706";
        nivelClave.textContent = "Seguridad de la contraseña: casi lista";
      } else {
        barraClave.style.backgroundColor = "#0f766e";
        nivelClave.textContent = "Seguridad de la contraseña: ¡segura!";
      }
    }
  }

  campoContrasena.addEventListener("input", actualizarIndicadorClave);
  actualizarIndicadorClave();

  formulario.addEventListener("submit", (evento) => {
    evento.preventDefault();
    aviso.textContent = "";

    const nombre = campoNombre.value.trim();
    const correo = campoCorreo.value.trim().toLowerCase();
    const contrasena = campoContrasena.value;
    const rol = formulario.elements.rol.value;
    const estadoClave = evaluarContrasena(contrasena);

    let errorContrasena = "";
    if (!contrasena) {
      errorContrasena = "Escribe una contraseña.";
    } else if (!estadoClave.esValida) {
      errorContrasena = "Tu contraseña debe cumplir todos los requisitos marcados abajo (incluido un símbolo especial).";
    }

    const errores = [
      [campoNombre, nombre ? "" : "Escribe tu nombre completo."],
      [campoCorreo, errorDeCorreo(campoCorreo, "Escribe un correo electrónico válido.")],
      [campoContrasena, errorContrasena]
    ];

    if (mostrarErrores(errores)) {
      return;
    }

    if (rol !== "cliente" && rol !== "propietario") {
      aviso.textContent = "Elige si eres Cliente o Propietario.";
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
      aviso.textContent = "No se pudo guardar tu cuenta. Intenta otra vez.";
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
  const anticipo = document.getElementById("catalogo-anticipo");
  const confirmar = document.getElementById("confirmar-pedido");
  const sinSeleccion = document.getElementById("catalogo-sin-seleccion");
  const aviso = document.getElementById("catalogo-aviso");
  const vacio = document.getElementById("catalogo-vacio");
  const modalidadEntrega = formulario.elements.modalidadEntrega;
  const opcionDomicilio = formulario.querySelector("#entrega-domicilio");
  const datosDomicilio = formulario.querySelector("#catalogo-datos-domicilio");
  const campoDireccion = formulario.elements.direccionEntrega;
  const campoReferencia = formulario.elements.referenciaEntrega;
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
    return leerCatalogo().filter((producto) => producto.emprendimientoId === negocio.id);
  }

  function obtenerSeleccion() {
    return productos
      .filter((producto) => (cantidades.get(producto.id) ?? 0) > 0)
      .map((producto) => ({
        productoId: producto.id,
        nombre: producto.nombre,
        cantidad: cantidades.get(producto.id),
        precioUnitarioCentavos: producto.precioCentavos,
        anticipoMinimoUnitarioCentavos: producto.anticipoMinimoCentavos
      }));
  }

  function calcularTotal(seleccion) {
    return seleccion.reduce((suma, producto) => {
      return suma + producto.cantidad * producto.precioUnitarioCentavos;
    }, 0);
  }

  function calcularAnticipo(seleccion) {
    let minimoPorProductos = 0;
    let subtotalSinMinimo = 0;

    for (const { cantidad, anticipoMinimoUnitarioCentavos, precioUnitarioCentavos } of seleccion) {
      if (Number.isSafeInteger(anticipoMinimoUnitarioCentavos) &&
          anticipoMinimoUnitarioCentavos > 0 && anticipoMinimoUnitarioCentavos <= precioUnitarioCentavos) {
        minimoPorProductos += cantidad * anticipoMinimoUnitarioCentavos;
      } else {
        subtotalSinMinimo += cantidad * precioUnitarioCentavos;
      }
    }

    return minimoPorProductos + Math.min(negocio.anticipoMinimoCentavos, subtotalSinMinimo);
  }

  function actualizarTotal() {
    const seleccion = obtenerSeleccion();
    total.value = formatearMonto(calcularTotal(seleccion));
    anticipo.value = formatearMonto(calcularAnticipo(seleccion));
    confirmar.disabled = seleccion.length === 0;
    sinSeleccion.hidden = !confirmar.disabled || productos.length === 0;
  }

  function mostrarProductos() {
    lista.replaceChildren();
    vacio.hidden = productos.length > 0;

    for (const producto of productos) {
      const tarjeta = plantilla.content.cloneNode(true);
      const cantidad = tarjeta.querySelector("[data-cantidad]");
      const restar = tarjeta.querySelector("[data-restar]");
      const sumar = tarjeta.querySelector("[data-sumar]");

      tarjeta.querySelector("[data-nombre]").textContent = producto.nombre;
      tarjeta.querySelector("[data-precio]").textContent =
        formatearMonto(producto.precioCentavos);

      configurarImagenProducto(tarjeta.querySelector("img"), producto);

      restar.setAttribute("aria-label", `Quitar una unidad de ${producto.nombre}`);
      sumar.setAttribute("aria-label", `Añadir una unidad de ${producto.nombre}`);

      let unidades = cantidades.get(producto.id) ?? 0;
      cantidad.textContent = unidades;
      restar.disabled = unidades === 0;

      function cambiarCantidad(cambio) {
        unidades = Math.max(0, unidades + cambio);
        cantidades.set(producto.id, unidades);
        cantidad.textContent = unidades;
        if (unidades === 0 && document.activeElement === restar) {
          sumar.focus();
        }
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

  function actualizarDatosDomicilio() {
    const domicilio = opcionDomicilio.checked;
    datosDomicilio.hidden = !domicilio;
    campoDireccion.disabled = !domicilio;
    campoDireccion.required = domicilio;
    campoReferencia.disabled = !domicilio;
    mostrarError(opcionDomicilio, "");
    if (!domicilio) {
      mostrarError(campoDireccion, "");
    }
  }

  formulario.querySelector("#catalogo-modalidad-entrega").addEventListener("change", actualizarDatosDomicilio);
  window.addEventListener("pageshow", actualizarDatosDomicilio);
  limpiarErroresAlEscribir([campoDireccion], aviso);
  actualizarDatosDomicilio();

  formulario.addEventListener("submit", (evento) => {
    evento.preventDefault();

    const seleccion = obtenerSeleccion();
    if (confirmar.disabled || seleccion.length === 0) {
      return;
    }

    const modalidad = modalidadEntrega.value;
    const domicilio = modalidad === "domicilio";
    const direccion = campoDireccion.value.trim();
    if (mostrarErrores([
      [opcionDomicilio, modalidadesEntrega.has(modalidad) ? "" : "Elige cómo quieres recibir tu pedido."],
      [campoDireccion, domicilio && !direccion ? "Ingresa la dirección de entrega." : ""]
    ])) {
      return;
    }

    const entrega = domicilio
      ? { modalidad, direccion, referencia: campoReferencia.value.trim() }
      : { modalidad };
    let id;
    try {
      const productosVigentes = leerProductosDelNegocio();
      const catalogoCambio = seleccion.some((linea) => {
        const vigente = productosVigentes.find((item) => item.id === linea.productoId);
        return !vigente || vigente.nombre !== linea.nombre ||
          vigente.precioCentavos !== linea.precioUnitarioCentavos ||
          vigente.anticipoMinimoCentavos !== linea.anticipoMinimoUnitarioCentavos;
      });

      if (catalogoCambio) {
        productos = productosVigentes;
        mostrarProductos();
        aviso.textContent = "El catálogo cambió. Revisa la selección y confirma de nuevo.";
        return;
      }

      const totalCentavos = calcularTotal(seleccion);
      if (!Number.isSafeInteger(totalCentavos) || totalCentavos <= 0) {
        aviso.textContent = "El total del pedido está fuera del rango admitido.";
        return;
      }

      id = `AT-${crypto.randomUUID()}`;
      const pedido = {
        id,
        clienteId: sesion.usuarioId,
        emprendimientoId: negocio.id,
        productos: seleccion,
        totalCentavos,
        estado: "pendiente",
        fechaRegistro: new Date().toISOString(),
        fechaEntrega: null,
        entrega,
        anticipoMinimoCentavos: calcularAnticipo(seleccion),
        recepcionConfirmada: false
      };

      localStorage.setItem(prefijoPedidos + id, JSON.stringify(pedido));
    } catch {
      aviso.textContent = "No se pudo guardar el pedido. Inténtalo de nuevo.";
      return;
    }

    confirmar.disabled = true;
    window.location.assign(`cliente-detalle.html?id=${encodeURIComponent(id)}`);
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

  const abonosPorPedido = agruparAbonosPorPedido(pedidos, comprobantes);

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
    tarjeta.querySelector("[data-fecha]").textContent = fecha;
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

function mostrarEstadoComprobante(etiquetaEstado, estado) {
  const [texto, clase, icono = "bi-question-circle"] = estadosComprobante.get(estado) ?? estadoPorConfirmar;
  etiquetaEstado.classList.add(clase);
  etiquetaEstado.querySelector(".bi").classList.add(icono);
  etiquetaEstado.querySelector("[data-texto-estado]").textContent = texto;
}

function iniciarDetalleCliente(vista) {
  const idPedido = new URLSearchParams(window.location.search).get("id");
  const contenido = vista.querySelector("#detalle-contenido");
  const mensaje = vista.querySelector("#detalle-mensaje");
  const formulario = vista.querySelector("#form-comprobante");
  const campoMonto = vista.querySelector("#monto-transferido");
  const campoNumero = vista.querySelector("#numero-comprobante");
  const aviso = vista.querySelector("#aviso-comprobante");
  const listaComprobantes = vista.querySelector("#detalle-comprobantes");
  const plantilla = vista.querySelector("#plantilla-comprobante-cliente");

  function condicionDePago(pedido, cuenta, saldo) {
    if (!estadosActivos.has(pedido.estado)) {
      return "Este pedido está cerrado.";
    }
    if (saldo === 0) {
      return "El pago del pedido está completo.";
    }
    const anticipo = anticipoMinimoDelPedido(pedido);
    if (!Number.isSafeInteger(anticipo) || anticipo <= 0) {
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
      const pedido = leerPedido(idPedido);

      if (!pedido || pedido.clienteId !== sesion.usuarioId) {
        contenido.hidden = true;
        mensaje.textContent = "No se encontró este pedido en tu cuenta.";
        return null;
      }

      const negocio = leerEmprendimiento(pedido.emprendimientoId);
      const cuenta = negocio?.datosBancarios;

      const comprobantes = comprobantesDelPedido(pedido, leerRegistrosAtempo(prefijoComprobantes));

      const abonado = comprobantes.reduce(
        (suma, item) => suma + importeConfirmado(item), 0
      );
      const saldo = calcularSaldo(pedido, abonado);
      const condicion = condicionDePago(pedido, cuenta, saldo);
      const minimoTransferencia = abonado > 0 ? 1 : anticipoMinimoDelPedido(pedido);

      return { pedido, negocio, cuenta, comprobantes, abonado, saldo, condicion, minimoTransferencia };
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

    const { pedido, negocio, cuenta, comprobantes, abonado, saldo, condicion, minimoTransferencia } = detalle;
    const [textoEstado, claseEstado] = estadosPedido.get(pedido.estado) ?? estadoPorConfirmar;
    const fecha = formatearFechaEntrega(pedido.fechaEntrega);

    contenido.hidden = false;
    vista.querySelector("#detalle-titulo").textContent = `Pedido #${pedido.id}`;
    vista.querySelector("#detalle-negocio").textContent =
      negocio?.nombre ?? pedido.emprendimientoId;
    vista.querySelector("#detalle-fecha").textContent = fecha;
    mostrarDatosEntrega(vista.querySelector("[data-datos-entrega]"), pedido.entrega);
    vista.querySelector("#detalle-total").textContent = formatearMonto(pedido.totalCentavos);
    const anticipo = anticipoMinimoDelPedido(pedido);
    vista.querySelector("#detalle-anticipo").textContent = anticipo == null
      ? "Por definir"
      : formatearMonto(anticipo);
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
    if (!condicion) {
      vista.querySelector("#detalle-banco").textContent = cuenta.banco;
      vista.querySelector("#detalle-titular").textContent = cuenta.titular;
      vista.querySelector("#detalle-numero-cuenta").textContent = cuenta.numeroCuenta;
      campoMonto.min = (minimoTransferencia / 100).toFixed(2);
      campoMonto.max = (saldo / 100).toFixed(2);
      vista.querySelector("#ayuda-monto-transferido").textContent =
        `Ingresa entre ${formatearMonto(minimoTransferencia)} y ${formatearMonto(saldo)}.`;
    }

    listaComprobantes.replaceChildren();
    vista.querySelector("#detalle-sin-comprobantes").hidden = comprobantes.length > 0;

    for (const comprobante of comprobantes) {
      const item = plantilla.content.cloneNode(true);
      item.querySelector("[data-numero]").textContent = `Comprobante #${comprobante.numeroComprobante}`;
      mostrarEstadoComprobante(item.querySelector("[data-estado]"), comprobante.estado);
      const importe = comprobante.montoReportadoCentavos ?? importeConfirmado(comprobante);
      const monto = item.querySelector("[data-importe]");
      if (importe > 0) {
        const concepto = comprobante.montoReportadoCentavos == null ? "Importe confirmado" : "Monto reportado";
        monto.textContent = `${concepto}: ${formatearMonto(importe)}`;
        monto.hidden = false;
      }
      listaComprobantes.append(item);
    }
  }

  limpiarErroresAlEscribir([campoMonto, campoNumero], aviso);

  formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    aviso.textContent = "";

    const montoReportadoCentavos = leerMontoPositivo(campoMonto.value);
    const numero = campoNumero.value.trim();
    if (mostrarErrores([
      [campoMonto, montoReportadoCentavos === null ? "Ingresa un monto positivo con un máximo de dos decimales." : ""],
      [campoNumero, numero ? "" : "Ingresa el número del comprobante."]
    ])) {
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
    const clave = claveComprobante(pedido.emprendimientoId, numero);

    try {
      const guardado = await guardarConBloqueoLocal(prefijoComprobantes + pedido.emprendimientoId, () => {
        const vigente = leerDetalle();
        if (!vigente || vigente.condicion) {
          mostrarDetalle(vigente);
          return false;
        }
        if (localStorage.getItem(clave) !== null) {
          mostrarErrores([[campoNumero, "Este comprobante ya fue reportado para el emprendimiento."]]);
          return false;
        }

        const { minimoTransferencia, saldo } = vigente;
        const errorMonto = montoReportadoCentavos < minimoTransferencia
          ? `El primer abono debe cubrir el mínimo de ${formatearMonto(minimoTransferencia)}.`
          : montoReportadoCentavos > saldo
            ? `El monto transferido no puede superar el saldo vigente de ${formatearMonto(saldo)}.`
            : "";
        if (errorMonto) {
          mostrarDetalle(vigente);
          mostrarErrores([[campoMonto, errorMonto]]);
          return false;
        }

        localStorage.setItem(clave, JSON.stringify({
          pedidoId: pedido.id,
          emprendimientoId: pedido.emprendimientoId,
          numeroComprobante: numero,
          medioPago: "transferencia_bancaria",
          estado: "pendiente_verificacion",
          montoReportadoCentavos,
          montoConfirmadoCentavos: null,
          fechaReporte: new Date().toISOString()
        }));
        return true;
      });
      if (!guardado) {
        return;
      }
    } catch {
      aviso.textContent = "No se pudo guardar el comprobante. Inténtalo de nuevo.";
      return;
    }

    formulario.reset();
    mostrarDetalle();
    aviso.textContent = "Comprobante reportado. Queda pendiente de verificación.";
    enfocarEnVista(aviso);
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
    tarjeta.querySelector("[data-fecha]").textContent = fecha;

    const estado = tarjeta.querySelector("[data-estado]");
    estado.textContent = textoEstado;
    estado.classList.add(claseEstado);

    lista.append(tarjeta);
  }
}

function mostrarResumenPropietario(vista, pedidos, abonos) {
  const conteos = new Map(Array.from(estadosPedido.keys(), (estado) => [estado, 0]));
  let abonosConfirmados = 0;
  let saldoPorCobrar = 0;

  for (const pedido of pedidos) {
    const estado = estadosPedido.has(pedido.estado) ? pedido.estado : null;
    conteos.set(estado, (conteos.get(estado) ?? 0) + 1);

    if (estadosActivos.has(estado)) {
      const abonado = abonos.get(pedido.id) ?? 0;
      abonosConfirmados += abonado;
      saldoPorCobrar += calcularSaldo(pedido, abonado);
    }
  }

  vista.querySelector("#resumen-abonos").textContent = formatearMonto(abonosConfirmados);
  vista.querySelector("#resumen-saldo").textContent = formatearMonto(saldoPorCobrar);

  const lista = vista.querySelector("#resumen-estados");
  const plantilla = vista.querySelector("#plantilla-resumen-estado");
  lista.replaceChildren();

  for (const [estado, cantidad] of conteos) {
    const fila = plantilla.content.cloneNode(true);
    const [etiqueta, clase] = estadosPedido.get(estado) ?? estadoPorConfirmar;
    const contador = fila.querySelector("[data-cantidad]");
    fila.querySelector("[data-estado]").textContent = etiqueta;
    contador.textContent = cantidad === 1 ? "1 pedido" : `${cantidad} pedidos`;
    contador.classList.add(clase);
    lista.append(fila);
  }
}

function mostrarPedidosPropietario(vista, pedidos, abonos) {
  if (pedidos.length === 0) {
    return "Tu emprendimiento todavía no tiene pedidos.";
  }

  const lista = vista.querySelector("#propietario-pedidos");
  const plantilla = vista.querySelector("#plantilla-pedido-propietario");
  lista.replaceChildren();
  pedidos.sort((a, b) => (b.fechaRegistro ?? "").localeCompare(a.fechaRegistro ?? ""));

  for (const pedido of pedidos) {
    const tarjeta = plantilla.content.cloneNode(true);
    const [etiqueta, clase] = estadosPedido.get(pedido.estado) ?? estadoPorConfirmar;
    const estado = tarjeta.querySelector("[data-estado]");
    estado.textContent = etiqueta;
    estado.classList.add(clase);

    tarjeta.querySelector("[data-pedido-id]").textContent = `Pedido #${pedido.id}`;
    tarjeta.querySelector("[data-fecha]").textContent = formatearFechaEntrega(pedido.fechaEntrega);
    tarjeta.querySelector("[data-total]").textContent = formatearMonto(pedido.totalCentavos);
    tarjeta.querySelector("[data-saldo]").textContent = formatearMonto(
      calcularSaldo(pedido, abonos.get(pedido.id) ?? 0)
    );

    const detalle = tarjeta.querySelector("[data-detalle]");
    detalle.href = `admin-gestionar.html?id=${encodeURIComponent(pedido.id)}`;
    detalle.setAttribute("aria-label", `Ver detalle del pedido ${pedido.id}`);
    lista.append(tarjeta);
  }
}

function mostrarComprobantesPropietario(vista, comprobantes) {
  const lista = vista.querySelector("#propietario-comprobantes");
  const plantilla = vista.querySelector("#plantilla-comprobante-propietario");
  const aviso = vista.querySelector("#propietario-aviso-comprobante");
  lista.replaceChildren();
  vista.querySelector("#propietario-sin-comprobantes").hidden = comprobantes.length > 0;
  vista.querySelector("#propietario-ayuda-comprobantes").hidden =
    !comprobantes.some((comprobante) => comprobante.estado === "pendiente_verificacion");

  for (const [indice, comprobante] of comprobantes.entries()) {
    const fila = plantilla.content.cloneNode(true);
    fila.querySelector("[data-numero]").textContent = `Comprobante #${comprobante.numeroComprobante}`;
    mostrarEstadoComprobante(fila.querySelector("[data-estado]"), comprobante.estado);

    const montoReportado = comprobante.montoReportadoCentavos;
    const importeReportado = fila.querySelector("[data-importe-reportado]");
    importeReportado.hidden = montoReportado == null;
    if (!importeReportado.hidden) {
      importeReportado.textContent = `Monto reportado: ${formatearMonto(montoReportado)}`;
    }

    const monto = importeConfirmado(comprobante);
    const importe = fila.querySelector("[data-importe]");
    importe.hidden = monto === 0 || monto === montoReportado;
    importe.textContent = monto > 0 ? `Importe confirmado: ${formatearMonto(monto)}` : "";

    if (comprobante.estado === "pendiente_verificacion") {
      const formulario = fila.querySelector("form");
      formulario.dataset.numeroComprobante = comprobante.numeroComprobante;
      formulario.hidden = false;

      if (montoReportado == null) {
        formulario.querySelector("[data-verificacion-manual]").hidden = false;
        const campoMonto = formulario.querySelector("[data-monto]");
        const error = formulario.querySelector("[data-error]");
        campoMonto.id = `monto-verificado-${indice}`;
        error.id = `error-${campoMonto.id}`;
        campoMonto.setAttribute("aria-describedby", error.id);
        formulario.querySelector("[data-etiqueta]").htmlFor = campoMonto.id;
        limpiarErroresAlEscribir([campoMonto], aviso);
      }
    }

    lista.append(fila);
  }
}

function mostrarAccionesEstadoPropietario(vista, pedido, abonado) {
  const destino = siguienteEstadoPedido.get(pedido.estado);
  const formulario = vista.querySelector("#propietario-form-estado");
  const avanzar = vista.querySelector("#propietario-avanzar-estado");
  const aviso = vista.querySelector("#propietario-aviso-estado");
  const bloqueoPreparacion = destino === "en_preparacion"
    ? validarCambioEstado(pedido, destino, abonado, false)
    : "";
  formulario.hidden = !destino;
  avanzar.disabled = Boolean(bloqueoPreparacion);
  vista.querySelector("#propietario-confirmar-recepcion").hidden = destino !== "entregado";
  vista.querySelector("#recepcion-confirmada").checked = pedido.recepcionConfirmada === true;

  if (destino) {
    const [etiqueta] = estadosPedido.get(destino);
    avanzar.value = destino;
    avanzar.textContent = destino === "entregado" ? "Marcar como Entregado" : `Pasar a ${etiqueta}`;
  }
  aviso.textContent = destino ? bloqueoPreparacion : "El pedido está cerrado y no admite cambios de estado.";

  const historial = pedido.historialEstados ?? [];
  const lista = vista.querySelector("#propietario-historial-estados");
  lista.replaceChildren();
  vista.querySelector("#propietario-sin-historial").hidden = historial.length > 0;

  for (const cambio of historial) {
    const [anterior] = estadosPedido.get(cambio.estadoAnterior) ?? estadoPorConfirmar;
    const [actual] = estadosPedido.get(cambio.estado) ?? estadoPorConfirmar;
    const fecha = new Date(cambio.fecha).toLocaleString("es-EC", { timeZone: "America/Guayaquil" });
    const motivo = cambio.motivo === "solicitud_cliente" ? " · Solicitud del cliente" : "";
    const item = document.createElement("li");
    item.textContent = `${anterior} → ${actual} · ${fecha}${motivo}`;
    lista.append(item);
  }
}

function mostrarDetallePropietario(vista, pedidos, abonos, comprobantes) {
  const id = new URLSearchParams(window.location.search).get("id");
  const pedido = id && pedidos.find((registro) => registro.id === id);
  if (!pedido) {
    return "No se encontró este pedido en tu emprendimiento.";
  }

  const abonado = abonos.get(pedido.id) ?? 0;
  const cliente = datosDemo.cuentas.find((cuenta) => cuenta.id === pedido.clienteId) ??
    leerRegistrosAtempo(prefijoCuentas).find((cuenta) => cuenta.id === pedido.clienteId);
  const [etiqueta, clase] = estadosPedido.get(pedido.estado) ?? estadoPorConfirmar;
  const estado = vista.querySelector("#propietario-pedido-estado");
  estado.className = `badge-estado ${clase}`;
  estado.textContent = etiqueta;

  vista.querySelector("#propietario-pedido-id").textContent = `Pedido #${pedido.id}`;
  vista.querySelector("#propietario-pedido-cliente").textContent =
    cliente?.nombre ?? pedido.clienteId ?? "Por confirmar";
  vista.querySelector("#propietario-pedido-fecha").textContent =
    formatearFechaEntrega(pedido.fechaEntrega);
  mostrarDatosEntrega(vista.querySelector("[data-datos-entrega]"), pedido.entrega);
  const anticipo = anticipoMinimoDelPedido(pedido);
  vista.querySelector("#propietario-pedido-anticipo").textContent = anticipo == null
    ? "Por definir"
    : formatearMonto(anticipo);
  vista.querySelector("#propietario-pedido-recepcion").textContent = pedido.recepcionConfirmada
    ? "Confirmada"
    : "Por confirmar";
  vista.querySelector("#propietario-pedido-total").textContent = formatearMonto(pedido.totalCentavos);
  vista.querySelector("#propietario-pedido-abonos").textContent = formatearMonto(abonado);
  vista.querySelector("#propietario-pedido-saldo").textContent =
    formatearMonto(calcularSaldo(pedido, abonado));
  vista.querySelector("#propietario-etiqueta-saldo").textContent =
    pedido.estado === "cancelado" ? "Saldo al cierre" : "Saldo pendiente";
  vista.querySelector("#fecha-entrega").value = pedido.fechaEntrega ?? "";
  const anticipoManual = pedido.anticipoMinimoCentavos == null;
  vista.querySelector("#propietario-anticipo-anterior").hidden = !anticipoManual;
  vista.querySelector("#propietario-guardar-entrega").textContent =
    anticipoManual ? "Guardar fecha y anticipo" : "Guardar fecha de entrega";
  const campoAnticipo = vista.querySelector("#monto-anticipo");
  campoAnticipo.disabled = !anticipoManual;
  campoAnticipo.value = anticipoManual && anticipo != null ? (anticipo / 100).toFixed(2) : "";
  campoAnticipo.max = (pedido.totalCentavos / 100).toFixed(2);

  const lista = vista.querySelector("#propietario-pedido-productos");
  lista.replaceChildren();

  for (const producto of pedido.productos ?? []) {
    const item = document.createElement("li");
    item.className = "list-group-item px-0 small text-break";
    item.textContent = `${producto.cantidad} × ${producto.nombre} · ${formatearMonto(producto.precioUnitarioCentavos)} por unidad`;
    lista.append(item);
  }

  vista.querySelector("#propietario-pedido-sin-productos").hidden = lista.childElementCount > 0;
  mostrarComprobantesPropietario(vista, comprobantesDelPedido(pedido, comprobantes));
  mostrarAccionesEstadoPropietario(vista, pedido, abonado);
}

function configurarDetallePropietario(vista, cargarVista) {
  const idPedido = new URLSearchParams(window.location.search).get("id");
  const formularioEntrega = vista.querySelector("#propietario-form-entrega");
  const fecha = vista.querySelector("#fecha-entrega");
  const anticipo = vista.querySelector("#monto-anticipo");
  const avisoEntrega = vista.querySelector("#propietario-aviso-entrega");
  const avisoComprobante = vista.querySelector("#propietario-aviso-comprobante");
  const avisoEstado = vista.querySelector("#propietario-aviso-estado");

  function leerPedidoDeLaSesion() {
    const sesion = leerSesion();
    if (sesion?.rol !== "propietario" || !sesion.usuarioId || !sesion.emprendimientoId) {
      return null;
    }
    const pedido = leerPedido(idPedido);
    return pedido?.emprendimientoId === sesion.emprendimientoId ? pedido : null;
  }

  limpiarErroresAlEscribir([fecha, anticipo], avisoEntrega);

  vista.querySelector("#propietario-form-estado").addEventListener("submit", (evento) => {
    evento.preventDefault();
    const destino = evento.submitter?.value;
    const recepcionConfirmada = vista.querySelector("#recepcion-confirmada").checked;
    let aviso;

    try {
      const pedido = leerPedidoDeLaSesion();
      if (!pedido) {
        cargarVista();
        return;
      }

      const comprobantes = leerRegistrosAtempo(prefijoComprobantes);
      const abonado = agruparAbonosPorPedido([pedido], comprobantes).get(pedido.id) ?? 0;
      aviso = validarCambioEstado(pedido, destino, abonado, recepcionConfirmada);

      if (!aviso) {
        const cambio = {
          estadoAnterior: pedido.estado,
          estado: destino,
          fecha: new Date().toISOString(),
          usuarioId: leerSesion().usuarioId
        };
        if (destino === "cancelado") {
          cambio.motivo = "solicitud_cliente";
        }

        localStorage.setItem(prefijoPedidos + pedido.id, JSON.stringify({
          ...pedido,
          estado: destino,
          recepcionConfirmada: destino === "entregado" ? true : pedido.recepcionConfirmada,
          historialEstados: [...(pedido.historialEstados ?? []), cambio]
        }));
        cargarVista();
        const [etiqueta] = estadosPedido.get(destino);
        aviso = `El pedido quedó en estado ${etiqueta}.`;
      }
    } catch {
      aviso = "No se pudo guardar el cambio de estado del pedido.";
    }

    avisoEstado.textContent = aviso;
    enfocarEnVista(avisoEstado);
  });

  formularioEntrega.addEventListener("submit", (evento) => {
    evento.preventDefault();
    avisoEntrega.textContent = "";

    try {
      const pedido = leerPedidoDeLaSesion();
      if (!pedido) {
        cargarVista();
        return;
      }

      const fechaEntrega = fecha.value;
      const errores = [[fecha, fechaEntregaValida(fechaEntrega) ? "" : "Ingresa una fecha de entrega válida."]];
      const anticipoManual = pedido.anticipoMinimoCentavos == null;
      if (anticipoManual) {
        const anticipoCentavos = leerMontoPositivo(anticipo.value);
        errores.push([anticipo, anticipoCentavos === null || anticipoCentavos > pedido.totalCentavos
          ? "Ingresa un anticipo positivo de hasta el total del pedido, con un máximo de dos decimales."
          : ""]);
        pedido.anticipoCentavos = anticipoCentavos;
      }

      if (mostrarErrores(errores)) {
        return;
      }

      localStorage.setItem(prefijoPedidos + pedido.id, JSON.stringify({ ...pedido, fechaEntrega }));
      cargarVista();
      avisoEntrega.textContent = anticipoManual
        ? "Fecha de entrega y anticipo guardados."
        : "Fecha de entrega guardada.";
      enfocarEnVista(avisoEntrega);
    } catch {
      avisoEntrega.textContent = "No se pudieron guardar los datos de entrega.";
    }
  });

  vista.querySelector("#propietario-comprobantes").addEventListener("submit", async (evento) => {
    evento.preventDefault();
    avisoComprobante.textContent = "";
    const formulario = evento.target;
    const numero = formulario.dataset.numeroComprobante;
    const verificar = evento.submitter?.value !== "no_verificado";
    const campoMonto = formulario.querySelector("[data-monto]");
    const montoManual = leerMontoPositivo(campoMonto.value);

    function revisar() {
      const pedido = leerPedidoDeLaSesion();
      if (!pedido) {
        cargarVista();
        return;
      }

      const clave = claveComprobante(pedido.emprendimientoId, numero);
      const comprobante = JSON.parse(localStorage.getItem(clave));
      if (comprobante?.pedidoId !== pedido.id ||
          comprobante.emprendimientoId !== pedido.emprendimientoId ||
          comprobante.numeroComprobante !== numero) {
        return "No se encontró este comprobante en el pedido.";
      }
      if (comprobante.estado !== "pendiente_verificacion") {
        return "Este comprobante ya fue revisado.";
      }

      const monto = verificar ? (comprobante.montoReportadoCentavos ?? montoManual) : null;
      if (verificar) {
        if (comprobante.montoReportadoCentavos == null && montoManual === null) {
          mostrarErrores([[campoMonto, "Ingresa un importe positivo con un máximo de dos decimales."]]);
          return;
        }
        if (!Number.isSafeInteger(monto) || monto <= 0) {
          return "El monto reportado de este comprobante no es válido.";
        }

        const comprobantes = leerRegistrosAtempo(prefijoComprobantes);
        const abonado = agruparAbonosPorPedido([pedido], comprobantes).get(pedido.id) ?? 0;
        const saldo = calcularSaldo(pedido, abonado);
        if (!Number.isSafeInteger(saldo)) {
          return "No se pudo comprobar el saldo vigente del pedido.";
        }
        if (monto > saldo) {
          const exceso = `El abono supera el saldo vigente de ${formatearMonto(saldo)}.`;
          if (comprobante.montoReportadoCentavos == null) {
            mostrarErrores([[campoMonto, exceso]]);
            return;
          }
          return exceso;
        }
      }

      localStorage.setItem(clave, JSON.stringify({
        ...comprobante,
        estado: verificar ? "verificado" : "no_verificado",
        montoConfirmadoCentavos: monto
      }));
      return verificar ? "Abono confirmado." : "Comprobante marcado como no verificado.";
    }

    try {
      const emprendimientoId = leerSesion()?.emprendimientoId;
      const aviso = await guardarConBloqueoLocal(prefijoComprobantes + emprendimientoId, revisar);
      if (aviso) {
        cargarVista();
        avisoComprobante.textContent = aviso;
        enfocarEnVista(avisoComprobante);
      }
    } catch {
      avisoComprobante.textContent = "No se pudo guardar la revisión del comprobante.";
    }
  });
}

function configurarCatalogoPropietario(vista) {
  const formulario = vista.querySelector("#propietario-form-producto");
  const lista = vista.querySelector("#propietario-productos");
  const plantilla = vista.querySelector("#plantilla-producto-propietario");
  const nombre = vista.querySelector("#prod-nombre");
  const precio = vista.querySelector("#prod-precio");
  const anticipo = vista.querySelector("#prod-anticipo");
  const textoAlternativo = vista.querySelector("#prod-alt");
  const guardar = vista.querySelector("#prod-guardar");
  const cancelar = vista.querySelector("#prod-cancelar");
  const aviso = vista.querySelector("#prod-aviso");
  const campos = [nombre, precio, anticipo];
  let productoId = null;

  function valorEnDolares(centavos) {
    const digitos = String(centavos).padStart(3, "0");
    return `${digitos.slice(0, -2)}.${digitos.slice(-2)}`;
  }

  function editarProducto(producto) {
    productoId = producto?.id ?? null;
    for (const campo of campos) {
      mostrarError(campo, "");
    }
    aviso.textContent = "";
    formulario.reset();
    vista.querySelector("#titulo-editor-producto").textContent = producto ? "Editar producto" : "Nuevo producto";
    cancelar.hidden = !producto;
    vista.querySelector("#prod-imagen-existente").hidden = !producto?.imagen;

    if (producto) {
      nombre.value = producto.nombre;
      precio.value = valorEnDolares(producto.precioCentavos);
      textoAlternativo.value = producto.textoAlternativo ?? "";
      if (producto.anticipoMinimoCentavos != null) {
        anticipo.value = valorEnDolares(producto.anticipoMinimoCentavos);
      }
    }
  }

  function mostrarCatalogo(emprendimientoId) {
    const productos = leerCatalogo().filter((producto) => producto.emprendimientoId === emprendimientoId);
    lista.replaceChildren();
    vista.querySelector("#propietario-catalogo-vacio").hidden = productos.length > 0;

    for (const producto of productos) {
      const fila = plantilla.content.cloneNode(true);
      configurarImagenProducto(fila.querySelector("img"), producto);
      fila.querySelector("[data-nombre]").textContent = producto.nombre;
      fila.querySelector("[data-precio]").textContent = formatearMonto(producto.precioCentavos);
      fila.querySelector("[data-anticipo]").textContent = producto.anticipoMinimoCentavos == null
        ? "Anticipo según el mínimo del emprendimiento"
        : `Anticipo por unidad: ${formatearMonto(producto.anticipoMinimoCentavos)}`;
      const boton = fila.querySelector("[data-editar-producto]");
      boton.dataset.editarProducto = producto.id;
      boton.setAttribute("aria-label", `Editar ${producto.nombre}`);
      lista.append(fila);
    }
  }

  limpiarErroresAlEscribir(campos, aviso);

  lista.addEventListener("click", (evento) => {
    const boton = evento.target.closest("[data-editar-producto]");
    const sesion = leerSesion();
    if (!boton || guardar.disabled || sesion?.rol !== "propietario" || !sesion.usuarioId || !sesion.emprendimientoId) {
      return;
    }

    try {
      const producto = leerCatalogo().find((item) => item.id === boton.dataset.editarProducto &&
        item.emprendimientoId === sesion.emprendimientoId);
      if (!producto) {
        aviso.textContent = "El producto ya no está disponible en tu catálogo.";
        return;
      }
      editarProducto(producto);
      nombre.focus();
    } catch {
      aviso.textContent = "No se pudo abrir el producto.";
    }
  });

  cancelar.addEventListener("click", () => {
    if (!guardar.disabled) {
      editarProducto(null);
      nombre.focus();
    }
  });

  formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const sesion = leerSesion();
    if (guardar.disabled || sesion?.rol !== "propietario" || !sesion.usuarioId || !sesion.emprendimientoId) {
      return;
    }

    aviso.textContent = "";
    const nombreProducto = nombre.value.trim();
    const precioCentavos = leerMontoPositivo(precio.value);
    const anticipoMinimoCentavos = leerMontoPositivo(anticipo.value);
    const errorAnticipo = anticipoMinimoCentavos === null
      ? "Ingresa un anticipo positivo con un máximo de dos decimales."
      : precioCentavos !== null && anticipoMinimoCentavos > precioCentavos
        ? "El anticipo por unidad no puede superar el precio unitario."
        : "";

    if (mostrarErrores([
      [nombre, nombreProducto ? "" : "Ingresa el nombre del producto."],
      [precio, precioCentavos === null ? "Ingresa un precio positivo con un máximo de dos decimales." : ""],
      [anticipo, errorAnticipo]
    ])) {
      return;
    }

    const idEdicion = productoId;
    const { emprendimientoId, usuarioId } = sesion;
    const textoAlt = textoAlternativo.value.trim();
    guardar.disabled = true;

    try {
      const guardado = await guardarConBloqueoLocal(claveCatalogoAtempo, () => {
        const vigente = leerSesion();
        if (vigente?.rol !== "propietario" || vigente.usuarioId !== usuarioId ||
            vigente.emprendimientoId !== emprendimientoId) {
          return false;
        }

        const productos = [...leerCatalogo()];
        const indice = idEdicion === null ? productos.length : productos.findIndex((producto) =>
          producto.id === idEdicion && producto.emprendimientoId === emprendimientoId);
        if (indice < 0) {
          return false;
        }

        const producto = {
          ...productos[indice],
          id: idEdicion ?? `PRD-${crypto.randomUUID()}`,
          emprendimientoId,
          nombre: nombreProducto,
          precioCentavos,
          anticipoMinimoCentavos
        };
        if (producto.imagen) {
          producto.textoAlternativo = textoAlt;
        }
        productos[indice] = producto;
        localStorage.setItem(claveCatalogoAtempo, JSON.stringify(productos));
        return true;
      });

      if (guardado) {
        editarProducto(null);
        mostrarCatalogo(emprendimientoId);
        aviso.textContent = idEdicion === null ? "Producto creado." : "Producto actualizado.";
        enfocarEnVista(aviso);
      } else {
        aviso.textContent = "El producto o la sesión cambiaron. Recarga el catálogo.";
      }
    } catch {
      aviso.textContent = "No se pudo guardar el producto.";
    } finally {
      guardar.disabled = false;
    }
  });

  return mostrarCatalogo;
}

function iniciarPropietario(vista) {
  const contenido = vista.querySelector("#propietario-contenido");
  const mensaje = vista.querySelector("#propietario-mensaje");
  const nombreNegocio = vista.querySelector("#propietario-negocio");
  const mostrar = {
    resumen: mostrarResumenPropietario,
    pedidos: mostrarPedidosPropietario,
    detalle: mostrarDetallePropietario
  }[vista.dataset.vista];
  const mostrarCatalogo = vista.dataset.vista === "catalogo" ? configurarCatalogoPropietario(vista) : null;
  configurarSalida("salir-propietario");

  function mostrarAviso(texto) {
    mensaje.hidden = false;
    mensaje.textContent = texto;
  }

  window.addEventListener("pagehide", () => {
    vista.hidden = true;
  });

  function cargarVista() {
    const sesion = leerSesion();
    if (sesion?.rol !== "propietario" || !sesion.usuarioId) {
      vista.hidden = true;
      window.location.replace("index.html");
      return;
    }

    contenido.hidden = true;
    mensaje.hidden = true;
    nombreNegocio.textContent = "";
    vista.hidden = false;

    const { emprendimientoId } = sesion;
    if (!emprendimientoId) {
      mostrarAviso("Tu cuenta todavía no está vinculada a un emprendimiento.");
      return;
    }

    try {
      const negocio = leerEmprendimiento(emprendimientoId);
      nombreNegocio.textContent = negocio?.nombre ?? emprendimientoId;
      mostrarCatalogo?.(emprendimientoId);

      if (mostrar) {
        const pedidos = leerRegistrosAtempo(prefijoPedidos)
          .filter((pedido) => pedido.emprendimientoId === emprendimientoId);
        const comprobantes = leerRegistrosAtempo(prefijoComprobantes)
          .filter((comprobante) => comprobante.emprendimientoId === emprendimientoId);
        const abonos = agruparAbonosPorPedido(pedidos, comprobantes);
        const aviso = mostrar(vista, pedidos, abonos, comprobantes);
        if (aviso) {
          mostrarAviso(aviso);
          return;
        }
      }

      contenido.hidden = false;
    } catch {
      mostrarAviso("No se pudieron cargar los datos del emprendimiento.");
    }
  }

  if (mostrar === mostrarDetallePropietario) {
    configurarDetallePropietario(vista, cargarVista);
  }
  window.addEventListener("pageshow", cargarVista);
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
  }],
  ["vista-propietario", iniciarPropietario]
];

for (const [id, iniciar] of pantallasAtempo) {
  const elemento = document.getElementById(id);
  if (elemento) {
    iniciar(elemento);
  }
}

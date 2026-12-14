(function iniciarAjustesVistaAtempo() {
  const CLAVE_PREFS = "atempo.accesibilidad";
  const TAMANO_MIN = 90;
  const TAMANO_MAX = 150;
  const PASO_TAMANO = 10;

  const valoresPorDefecto = {
    tamano: 100,
    tema: "claro",
    espaciado: false,
    fuenteLegible: false,
    subrayarEnlaces: false,
    reducirMovimiento: false
  };

  function cargarPreferencias() {
    try {
      const guardado = JSON.parse(localStorage.getItem(CLAVE_PREFS));
      return { ...valoresPorDefecto, ...(guardado || {}) };
    } catch {
      return { ...valoresPorDefecto };
    }
  }

  function guardarPreferencias(prefs) {
    try {
      localStorage.setItem(CLAVE_PREFS, JSON.stringify(prefs));
    } catch {
      // Sin almacenamiento disponible
    }
  }

  function aplicarPreferencias(prefs) {
    const html = document.documentElement;
    html.style.fontSize = `${prefs.tamano}%`;

    if (prefs.tema === "claro") {
      html.removeAttribute("data-tema");
    } else {
      html.setAttribute("data-tema", prefs.tema);
    }

    html.toggleAttribute("data-espaciado", prefs.espaciado);
    if (prefs.espaciado) html.setAttribute("data-espaciado", "amplio");

    html.toggleAttribute("data-fuente", prefs.fuenteLegible);
    if (prefs.fuenteLegible) html.setAttribute("data-fuente", "legible");

    html.toggleAttribute("data-enlaces", prefs.subrayarEnlaces);
    if (prefs.subrayarEnlaces) html.setAttribute("data-enlaces", "subrayados");

    html.toggleAttribute("data-movimiento", prefs.reducirMovimiento);
    if (prefs.reducirMovimiento) html.setAttribute("data-movimiento", "reducido");
  }

  let prefs = cargarPreferencias();
  aplicarPreferencias(prefs);

  function construirInterfaz() {
    // 1. Enlace rápido al contenido para teclado
    const main = document.querySelector("main");
    if (main) {
      if (!main.id) main.id = "contenido-principal";
      if (!main.hasAttribute("tabindex")) main.setAttribute("tabindex", "-1");

      const skipLink = document.createElement("a");
      skipLink.href = `#${main.id}`;
      skipLink.className = "skip-link";
      skipLink.textContent = "Ir directo al contenido";
      document.body.prepend(skipLink);

      const navegacion = document.querySelector(".app-bottom-nav");
      if (navegacion) {
        main.addEventListener("focusin", ({ target }) => {
          if (target === main) return;
          window.requestAnimationFrame(() => {
            if (document.activeElement !== target || getComputedStyle(navegacion).position !== "fixed") return;
            if (target.getBoundingClientRect().bottom > navegacion.getBoundingClientRect().top) {
              target.scrollIntoView({ block: "center", inline: "nearest" });
            }
          });
        });
      }
    }


// 2. Ocultar imágenes opcionales que todavía no existan
    document.querySelectorAll("img[data-opcional]").forEach((img) => {
      const ocultar = () => {
        img.hidden = true;
      };

      if (img.complete && img.naturalWidth === 0) {
        ocultar();
      } else {
        img.addEventListener("error", ocultar);
      }
    });

    // 3. Botón Mostrar / Ocultar contraseña
    document.querySelectorAll("[data-toggle-clave]").forEach((boton) => {
      boton.addEventListener("click", () => {
        const input = document.getElementById(boton.dataset.toggleClave);
        if (!input) return;
        const mostrar = input.type === "password";
        const accion = mostrar ? "Ocultar" : "Mostrar";
        input.type = mostrar ? "text" : "password";
        boton.querySelector("[data-texto-clave]").textContent = accion;
        boton.setAttribute("aria-label", `${accion} contraseña`);
        const icono = boton.querySelector(".bi");
        icono.classList.toggle("bi-eye", !mostrar);
        icono.classList.toggle("bi-eye-slash", mostrar);
      });
    });

    // 4. Botón claro e intuitivo en el encabezado
    const header = document.querySelector(".app-header");
    if (!header) return;

    let contenedorAcciones = header.querySelector(".app-header-actions");
    if (!contenedorAcciones) {
      contenedorAcciones = document.createElement("div");
      contenedorAcciones.className = "app-header-actions";
      header.append(contenedorAcciones);
    }

    const botonAbrir = document.createElement("button");
    botonAbrir.type = "button";
    botonAbrir.className = "btn btn-sm btn-atempo-outline a11y-trigger";
    botonAbrir.id = "btn-accesibilidad";
    botonAbrir.setAttribute("aria-expanded", "false");
    botonAbrir.setAttribute("aria-controls", "panel-accesibilidad");
    botonAbrir.innerHTML = `
      <span class="bi bi-sliders" aria-hidden="true"></span>
      <span>Tamaño y vista</span>
    `;
    contenedorAcciones.prepend(botonAbrir);

    // 5. Panel con palabras fáciles de entender
    const panel = document.createElement("aside");
    panel.id = "panel-accesibilidad";
    panel.className = "a11y-panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-labelledby", "titulo-accesibilidad");
    panel.hidden = true;

    panel.innerHTML = `
      <div class="d-flex justify-content-between align-items-center mb-2">
        <h2 id="titulo-accesibilidad" class="h6 fw-bold mb-0">Ajusta la pantalla a tu gusto</h2>
        <button type="button" class="btn btn-sm btn-atempo-outline" id="a11y-cerrar" aria-label="Cerrar panel">✕</button>
      </div>

      <p id="a11y-estado" class="visually-hidden" role="status" aria-live="polite"></p>

      <div class="a11y-group">
        <span class="d-block small fw-bold mb-2">Tamaño de la letra</span>
        <div class="d-flex align-items-center justify-content-between gap-2">
          <button type="button" class="btn btn-sm btn-atempo-outline flex-fill" id="a11y-menos">Más pequeña</button>
          <span class="fw-bold small px-1" id="a11y-porcentaje">100%</span>
          <button type="button" class="btn btn-sm btn-atempo-outline flex-fill" id="a11y-mas">Más grande</button>
        </div>
      </div>

      <div class="a11y-group">
        <span class="d-block small fw-bold mb-2">Colores de la pantalla</span>
        <div class="a11y-option-grid" role="group" aria-label="Elegir colores de pantalla">
          <button type="button" class="btn btn-sm btn-atempo-outline" data-tema-opcion="claro">Día</button>
          <button type="button" class="btn btn-sm btn-atempo-outline" data-tema-opcion="oscuro">Noche</button>
          <button type="button" class="btn btn-sm btn-atempo-outline" data-tema-opcion="alto-contraste">Contraste</button>
        </div>
      </div>

      <div class="a11y-group d-grid gap-2">
        <span class="d-block small fw-bold">Ayudas para leer mejor</span>

        <button type="button" class="btn btn-sm btn-atempo-outline a11y-toggle-btn" id="a11y-espaciado" aria-pressed="false">
          <span>Separar más las líneas</span>
          <span data-badge>No</span>
        </button>

        <button type="button" class="btn btn-sm btn-atempo-outline a11y-toggle-btn" id="a11y-fuente" aria-pressed="false">
          <span>Letra más clara</span>
          <span data-badge>No</span>
        </button>

        <button type="button" class="btn btn-sm btn-atempo-outline a11y-toggle-btn" id="a11y-enlaces" aria-pressed="false">
          <span>Resaltar enlaces</span>
          <span data-badge>No</span>
        </button>

        <button type="button" class="btn btn-sm btn-atempo-outline a11y-toggle-btn" id="a11y-movimiento" aria-pressed="false">
          <span>Quitar movimientos</span>
          <span data-badge>No</span>
        </button>
      </div>

      <div class="a11y-group">
        <button type="button" class="btn btn-sm btn-atempo-danger-outline w-100" id="a11y-reset">
          Volver a como estaba
        </button>
      </div>
    `;

    document.body.append(panel);

    const anuncio = panel.querySelector("#a11y-estado");
    const etiquetaPorcentaje = panel.querySelector("#a11y-porcentaje");
    const btnMenos = panel.querySelector("#a11y-menos");
    const btnMas = panel.querySelector("#a11y-mas");
    const btnCerrar = panel.querySelector("#a11y-cerrar");
    const btnEspaciado = panel.querySelector("#a11y-espaciado");
    const btnFuente = panel.querySelector("#a11y-fuente");
    const btnEnlaces = panel.querySelector("#a11y-enlaces");
    const btnMovimiento = panel.querySelector("#a11y-movimiento");
    const btnReset = panel.querySelector("#a11y-reset");
    const botonesTema = panel.querySelectorAll("[data-tema-opcion]");

    function anunciar(texto) {
      anuncio.textContent = "";
      window.setTimeout(() => {
        anuncio.textContent = texto;
      }, 30);
    }

    function actualizarToggle(boton, activo) {
      boton.setAttribute("aria-pressed", String(activo));
      boton.classList.toggle("a11y-btn-activo", activo);
      boton.querySelector("[data-badge]").textContent = activo ? "Sí" : "No";
    }

    function sincronizarControles() {
      etiquetaPorcentaje.textContent = `${prefs.tamano}%`;
      btnMenos.disabled = prefs.tamano <= TAMANO_MIN;
      btnMas.disabled = prefs.tamano >= TAMANO_MAX;

      botonesTema.forEach((btn) => {
        const activo = btn.dataset.temaOpcion === prefs.tema;
        btn.setAttribute("aria-pressed", String(activo));
        btn.classList.toggle("a11y-btn-activo", activo);
      });

      actualizarToggle(btnEspaciado, prefs.espaciado);
      actualizarToggle(btnFuente, prefs.fuenteLegible);
      actualizarToggle(btnEnlaces, prefs.subrayarEnlaces);
      actualizarToggle(btnMovimiento, prefs.reducirMovimiento);
    }

    function guardarYAplicar(mensaje) {
      aplicarPreferencias(prefs);
      guardarPreferencias(prefs);
      sincronizarControles();
      if (mensaje) anunciar(mensaje);
    }

    function alternarPanel(mostrar) {
      panel.hidden = !mostrar;
      botonAbrir.setAttribute("aria-expanded", String(mostrar));
      if (mostrar) {
        btnCerrar.focus();
      } else {
        botonAbrir.focus();
      }
    }

    botonAbrir.addEventListener("click", (e) => {
      e.stopPropagation();
      alternarPanel(panel.hidden);
    });

    btnCerrar.addEventListener("click", () => alternarPanel(false));

    document.addEventListener("click", (evento) => {
      if (!panel.hidden && !panel.contains(evento.target) && !botonAbrir.contains(evento.target)) {
        panel.hidden = true;
        botonAbrir.setAttribute("aria-expanded", "false");
      }
    });

    document.addEventListener("keydown", (evento) => {
      if (evento.key === "Escape" && !panel.hidden) {
        alternarPanel(false);
      }
    });

    btnMenos.addEventListener("click", () => {
      prefs.tamano = Math.max(TAMANO_MIN, prefs.tamano - PASO_TAMANO);
      guardarYAplicar(`Letra ajustada al ${prefs.tamano} por ciento.`);
    });

    btnMas.addEventListener("click", () => {
      prefs.tamano = Math.min(TAMANO_MAX, prefs.tamano + PASO_TAMANO);
      guardarYAplicar(`Letra ajustada al ${prefs.tamano} por ciento.`);
    });

    botonesTema.forEach((btn) => {
      btn.addEventListener("click", () => {
        prefs.tema = btn.dataset.temaOpcion;
        guardarYAplicar(`Colores cambiados a modo ${btn.textContent}.`);
      });
    });

    btnEspaciado.addEventListener("click", () => {
      prefs.espaciado = !prefs.espaciado;
      guardarYAplicar(prefs.espaciado ? "Líneas más separadas." : "Espaciado normal.");
    });

    btnFuente.addEventListener("click", () => {
      prefs.fuenteLegible = !prefs.fuenteLegible;
      guardarYAplicar(prefs.fuenteLegible ? "Letra más clara activada." : "Letra normal.");
    });

    btnEnlaces.addEventListener("click", () => {
      prefs.subrayarEnlaces = !prefs.subrayarEnlaces;
      guardarYAplicar(prefs.subrayarEnlaces ? "Enlaces resaltados." : "Enlaces normales.");
    });

    btnMovimiento.addEventListener("click", () => {
      prefs.reducirMovimiento = !prefs.reducirMovimiento;
      guardarYAplicar(prefs.reducirMovimiento ? "Movimientos desactivados." : "Movimientos activados.");
    });

    btnReset.addEventListener("click", () => {
      prefs = { ...valoresPorDefecto };
      guardarYAplicar("Pantalla devuelta a su estado original.");
    });

    document.querySelectorAll("[data-salir-extra]").forEach((enlace) => {
      enlace.addEventListener("click", () => {
        sessionStorage.removeItem("atempo.sesion");
      });
    });

    sincronizarControles();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", construirInterfaz);
  } else {
    construirInterfaz();
  }
})();

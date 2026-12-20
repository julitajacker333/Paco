/* =====================================================================
   Caramelos Paco — código común a todas las páginas (JavaScript nativo)
   - Movimiento reducido (prefers-reduced-motion)
   - Scroll suave con Lenis, sincronizado con GSAP ScrollTrigger
   - Enlaces internos (#...) que se mueven con Lenis
   - Menú de navegación responsive (desplegable en móvil)
   - Pantalla de carga propia de los modelos 3D (model-viewer)
   - Barra de progreso de regaliz
   Deja todo accesible en window.Paco para los scripts de cada página.
   ===================================================================== */
(() => {
  const reducirMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hayGSAP = typeof window.gsap !== "undefined" && typeof window.ScrollTrigger !== "undefined";

  if (hayGSAP) {
    gsap.registerPlugin(ScrollTrigger);
  }

  /* ---------- Scroll suave con Lenis ---------- */
  let lenis = null;
  if (!reducirMovimiento && typeof window.Lenis !== "undefined") {
    lenis = new Lenis();

    if (hayGSAP) {
      // Sincroniza Lenis con ScrollTrigger y usa el reloj de GSAP.
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((tiempo) => {
        lenis.raf(tiempo * 1000);
      });
      gsap.ticker.lagSmoothing(0);
    } else {
      const bucle = (tiempo) => {
        lenis.raf(tiempo);
        window.requestAnimationFrame(bucle);
      };
      window.requestAnimationFrame(bucle);
    }
  }

  /* ---------- Enlaces internos con Lenis ---------- */
  // Cada página puede registrar cómo llegar a un ancla especial (por ejemplo,
  // las de la franja horizontal de Historia). La función devuelve la posición
  // vertical a la que hay que ir, true si ya se ha encargado ella, o null.
  const resolutoresAncla = [];

  function irA(hash) {
    let destinoY = null;
    let elemento = null;

    if (hash === "#" || hash === "#inicio") {
      destinoY = 0;
      elemento = document.querySelector("#inicio");
    } else {
      try {
        elemento = document.querySelector(hash);
      } catch {
        return;
      }
      if (!elemento) {
        return;
      }
      for (const resolver of resolutoresAncla) {
        const resultado = resolver(elemento);
        if (resultado === true) {
          destinoY = undefined;
          break;
        }
        if (typeof resultado === "number") {
          destinoY = resultado;
          break;
        }
      }
      if (destinoY === null) {
        destinoY = elemento.getBoundingClientRect().top + window.scrollY - 40;
      }
    }

    if (typeof destinoY === "number") {
      if (lenis) {
        lenis.scrollTo(destinoY);
      } else {
        window.scrollTo({ top: destinoY, behavior: "auto" });
      }
    }

    // Lleva también el foco del teclado al destino.
    if (elemento) {
      if (!elemento.hasAttribute("tabindex")) {
        elemento.setAttribute("tabindex", "-1");
      }
      elemento.focus({ preventScroll: true });
    }
  }

  document.addEventListener("click", (evento) => {
    const enlace = evento.target.closest('a[href^="#"]');
    if (!enlace) {
      return;
    }
    evento.preventDefault();
    irA(enlace.getAttribute("href"));
    cerrarMenu();
  });

  /* ---------- Menú responsive ---------- */
  const botonMenu = document.querySelector(".menu-boton");
  const listaMenu = botonMenu
    ? document.getElementById(botonMenu.getAttribute("aria-controls"))
    : null;

  function abrirMenu(abrir) {
    if (!botonMenu || !listaMenu) {
      return;
    }
    botonMenu.setAttribute("aria-expanded", String(abrir));
    botonMenu.setAttribute("aria-label", abrir ? "Cerrar menú" : "Abrir menú");
    // La lista (las tres cajas) se muestra u oculta.
    listaMenu.classList.toggle("hidden", !abrir);
    listaMenu.classList.toggle("flex", abrir);
  }

  function cerrarMenu() {
    abrirMenu(false);
  }

  if (botonMenu && listaMenu) {
    botonMenu.addEventListener("click", () => {
      abrirMenu(botonMenu.getAttribute("aria-expanded") !== "true");
    });

    document.addEventListener("keydown", (evento) => {
      if (evento.key === "Escape" && botonMenu.getAttribute("aria-expanded") === "true") {
        cerrarMenu();
        botonMenu.focus();
      }
    });

    // Al hacer clic fuera del menú, se cierra.
    document.addEventListener("click", (evento) => {
      if (!botonMenu.contains(evento.target) && !listaMenu.contains(evento.target)) {
        cerrarMenu();
      }
    });
  }

  /* ---------- Pantallas de carga de los modelos 3D ---------- */
  document.querySelectorAll("[data-cargador-de]").forEach((cargador) => {
    const modelo = document.getElementById(cargador.dataset.cargadorDe);
    if (!modelo) {
      return;
    }
    const porcentaje = cargador.querySelector("[data-porcentaje]");
    const barra = cargador.querySelector("[data-barra]");
    const texto = cargador.querySelector(".cargador-modelo__texto");

    const terminar = () => {
      cargador.classList.add("is-cargado");
      cargador.setAttribute("aria-busy", "false");
    };

    modelo.addEventListener("progress", (evento) => {
      const valor = Math.round((evento.detail?.totalProgress ?? 0) * 100);
      if (porcentaje) {
        porcentaje.textContent = String(valor);
      }
      if (barra) {
        barra.style.width = `${valor}%`;
      }
    });

    modelo.addEventListener("load", terminar, { once: true });
    modelo.addEventListener("error", () => {
      if (texto) {
        texto.textContent = "No se ha podido cargar el modelo";
      }
    });

    // Si el modelo ya estaba en caché y se cargó antes que este script.
    if (modelo.loaded) {
      terminar();
    }
  });

  /* ---------- Barra de progreso de regaliz ---------- */
  const regaliz = document.querySelector(".regaliz-progreso");

  function ponerRegaliz(progreso) {
    if (!regaliz) {
      return;
    }
    const anchoTotal = document.documentElement.clientWidth;
    const valor = Math.max(0, Math.min(1, progreso));
    regaliz.style.setProperty("--ancho-total", `${anchoTotal}px`);
    regaliz.style.width = `${valor * anchoTotal}px`;
  }

  window.Paco = {
    reducirMovimiento,
    hayGSAP,
    lenis,
    irA,
    registrarAncla: (resolver) => resolutoresAncla.push(resolver),
    ponerRegaliz,
  };
})();

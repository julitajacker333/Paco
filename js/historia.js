/* =====================================================================
   Historia (Historia.html)
   - La sección se fija (pin) y la franja avanza en horizontal con el scroll
     vertical (scrub).
   - Los párrafos, las imágenes pequeñas del fondo y el bocadillo del abuelo
     aparecen al entrar en pantalla (toggleActions + containerAnimation).
   - Sin animaciones (movimiento reducido): todo visible y la franja se
     recorre con su propio scroll horizontal.
   ===================================================================== */
(() => {
  const { reducirMovimiento, hayGSAP, ponerRegaliz, registrarAncla } = window.Paco;

  const pin = document.querySelector(".historia-pin");
  const track = document.querySelector(".historia-track");
  const columnas = Array.from(document.querySelectorAll(".historia-lado"));
  const abueloFinal = document.querySelector(".historia-abuelo");
  const bocadillo = document.querySelector(".historia-bocadillo");

  /* ---------- Fondo de imágenes pequeñas ---------- */
  const imagenesFondo = [
    "logo azul.png",
    "logo rosa.png",
    "logo rojo.png",
    "logo amarillo.png",
    "rana.png",
    "huevo.png",
    "fresa.png",
    "llave ácida.png",
    "cereza.png",
    "beso azul.png",
  ];
  const historiaFondo = document.createElement("div");
  historiaFondo.className = "historia-fondo";
  historiaFondo.setAttribute("aria-hidden", "true");
  track.appendChild(historiaFondo);

  const elementosFondo = imagenesFondo
    .sort(() => Math.random() - 0.5)
    .map((archivo, indice, lista) => {
      const imagen = document.createElement("img");
      imagen.src = `Imágenes/${archivo}`;
      imagen.alt = "";
      // Repartidas a lo ancho (una por tramo, con algo de azar) y a distintas alturas,
      // sin subir a la zona de los botones de arriba.
      const x = 6 + ((indice + 0.2 + Math.random() * 0.6) / lista.length) * 82;
      const y = 22 + Math.random() * 68;
      const giro = Math.round((Math.random() - 0.5) * 40);
      imagen.style.left = `${x}%`;
      imagen.style.top = `${y}%`;
      imagen.style.transform = `translate(-50%, -50%) rotate(${giro}deg)`;
      // Datos para su movimiento propio con el scroll.
      imagen.dataset.velocidad = String(0.06 + Math.random() * 0.14); // parallax horizontal
      imagen.dataset.fase = String(Math.random() * Math.PI * 2); // para que no floten a la vez
      historiaFondo.appendChild(imagen);
      return imagen;
    });

  // Distancia que recorre la franja de principio a fin.
  const distancia = () => Math.max(0, track.scrollWidth - track.clientWidth);

  // Posición horizontal para centrar un elemento de la franja en pantalla.
  function posicionEnFranja(elemento) {
    const centrado = elemento.offsetLeft - (window.innerWidth - elemento.offsetWidth) / 2;
    return Math.max(0, Math.min(distancia(), centrado));
  }

  /* ================= Sin animaciones ================= */
  if (reducirMovimiento || !hayGSAP) {
    track.classList.add("is-nativo");

    // La rueda del ratón (arriba/abajo) mueve la franja a izquierda/derecha, sin suavizado.
    window.addEventListener(
      "wheel",
      (evento) => {
        if (Math.abs(evento.deltaY) > Math.abs(evento.deltaX)) {
          evento.preventDefault();
          track.scrollLeft += evento.deltaY;
        }
      },
      { passive: false },
    );

    const actualizar = () => {
      const total = distancia();
      ponerRegaliz(total > 0 ? track.scrollLeft / total : 0);
    };
    track.addEventListener("scroll", actualizar, { passive: true });
    window.addEventListener("resize", actualizar);
    actualizar();

    // Los enlaces del menú llevan a su punto de la franja.
    registrarAncla((elemento) => {
      if (!track.contains(elemento)) {
        return null;
      }
      track.scrollTo({ left: posicionEnFranja(elemento) });
      return true;
    });
    return;
  }

  /* ================= Con animaciones (GSAP) ================= */
  // Movimiento propio de las imágenes pequeñas: algo más lentas que la página
  // (parallax), flotan arriba y abajo y se balancean.
  function moverFondo(desplazamiento) {
    elementosFondo.forEach((imagen) => {
      const velocidad = Number(imagen.dataset.velocidad);
      const fase = Number(imagen.dataset.fase);
      const onda = Math.sin(desplazamiento / 180 + fase);
      imagen.style.setProperty("--mx", `${desplazamiento * velocidad}px`);
      imagen.style.setProperty("--my", `${onda * 14}px`);
      imagen.style.setProperty("--balanceo", `${onda * 8}deg`);
    });
  }

  // Sección fijada: la franja se mueve en horizontal mientras se hace scroll vertical.
  const recorrido = gsap.to(track, {
    x: () => -distancia(),
    ease: "none",
    scrollTrigger: {
      trigger: pin,
      pin: true,
      start: "top top",
      end: () => `+=${distancia()}`,
      scrub: true,
      invalidateOnRefresh: true,
      onUpdate: (trigger) => {
        ponerRegaliz(trigger.progress);
        moverFondo(trigger.progress * distancia());
      },
    },
  });

  // Párrafos: en cada columna aparecen uno detrás de otro según la columna entra
  // en pantalla (el primero con un 15% de la columna dentro, el último con un 85%).
  columnas.forEach((columna) => {
    const parrafos = columna.querySelectorAll(".aparece");
    parrafos.forEach((parrafo, indice) => {
      const umbral = parrafos.length > 1 ? 0.15 + (0.7 * indice) / (parrafos.length - 1) : 0.3;
      gsap.fromTo(
        parrafo,
        { autoAlpha: 0, y: -8 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.6,
          ease: "power1.out",
          scrollTrigger: {
            trigger: columna,
            containerAnimation: recorrido,
            start: () => `left+=${umbral * columna.offsetWidth} right`,
            toggleActions: "play none none reverse",
          },
        },
      );
    });
  });

  // Imágenes pequeñas: cada una aparece con un pequeño rebote al llegar a la pantalla.
  elementosFondo.forEach((imagen) => {
    gsap.fromTo(
      imagen,
      { autoAlpha: 0, "--escala": 0.6 },
      {
        autoAlpha: 1,
        "--escala": 1,
        duration: 0.5,
        ease: "back.out(1.8)",
        scrollTrigger: {
          trigger: imagen,
          containerAnimation: recorrido,
          start: "left right-=40",
          toggleActions: "play none none reverse",
        },
      },
    );
  });

  // Abuelo del final: timeline que hace salir el bocadillo desde su boca.
  gsap
    .timeline({
      scrollTrigger: {
        trigger: abueloFinal,
        containerAnimation: recorrido,
        start: () => `left+=${abueloFinal.offsetWidth * 0.3} right`,
        toggleActions: "play none none reverse",
      },
    })
    .fromTo(
      bocadillo,
      { autoAlpha: 0, "--escala": 0.6 },
      { autoAlpha: 1, "--escala": 1, duration: 0.5, ease: "back.out(1.8)" },
    );

  moverFondo(0);

  // Los enlaces del menú (1934, Expansión, Despedida) llevan a su punto de la franja.
  registrarAncla((elemento) => {
    if (!track.contains(elemento)) {
      return null;
    }
    return recorrido.scrollTrigger.start + posicionEnFranja(elemento);
  });

  window.addEventListener("load", () => ScrollTrigger.refresh());
})();

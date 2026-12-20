/* =====================================================================
   Historia (Historia.html)
   - La sección se fija (pin, con scrub). Primero llegan y se apilan cuatro
     fotos antiguas (timeline) y, cuando están las cuatro, la franja avanza
     en horizontal con el scroll vertical.
   - Los párrafos, las imágenes pequeñas del fondo y el bocadillo del abuelo
     aparecen al entrar en pantalla (toggleActions).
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
  // Color del recuadro que llevan detrás algunas imágenes (uno que contraste con ella).
  const colorRecuadro = {
    "logo azul.png": "amarillo",
    "logo rosa.png": "verde",
    "logo rojo.png": "turquesa",
    "logo amarillo.png": "rosa",
    "rana.png": "naranja",
    "huevo.png": "rosa",
    "fresa.png": "amarillo",
    "llave ácida.png": "naranja",
    "cereza.png": "turquesa",
    "beso azul.png": "verde",
  };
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

      // Una de cada dos lleva detrás un recuadro de color, algo más girado.
      if (indice % 2 === 0) {
        const recuadro = document.createElement("span");
        recuadro.className = `historia-recuadro historia-recuadro--${colorRecuadro[archivo]}`;
        const giroRecuadro = giro + (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 8);
        recuadro.style.left = `${x}%`;
        recuadro.style.top = `${y}%`;
        recuadro.style.transform = `translate(-50%, -50%) rotate(${giroRecuadro}deg)`;
        historiaFondo.appendChild(recuadro);
        imagen.recuadro = recuadro;
      }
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

  /* ---------- Recuadro del año: mismo alto que el bloque de texto azul ---------- */
  const cajaAnio = document.querySelector(".historia-contador__caja");
  const textoAzul = document.querySelector(".historia-lado--2 .historia-texto");
  function medirTextoAzul() {
    const parrafos = textoAzul ? textoAzul.querySelectorAll("p") : [];
    if (!parrafos.length) {
      return;
    }
    const primero = parrafos[0];
    const ultimo = parrafos[parrafos.length - 1];
    const alto = ultimo.offsetTop + ultimo.offsetHeight - primero.offsetTop;
    track.style.setProperty("--alto-texto", `${alto}px`);
  }
  medirTextoAzul();
  if (textoAzul && "ResizeObserver" in window) {
    new ResizeObserver(medirTextoAzul).observe(textoAzul);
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
      // El recuadro acompaña a su imagen (se balancea un poco menos).
      if (imagen.recuadro) {
        imagen.recuadro.style.setProperty("--mx", `${desplazamiento * velocidad}px`);
        imagen.recuadro.style.setProperty("--my", `${onda * 14}px`);
        imagen.recuadro.style.setProperty("--balanceo", `${onda * 4}deg`);
      }
    });
  }

  /* ---------- Fotos antiguas del principio (timeline) ----------
     Llegan una a una desde abajo, alternando izquierda y derecha, y se
     quedan apiladas en el centro. La timeline está en pausa: la mueve el scroll. */
  const postales = gsap.utils.toArray(".historia-postal");
  const llegadaFotos = gsap.timeline({ paused: true });
  postales.forEach((postal, indice) => {
    const lado = indice % 2 === 0 ? -1 : 1; // izquierda, derecha, izquierda, derecha
    llegadaFotos.fromTo(
      postal,
      {
        x: () => lado * window.innerWidth * 0.6,
        y: () => window.innerHeight,
        rotation: lado * -14,
      },
      { x: 0, y: 0, rotation: 0, duration: 1, ease: "power2.out" },
      indice * 1.1,
    );
  });

  // Si cambia el tamaño de la pantalla, se recalculan los puntos de salida.
  ScrollTrigger.addEventListener("refresh", () => {
    const progreso = llegadaFotos.progress();
    llegadaFotos.invalidate().progress(progreso);
  });

  // Scroll que dura la llegada de las fotos (antes de empezar el horizontal).
  const largoFotos = () => window.innerHeight * 0.75 * postales.length;
  const largoTotal = () => largoFotos() + distancia();

  // Cuánto se ha movido la franja en horizontal (para colocar el resto de cosas).
  let desplazamientoActual = 0;

  // Sección fijada con scrub: primero llegan las fotos y, cuando están las
  // cuatro, la franja avanza en horizontal con el scroll vertical.
  const avance = { progreso: 0 };
  const recorrido = gsap.to(avance, {
    progreso: 1,
    ease: "none",
    scrollTrigger: {
      trigger: pin,
      pin: true,
      start: "top top",
      end: () => `+=${largoTotal()}`,
      scrub: true,
      invalidateOnRefresh: true,
    },
    onUpdate: () => {
      const recorridoPx = avance.progreso * largoTotal();
      llegadaFotos.progress(Math.min(1, recorridoPx / largoFotos()));
      desplazamientoActual = Math.max(0, recorridoPx - largoFotos());
      gsap.set(track, { x: -desplazamientoActual });
      ponerRegaliz(avance.progreso);
      moverFondo(desplazamientoActual);
    },
  });

  // Posición de un elemento dentro de la franja (sin contar su desplazamiento).
  const izquierdaEnFranja = (elemento) =>
    elemento.getBoundingClientRect().left - track.getBoundingClientRect().left;

  // Punto del scroll vertical en el que "izquierda del elemento + margen" llega
  // al borde derecho de la pantalla (lo que antes hacía containerAnimation).
  const cuandoEntra = (elemento, margen) => () =>
    recorrido.scrollTrigger.start +
    largoFotos() +
    Math.max(0, izquierdaEnFranja(elemento) + margen() - window.innerWidth);

  // Animaciones que se disparan al entrar en pantalla (toggleActions).
  function alEntrar(animacion, elemento, margen) {
    ScrollTrigger.create({
      animation: animacion,
      start: cuandoEntra(elemento, margen),
      end: "max",
      toggleActions: "play none none reverse",
    });
  }

  // Párrafos: cada columna aparece en bloque (todos sus párrafos a la vez) cuando
  // ya tiene un tercio dentro de la pantalla: primero el texto rojo y luego el azul.
  columnas.forEach((columna) => {
    // Suben desde abajo con un ligero giro y se enderezan; un pequeño escalonado
    // (stagger) entre párrafos hace la entrada más visible sin romper el bloque.
    const aparicion = gsap.fromTo(
      columna.querySelectorAll(".aparece"),
      { autoAlpha: 0, y: 70, rotation: 2, transformOrigin: "0% 100%" },
      {
        autoAlpha: 1,
        y: 0,
        rotation: 0,
        duration: 0.9,
        ease: "power3.out",
        stagger: 0.1,
        paused: true,
      },
    );
    alEntrar(aparicion, columna, () => columna.offsetWidth / 3);
  });

  // Imágenes pequeñas: al llegar a la pantalla, primero crece su recuadro de color
  // (si tiene) y después sale la imagen con un pequeño rebote (timeline).
  elementosFondo.forEach((imagen) => {
    const aparicion = gsap.timeline({ paused: true });
    if (imagen.recuadro) {
      aparicion.fromTo(
        imagen.recuadro,
        { autoAlpha: 0, "--escala": 0 },
        { autoAlpha: 1, "--escala": 1, duration: 0.45, ease: "power3.out" },
      );
    }
    aparicion.fromTo(
      imagen,
      { autoAlpha: 0, "--escala": 0.6 },
      { autoAlpha: 1, "--escala": 1, duration: 0.5, ease: "back.out(1.8)" },
      imagen.recuadro ? "-=0.2" : 0,
    );
    // Se mide sin el movimiento propio (--mx), que cambia con el scroll.
    alEntrar(aparicion, imagen.recuadro || imagen, () => 40 - desplazamientoActual * Number(imagen.dataset.velocidad));
  });

  // Abuelo del final: timeline que hace salir el bocadillo desde su boca.
  const despedida = gsap
    .timeline({ paused: true })
    .fromTo(
      bocadillo,
      { autoAlpha: 0, "--escala": 0.6 },
      { autoAlpha: 1, "--escala": 1, duration: 0.5, ease: "back.out(1.8)" },
    );
  alEntrar(despedida, abueloFinal, () => abueloFinal.offsetWidth * 0.3);

  // Contador (timeline): el recuadro azul llega desde abajo, como las fotos del
  // principio, se ve un momento el 1936 y después las cifras ruedan hacia arriba,
  // como un marcador, hasta 2026.
  if (cajaAnio) {
    const desde = cajaAnio.dataset.desde;
    const hasta = cajaAnio.dataset.hasta;
    // Año siguiente: se queda debajo, en sombra, al terminar (p. ej. 2027).
    const siguiente = String(Number(hasta) + 1);
    const cifras = cajaAnio.querySelector(".historia-contador__cifras");
    cifras.textContent = "";
    // Una tira por cifra: de la cifra inicial a la final, siempre subiendo
    // (las de la derecha dan una vuelta más, como en un cuentakilómetros).
    const tiras = [...desde].map((inicio, posicion) => {
      const final = Number(hasta[posicion]);
      let pasos = (final - Number(inicio) + 10) % 10;
      pasos += 10 * Math.max(0, posicion - 1); // vueltas extra en decenas y unidades
      const rodillo = document.createElement("span");
      rodillo.className = "historia-contador__rodillo";
      const tira = document.createElement("span");
      tira.className = "historia-contador__tira";
      for (let paso = 0; paso <= pasos; paso++) {
        const cifra = document.createElement("span");
        cifra.textContent = String((Number(inicio) + paso) % 10);
        tira.appendChild(cifra);
      }
      const sombra = document.createElement("span");
      sombra.textContent = siguiente[posicion];
      tira.appendChild(sombra);
      rodillo.appendChild(tira);
      cifras.appendChild(rodillo);
      return { tira, pasos };
    });

    const contador = gsap
      .timeline({ paused: true })
      .fromTo(
        cajaAnio,
        { y: () => window.innerHeight * 0.7, rotation: -10, autoAlpha: 0 },
        { y: 0, rotation: 0, autoAlpha: 1, duration: 0.7, ease: "power2.out" },
      );
    // Pausa corta con el 1936 a la vista y luego ruedan las cifras.
    contador.addLabel("roll", 1.1);
    tiras.forEach(({ tira, pasos }, posicion) => {
      contador.fromTo(
        tira,
        { yPercent: 0 },
        {
          // Cada paso sube una cifra entera (la tira tiene pasos + 2 cifras:
          // las del recorrido y la del año siguiente, debajo).
          yPercent: (-100 * pasos) / (pasos + 2),
          duration: 2.4,
          ease: "power3.inOut",
        },
        // Las cifras de la izquierda arrancan un poco después.
        `roll+=${(3 - posicion) * 0.12}`,
      );
    });
    // Empieza cuando el recuadro ya está entero dentro de la pantalla.
    alEntrar(contador, cajaAnio.parentElement, () => cajaAnio.parentElement.offsetWidth);
  }

  moverFondo(0);

  // Los enlaces internos (p. ej. "Paco se despide") llevan a su punto de la franja.
  registrarAncla((elemento) => {
    if (!track.contains(elemento)) {
      return null;
    }
    return recorrido.scrollTrigger.start + largoFotos() + posicionEnFranja(elemento);
  });

  window.addEventListener("load", () => ScrollTrigger.refresh());
})();

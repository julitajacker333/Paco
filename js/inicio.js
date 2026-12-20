/* =====================================================================
   Inicio (index.html)
   Mientras la sección está fijada (pin) y se hace scroll (scrub), el abuelo
   gira sobre sí mismo y, desde la barra de arriba, va bajando un color con
   degradado que cubre el fondo: primero el rojo y después, encima, el azul
   claro (una vuelta del abuelo por color).
   Al terminar la primera vuelta salen los dos botones desde detrás de él.
   ===================================================================== */
(() => {
  const { reducirMovimiento, hayGSAP, ponerRegaliz } = window.Paco;

  const escena = document.querySelector(".abuelo-stage");
  const abuelo = document.querySelector("#abuelo");
  const contenedor = abuelo.closest(".modelo-contenedor");
  const botones = document.querySelectorAll(".paco-boton");
  // Capas de color del fondo (rojo y azul claro): una vuelta por capa.
  const capas = Array.from(document.querySelectorAll(".fondo-color__capa"));
  const vueltas = Math.max(2, capas.length);

  // Cuánto tiene que desplazarse cada botón para quedar escondido detrás del abuelo.
  function calcularOrigenBotones() {
    const centroAbueloX = contenedor.offsetLeft + contenedor.offsetWidth / 2;
    const centroAbueloY = contenedor.offsetTop + contenedor.offsetHeight / 2;
    botones.forEach((boton) => {
      const centroBotonX = boton.offsetLeft + boton.offsetWidth / 2;
      const centroBotonY = boton.offsetTop + boton.offsetHeight / 2;
      boton.style.setProperty("--desde-x", `${centroAbueloX - centroBotonX}px`);
      boton.style.setProperty("--desde-y", `${centroAbueloY - centroBotonY}px`);
    });
  }

  function mostrarBotones(mostrar) {
    botones.forEach((boton) => {
      boton.classList.toggle("is-visible", mostrar);
      boton.inert = !mostrar;
    });
  }

  // Sin animaciones: el abuelo queda de frente y los botones ya visibles.
  if (reducirMovimiento || !hayGSAP) {
    abuelo.setAttribute("camera-orbit", "0deg 75deg auto");
    mostrarBotones(true);
    ponerRegaliz(0);
    return;
  }

  calcularOrigenBotones();
  mostrarBotones(false);

  const estado = { giro: 0 };

  // Gira la cámara alrededor del centro del modelo: el abuelo rota sobre su propio eje.
  function orientarAbuelo() {
    abuelo.setAttribute("camera-orbit", `${-estado.giro}deg 75deg auto`);
  }

  // Timeline ligada al scroll: la sección se fija y la vuelta avanza con el scroll.
  const timeline = gsap.timeline({
    scrollTrigger: {
      trigger: escena,
      pin: true,
      start: "top top",
      // 150% de pantalla de scroll por cada vuelta (y cada color).
      end: () => `+=${vueltas * 150}%`,
      scrub: true,
      onUpdate: (trigger) => {
        ponerRegaliz(trigger.progress);
        mostrarBotones(trigger.progress * vueltas >= 1);
      },
      onRefresh: calcularOrigenBotones,
    },
  });

  timeline.to(estado, {
    giro: 360 * vueltas,
    ease: "none",
    duration: 1,
    onUpdate: orientarAbuelo,
  });

  // A la vez, cada color baja desde la barra con un degradado y cubre el fondo,
  // uno detrás de otro: cada capa tarda lo mismo que una vuelta del abuelo.
  capas.forEach((capa, indice) => {
    timeline.fromTo(
      capa,
      { "--cubre": "-30%" },
      { "--cubre": "100%", ease: "none", duration: 1 / vueltas },
      indice / vueltas,
    );
  });

  window.addEventListener("load", () => ScrollTrigger.refresh());
})();

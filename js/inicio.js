/* =====================================================================
   Inicio (index.html)
   El abuelo da dos vueltas completas mientras la sección está fijada (pin)
   y avanza con el scroll (scrub). Al terminar la primera vuelta salen los
   dos botones desde detrás de él.
   ===================================================================== */
(() => {
  const { reducirMovimiento, hayGSAP, ponerRegaliz } = window.Paco;

  const escena = document.querySelector(".abuelo-stage");
  const abuelo = document.querySelector("#abuelo");
  const contenedor = abuelo.closest(".modelo-contenedor");
  const botones = document.querySelectorAll(".paco-boton");
  const vueltas = 2;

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

  // Timeline ligada al scroll: la sección se fija y la vuelta avanza con el scroll.
  const timeline = gsap.timeline({
    scrollTrigger: {
      trigger: escena,
      pin: true,
      start: "top top",
      end: "+=300%",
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
    onUpdate: () => {
      // Gira la cámara alrededor del centro del modelo: el abuelo rota sobre su propio eje.
      abuelo.setAttribute("camera-orbit", `${-estado.giro}deg 75deg auto`);
    },
  });

  window.addEventListener("load", () => ScrollTrigger.refresh());
})();

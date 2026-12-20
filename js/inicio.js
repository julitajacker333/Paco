
(() => {
  const { reducirMovimiento, hayGSAP, ponerRegaliz } = window.Paco;

  const escena = document.querySelector(".abuelo-stage");
  const abuelo = document.querySelector("#abuelo");
  const contenedor = abuelo.closest(".modelo-contenedor");
  const botones = document.querySelectorAll(".paco-boton");
 
  const capas = Array.from(document.querySelectorAll(".fondo-color__capa"));
  const vueltas = Math.max(2, capas.length);

 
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

 
  if (reducirMovimiento || !hayGSAP) {
    abuelo.setAttribute("camera-orbit", "0deg 75deg auto");
    mostrarBotones(true);
    ponerRegaliz(0);
    return;
  }

  calcularOrigenBotones();
  mostrarBotones(false);

  const estado = { giro: 0 };

 
  function orientarAbuelo() {
    abuelo.setAttribute("camera-orbit", `${-estado.giro}deg 75deg auto`);
  }

 
  const timeline = gsap.timeline({
    scrollTrigger: {
      trigger: escena,
      pin: true,
      start: "top top",
     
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

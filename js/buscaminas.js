// Todo va dentro de una función para que sus nombres no choquen con otros scripts (comun.js...)
(() => {
  // ---------- AJUSTES (cámbialos aquí) ----------
  const FILAS = 4;
  const COLUMNAS = 6;
  const MINAS = 2;
  const CLAVE_GUARDADO = "paco-secretos"; // nombre con el que se guarda en el navegador que ya ganaste

  // Caramelos especiales: pon aquí el nombre y la imagen de cada uno
  const SECRETOS = [
    {
      nombre: "Café Cósmico",
      imagen: "Imágenes/caramelo 15.png",
      etiqueta: "Imágenes/etiqueta 15.png",
      color: "#e02226",
    },
    {
      nombre: "Fresa Rebelde",
      imagen: "Imágenes/caramelo 16.png",
      etiqueta: "Imágenes/etiqueta 16.png",
      color: "#f5b800",
    },
    {
      nombre: "Nata Musical",
      imagen: "Imágenes/caramelo 17.png",
      etiqueta: "Imágenes/etiqueta 17.png",
      color: "#8a5bd0",
    },
    {
      nombre: "Limón Aventurero",
      imagen: "Imágenes/caramelo 18.png",
      etiqueta: "Imágenes/etiqueta 18.png",
      color: "#f0699f",
    },
    {
      nombre: "Napoleón Dorado",
      imagen: "Imágenes/caramelo 19.png",
      etiqueta: "Imágenes/etiqueta 19.png",
      color: "#2f8fe0",
    },
  ];

  // ---------- ELEMENTOS ----------
  const tablero = document.getElementById("bm-tablero");
  const mensaje = document.getElementById("bm-mensaje");
  const contador = document.getElementById("bm-contador");
  const gridSecretos = document.getElementById("bm-secretos");

  // ---------- ESTADO ----------
  let celdas = []; // cada casilla: { mina, n (minas alrededor), abierta, bandera }
  let primera = true; // true hasta el primer clic
  let fin = false;
  // ---------- SECRETOS ----------
  function ocultarSecretos() {
    gridSecretos.innerHTML = "";
    gridSecretos.hidden = true;
  }

  function prepararSecretos() {
    gridSecretos.innerHTML = SECRETOS.map(
      () => '<article class="caramelo bm-secreto text-center"></article>',
    ).join("");
    gridSecretos.hidden = false;
  }

  function desbloquearSecretos() {
    prepararSecretos();
    gridSecretos.querySelectorAll(".bm-secreto").forEach((tarjeta, i) => {
      tarjeta.innerHTML = `<div class="bola" style="--color: ${SECRETOS[i].color}">
        <img src="${SECRETOS[i].imagen}" alt="" />
        <img src="${SECRETOS[i].etiqueta}" alt="" class="etiqueta" />
      </div>`;
      tarjeta.classList.add("abierta");
      configurarEtiquetaSecreta(tarjeta);
    });
  }

  function configurarEtiquetaSecreta(tarjeta) {
    const bola = tarjeta.querySelector(".bola");
    if (!bola) return;
    bola.tabIndex = 0;
    bola.setAttribute("role", "button");

    const alternarEtiqueta = () => {
      if (window.matchMedia("(hover: none), (pointer: coarse)").matches) {
        gridSecretos.querySelectorAll(".bola.is-active").forEach((activa) => {
          if (activa !== bola) activa.classList.remove("is-active");
        });
        bola.classList.toggle("is-active");
      }
    };

    bola.addEventListener("click", alternarEtiqueta);
    bola.addEventListener("keydown", (evento) => {
      if (evento.key === "Enter" || evento.key === " ") {
        evento.preventDefault();
        alternarEtiqueta();
      }
    });
  }

  function guardar(ganado) {
    try {
      ganado
        ? localStorage.setItem(CLAVE_GUARDADO, "si")
        : localStorage.removeItem(CLAVE_GUARDADO);
    } catch (e) {} // si el navegador no deja guardar, no pasa nada
  }

  function yaGanado() {
    try {
      return localStorage.getItem(CLAVE_GUARDADO) === "si";
    } catch (e) {
      return false;
    }
  }

  // ---------- BUSCAMINAS ----------
  // casillas de alrededor de la casilla i (máximo 8)
  function vecinos(i) {
    const f = Math.floor(i / COLUMNAS);
    const c = i % COLUMNAS;
    const lista = [];
    for (let df = -1; df <= 1; df++) {
      for (let dc = -1; dc <= 1; dc++) {
        const nf = f + df;
        const nc = c + dc;
        if ((df || dc) && nf >= 0 && nf < FILAS && nc >= 0 && nc < COLUMNAS) {
          lista.push(nf * COLUMNAS + nc);
        }
      }
    }
    return lista;
  }

  // dibuja una casilla según su estado
  function pintar(i) {
    const casilla = celdas[i];
    const boton = tablero.children[i];
    boton.className = "bm-celda";
    boton.textContent = "";
    delete boton.dataset.n;

    if (casilla.abierta) {
      boton.classList.add("abierta");
      boton.removeAttribute("aria-label");
      if (casilla.mina) {
        boton.textContent = "✱";
        boton.classList.add("mina");
      } else if (casilla.n > 0) {
        boton.textContent = casilla.n;
        boton.dataset.n = casilla.n;
      }
    } else if (casilla.bandera) {
      boton.textContent = "⚑";
    }
  }

  function actualizarContador() {
    const puestas = celdas.filter((c) => c.bandera).length;
    contador.textContent = MINAS - puestas;
  }

  function nuevaPartida() {
    celdas = Array.from({ length: FILAS * COLUMNAS }, () => ({
      mina: false,
      n: 0,
      abierta: false,
      bandera: false,
    }));
    primera = true;
    fin = false;

    tablero.style.gridTemplateColumns = `repeat(${COLUMNAS}, minmax(0, 1fr))`;
    tablero.innerHTML = "";
    celdas.forEach((_, i) => {
      const boton = document.createElement("button");
      boton.type = "button";
      boton.className = "bm-celda";
      boton.setAttribute(
        "aria-label",
        `casilla fila ${Math.floor(i / COLUMNAS) + 1}, columna ${(i % COLUMNAS) + 1}`,
      );
      boton.addEventListener("click", () => descubrir(i));
      // clic derecho = bandera (en ordenador)
      boton.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        ponerBandera(i);
      });
      tablero.appendChild(boton);
    });

    actualizarContador();
    mensaje.textContent = "Descubre todas las casillas sin mina.";
  }

  // las minas se colocan en el primer clic, para que esa casilla (y las de alrededor) sean seguras
  function ponerMinas(seguro) {
    const prohibidas = [seguro, ...vecinos(seguro)];
    let puestas = 0;
    while (puestas < MINAS) {
      const i = Math.floor(Math.random() * celdas.length);
      if (!celdas[i].mina && !prohibidas.includes(i)) {
        celdas[i].mina = true;
        puestas++;
      }
    }
    celdas.forEach((casilla, i) => {
      casilla.n = vecinos(i).filter((v) => celdas[v].mina).length;
    });
  }

  function descubrir(i) {
    if (fin || celdas[i].abierta || celdas[i].bandera) return;

    if (primera) {
      ponerMinas(i);
      primera = false;
    }
    if (celdas[i].mina) {
      perder();
      return;
    }

    // si la casilla tiene 0 minas alrededor, se abren también las de su alrededor
    const pendientes = [i];
    while (pendientes.length) {
      const j = pendientes.pop();
      if (celdas[j].abierta || celdas[j].bandera) continue;
      celdas[j].abierta = true;
      pintar(j);
      if (celdas[j].n === 0) pendientes.push(...vecinos(j));
    }

    if (celdas.every((c) => c.mina || c.abierta)) ganar();
  }

  function ponerBandera(i) {
    if (fin || celdas[i].abierta) return;
    celdas[i].bandera = !celdas[i].bandera;
    pintar(i);
    actualizarContador();
  }

  function perder() {
    fin = true;
    celdas.forEach((c, i) => {
      if (c.mina) {
        c.abierta = true;
        pintar(i);
      }
    });
    tablero.classList.add("bm-vibrar");
    setTimeout(() => tablero.classList.remove("bm-vibrar"), 600);
    mensaje.textContent = "¡Boom! Pulsa Reiniciar para intentarlo otra vez.";
  }

  function ganar() {
    fin = true;
    mensaje.textContent = "¡Has ganado! Ya tienes acceso.";
    guardar(true);
    desbloquearSecretos();
    const subtitulo = document.getElementById("bm-subtitulo");
    if (subtitulo) subtitulo.hidden = true;
    const panelJuego = document.getElementById("bm-juego-panel");
    if (panelJuego) {
      setTimeout(() => {
        panelJuego.classList.add("bm-desvanecer");
        setTimeout(() => {
          panelJuego.hidden = true;
          panelJuego.classList.remove("bm-desvanecer");
        }, 500);
      }, 2200);
    }
  }

  // ---------- BOTONES ----------
  document
    .getElementById("bm-reiniciar")
    .addEventListener("click", nuevaPartida);

  // para repetir la demostración en clase
  document.getElementById("bm-demo").addEventListener("click", () => {
    guardar(false);
    ocultarSecretos();
    nuevaPartida();
  });

  // ---------- ARRANQUE ----------
  ocultarSecretos();
  nuevaPartida();
  guardar(false);
})();

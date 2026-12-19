/* =====================================================================
   Carga (carga.html)
   Los logos cambian con el scroll; al final cae una lluvia de caramelos
   3D (red2.glb) con física (Matter.js) y un caramelo amarillo que lleva al inicio.
   El scroll lo suaviza Lenis (js/comun.js); aquí se sigue usando window.scrollY.
   ===================================================================== */
(() => {
      const sections = document.querySelectorAll("main section[data-logo-step]");
      const logos = document.querySelectorAll("[data-logo]");
      const finalScene = document.querySelector("#final-scene");
      const redCurtain = document.querySelector("#red-curtain");
      const pacoWordmark = document.querySelector(".paco-wordmark");
      const openSticker = document.querySelector("#open-sticker");
      const glassBox = document.querySelector("#glass-box");
      const candyPile = document.querySelector("#candy-pile");
      const redCandyLimit = 100;
      const candyLimit = redCandyLimit + 1;
      const fallDuration = 3;
      const redCandyDropThresholds = Array.from(
        { length: redCandyLimit },
        () => 0.08 + Math.random() * 0.91,
      ).sort((first, second) => first - second);
      const candyDropThresholds = [
        ...redCandyDropThresholds.map((threshold) => ({ threshold, isYellow: false })),
        { threshold: redCandyDropThresholds[0], isYellow: true },
      ].sort((first, second) => first.threshold - second.threshold);
      const candies = [];
      const bodies = [];
      const candySpawnInterval = 55;
      const physicsEngine = Matter.Engine.create({ enableSleeping: true });
      const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const physicsStep = 1000 / 60;
      let physicsBounds = [];
      let physicsFrame = null;
      let previousPhysicsTime = null;
      let physicsAccumulator = 0;
      let desiredCandyCount = 0;
      let lastCandySpawnAt = -candySpawnInterval;
      let candySpawnFramePending = false;
      let currentOpenReveal = 0;

      // Open sigue al 100% hasta que el primer red2.glb entra en pantalla
      // y llega a 0% cuando entra el último.
      function updateOpenSticker() {
        const visibleRedCount = bodies.filter(
          (body) => !body.isYellow && body.ready && body.y + body.radius > 0,
        ).length;
        const openFadeProgress = Math.min(1, visibleRedCount / redCandyLimit);
        openSticker.style.opacity = String(currentOpenReveal * (1 - openFadeProgress));
      }

      physicsEngine.gravity.x = 0;
      physicsEngine.gravity.y = 1;
      physicsEngine.gravity.scale = 0.001;

      function updatePhysicsBounds() {
        const pileWidth = candyPile.clientWidth || window.innerWidth;
        const pileHeight = candyPile.clientHeight || window.innerHeight;
        const wallThickness = Math.max(pileWidth, pileHeight);
        const wallOptions = { isStatic: true, friction: 0.9, restitution: 0.1 };

        physicsBounds.forEach((bound) => Matter.Composite.remove(physicsEngine.world, bound));
        physicsBounds = [
          Matter.Bodies.rectangle(
            pileWidth * 0.5,
            pileHeight + wallThickness * 0.5,
            pileWidth + wallThickness * 2,
            wallThickness,
            wallOptions,
          ),
          Matter.Bodies.rectangle(
            -wallThickness * 0.5,
            0,
            wallThickness,
            pileHeight * 8,
            wallOptions,
          ),
          Matter.Bodies.rectangle(
            pileWidth + wallThickness * 0.5,
            0,
            wallThickness,
            pileHeight * 8,
            wallOptions,
          ),
        ];
        Matter.Composite.add(physicsEngine.world, physicsBounds);
      }

      function renderCandy(body) {
        body.element.style.left = `${body.x - body.radius}px`;
        body.element.style.top = `${body.y - body.radius}px`;
        if (body.physicsBody) {
          body.element.style.transform = `rotate(${body.physicsBody.angle}rad)`;
        }
      }

      function startPhysics() {
        if (!prefersReducedMotion && physicsFrame === null) {
          previousPhysicsTime = null;
          physicsAccumulator = 0;
          physicsFrame = window.requestAnimationFrame(updatePhysics);
        }
      }

      function updatePhysics(timestamp) {
        const elapsed =
          previousPhysicsTime === null
            ? physicsStep
            : Math.min(50, timestamp - previousPhysicsTime);
        previousPhysicsTime = timestamp;
        physicsAccumulator += elapsed;

        while (physicsAccumulator >= physicsStep) {
          Matter.Engine.update(physicsEngine, physicsStep);
          physicsAccumulator -= physicsStep;
        }

        bodies.forEach((body) => {
          if (!body.ready || !body.physicsBody) {
            return;
          }
          body.x = body.physicsBody.position.x;
          body.y = body.physicsBody.position.y;
          body.sleeping = body.physicsBody.isSleeping;
          renderCandy(body);
        });
        updateOpenSticker();

        if (bodies.some((body) => body.ready && !body.sleeping)) {
          physicsFrame = window.requestAnimationFrame(updatePhysics);
        } else {
          physicsFrame = null;
          previousPhysicsTime = null;
          physicsAccumulator = 0;
          updateLogo();
        }
      }

      function activateCandy(body) {
        if (!body.element.isConnected || body.ready) {
          return;
        }

        const pileWidth = candyPile.clientWidth || window.innerWidth;
        const pileHeight = candyPile.clientHeight || window.innerHeight;
        if (body.isYellow) {
          const readyRedBodies = bodies.filter(
            (candidate) => !candidate.isYellow && candidate.ready,
          );
          if (prefersReducedMotion && readyRedBodies.length === 0) {
            return;
          }

          if (readyRedBodies.length > 0) {
            const support = readyRedBodies.reduce((highest, candidate) =>
              candidate.y - candidate.radius < highest.y - highest.radius ? candidate : highest,
            );
            const centerDistance = body.radius + support.radius;
            const direction = support.x < pileWidth * 0.5 ? 1 : -1;
            body.x = Math.max(
              body.radius,
              Math.min(pileWidth - body.radius, support.x + direction * centerDistance * 0.55),
            );
            const horizontalDistance = body.x - support.x;
            const verticalDistance = Math.sqrt(
              Math.max(0, centerDistance * centerDistance - horizontalDistance * horizontalDistance),
            );
            if (prefersReducedMotion) {
              body.y = support.y - verticalDistance;
            } else {
              const highestRedTop = Math.min(
                ...readyRedBodies.map((candidate) => candidate.y - candidate.radius),
              );
              body.y = Math.min(body.y, highestRedTop - body.radius * 1.25);
            }
          }
        } else if (prefersReducedMotion) {
          const redBodies = bodies.filter((candidate) => !candidate.isYellow && candidate.ready);
          const columns = Math.max(1, Math.floor(pileWidth / (body.radius * 2)));
          const row = Math.floor(redBodies.length / columns);
          const column = redBodies.length % columns;
          body.x = Math.min(
            pileWidth - body.radius,
            body.radius + column * body.radius * 2 + (row % 2) * body.radius,
          );
          body.y = pileHeight - body.radius - row * body.radius * 1.73;
        }

        if (!prefersReducedMotion) {
          body.physicsBody = Matter.Bodies.circle(body.x, body.y, body.radius, {
            restitution: 0.12,
            friction: 0.8,
            frictionAir: 0.015,
            frictionStatic: 0.9,
            sleepThreshold: 35,
          });
          Matter.Body.setVelocity(body.physicsBody, {
            x: (Math.random() - 0.5) * 1.2,
            y: 0,
          });
          Matter.Body.setAngularVelocity(body.physicsBody, (Math.random() - 0.5) * 0.03);
          Matter.Composite.add(physicsEngine.world, body.physicsBody);
        }
        body.ready = true;
        if (prefersReducedMotion) {
          body.sleeping = true;
        }
        body.element.classList.add("is-falling");
        renderCandy(body);
        startPhysics();
        if (!body.isYellow) {
          const yellowBody = bodies.find((candidate) => candidate.isYellow);
          if (yellowBody && yellowBody.element.loaded) {
            activateCandy(yellowBody);
          }
        }
      }

      updatePhysicsBounds();

      function createCandy(isYellowCandy) {
        const pileWidth = candyPile.clientWidth || window.innerWidth;
        const pileHeight = candyPile.clientHeight || window.innerHeight;
        const candySize = Math.min(64, Math.max(40, window.innerWidth * 0.065));
        const maxLeft = Math.max(0, pileWidth - candySize);
        let left = maxLeft * 0.5;

        if (!isYellowCandy) {
          let lowestCrowding = Infinity;
          for (let attempt = 0; attempt < 4; attempt += 1) {
            const candidateLeft = Math.random() * maxLeft;
            const crowding = bodies.reduce((total, body) => {
              const centerDistance = Math.abs(candidateLeft + candySize * 0.5 - body.x);
              const combinedRadius = candySize * 0.5 + body.radius;
              return total + Math.max(0, 1 - centerDistance / (combinedRadius * 1.5));
            }, 0);
            if (crowding < lowestCrowding) {
              left = candidateLeft;
              lowestCrowding = crowding;
            }
          }
        }

        const candy = document.createElement("model-viewer");
        candy.className = isYellowCandy
          ? "falling-candy yellow-candy"
          : "falling-candy red-candy";
        if (isYellowCandy) {
          // El caramelo amarillo funciona como un enlace: con clic, Intro o Espacio.
          const irAlInicio = () => {
            window.location.href = "index.html";
          };
          candy.setAttribute("role", "link");
          candy.setAttribute("tabindex", "0");
          candy.setAttribute("aria-label", "Entrar en Caramelos Paco");
          candy.addEventListener("click", irAlInicio);
          candy.addEventListener("keydown", (evento) => {
            if (evento.key === "Enter" || evento.key === " ") {
              evento.preventDefault();
              irAlInicio();
            }
          });
        }
        const radius = candySize * 0.5;
        const body = {
          element: candy,
          x: left + radius,
          y:
            -radius * 2 -
            Math.random() * Math.min(pileHeight * 1.5, window.innerHeight * 1.5),
          radius,
          physicsBody: null,
          ready: false,
          sleeping: false,
          isYellow: isYellowCandy,
        };
        const checkModelLoaded = () => {
          if (!candy.isConnected || body.ready) {
            return;
          }
          if (candy.loaded) {
            activateCandy(body);
            return;
          }
          window.setTimeout(checkModelLoaded, 100);
        };

        candy.addEventListener("load", () => activateCandy(body), { once: true });
        candy.setAttribute(
          "src",
          isYellowCandy ? "Imágenes/amarillo3.glb" : "Imágenes/red2.glb",
        );
        candy.setAttribute(
          "alt",
          isYellowCandy ? "Bola de caramelo amarillo" : "Bola de caramelo rojo",
        );
        candy.setAttribute("tone-mapping", "neutral");
        candy.setAttribute("shadow-intensity", "0");
        candy.setAttribute("loading", "eager");
        const progressBar = document.createElement("div");
        progressBar.className = "progress-bar hide";
        progressBar.slot = "progress-bar";
        progressBar.hidden = true;
        candy.appendChild(progressBar);
        renderCandy(body);
        candyPile.appendChild(candy);
        bodies.push(body);
        candies.push(candy);
        checkModelLoaded();
      }

      function requestCandySpawn() {
        if (candySpawnFramePending) {
          return;
        }

        candySpawnFramePending = true;
        window.requestAnimationFrame(() => {
          candySpawnFramePending = false;
          if (
            candies.length >= desiredCandyCount ||
            performance.now() - lastCandySpawnAt < candySpawnInterval
          ) {
            return;
          }

          const nextCandy = candyDropThresholds[candies.length];
          createCandy(nextCandy.isYellow);
          while (
            candies.length < desiredCandyCount &&
            candyDropThresholds[candies.length].threshold === nextCandy.threshold
          ) {
            createCandy(candyDropThresholds[candies.length].isYellow);
          }
          lastCandySpawnAt = performance.now();
        });
      }

      function synchronizeCandyCount(count) {
        desiredCandyCount = count;
        while (candies.length > desiredCandyCount) {
          const candy = candies.pop();
          const body = bodies.pop();
          if (body.physicsBody) {
            Matter.Composite.remove(physicsEngine.world, body.physicsBody);
          }
          candy.remove();
        }
      }

      function updateCandyCountFromScroll() {
        if (candies.length < desiredCandyCount) {
          requestCandySpawn();
        }
      }

      function updateLogo(spawnFromScroll = false) {
        const stepHeight = sections[0].getBoundingClientRect().height;
        const step = Math.min(
          sections.length - 1,
          Math.floor((window.scrollY + window.innerHeight * 0.5) / stepHeight),
        );
        const transitionStart = finalScene.offsetTop;
        const isFinalScene = window.scrollY >= transitionStart;
        const sceneProgress = Math.max(
          0,
          Math.min(1 + fallDuration, (window.scrollY - transitionStart) / window.innerHeight),
        );
        const revealProgress = Math.min(1, sceneProgress);
        const fallProgress = Math.max(0, Math.min(1, (sceneProgress - 1) / fallDuration));
        const openReveal = Math.max(0, Math.min(1, (revealProgress - 0.25) / 0.75));
        currentOpenReveal = openReveal;

        logos.forEach((logo, index) => {
          logo.classList.toggle("is-active", !isFinalScene && index === step);
        });
        redCurtain.style.height = `${40 + (window.innerHeight - 40) * (1 - revealProgress)}px`;
        pacoWordmark.classList.toggle("is-visible", revealProgress >= 1);
        glassBox.style.opacity = String(fallProgress);

        const candyCount = candyDropThresholds.filter(
          ({ threshold }) => fallProgress >= threshold,
        ).length;
        synchronizeCandyCount(candyCount);
        updateOpenSticker();
        if (spawnFromScroll) {
          updateCandyCountFromScroll();
        }
      }

      const handleScrollInput = () => updateLogo(true);
      window.addEventListener("scroll", handleScrollInput, { passive: true });
      window.addEventListener("wheel", handleScrollInput, { passive: true });
      window.addEventListener("touchmove", handleScrollInput, { passive: true });
      window.addEventListener("resize", () => {
        updateLogo();
        updatePhysicsBounds();
        const pileWidth = candyPile.clientWidth || window.innerWidth;
        const pileHeight = candyPile.clientHeight || window.innerHeight;
        bodies.forEach((body) => {
          const nextRadius = parseFloat(window.getComputedStyle(body.element).width) * 0.5;
          if (body.physicsBody) {
            const scale = nextRadius / body.radius;
            Matter.Body.scale(body.physicsBody, scale, scale);
          }
          body.radius = nextRadius;
          body.x = Math.max(body.radius, Math.min(pileWidth - body.radius, body.x));
          body.y = Math.min(pileHeight - body.radius, body.y);
          if (body.physicsBody) {
            Matter.Body.setPosition(body.physicsBody, { x: body.x, y: body.y });
            Matter.Sleeping.set(body.physicsBody, false);
            body.sleeping = false;
          }
          renderCandy(body);
        });
        startPhysics();
      });
      updateLogo();
})();

# ZOMBLAST

¡Sobrevive a la horda!

Es un survival de zombis para el navegador: **arrastra** para moverte y disparas solo. Funciona en móvil y en PC (WASD o flechas, y ESPACIO para la granada) y no hace falta instalar nada.

## Publicarlo en tu propio dominio (multijugador abierto a todo el mundo)

El paquete incluye un servidor Node.js que da a **cualquier persona** con el enlace:

- el ranking mundial,
- el ranking del reto diario,
- el contador de jugadores en línea.

### Opción rápida: Render.com (tiene plan gratuito)
1. Sube esta carpeta a un repositorio de GitHub.
2. En Render, crea un **New → Web Service** y conecta el repositorio.
3. Configúralo así: Build command `npm install`, Start command `npm start`.
4. Te dará una URL del tipo `https://zomblast.onrender.com`. Esa URL ya es tu juego.

Railway, Fly.io o cualquier VPS funcionan igual (`npm install && npm start`; el puerto se lee de la variable `PORT`).

### En local
```
npm install
npm start      # http://localhost:3000
```

### Notas
- Las puntuaciones se guardan en `data.json`. En hostings con disco efímero, monta un volumen y apunta `DATA_FILE` a él.
- Si prefieres alojar `index.html` en un hosting estático (Netlify, GitHub Pages, itch.io) y el servidor en otro sitio, define el servidor antes del script del juego: `<script>window.NR_SERVER='wss://tu-servidor/ws'</script>`.
- Sin servidor, el juego funciona igualmente en modo local: progresión, armas, ropa, cofres, logros, misiones, reto diario y duelos por enlace.
- Para que las vistas previas en redes sociales muestren la imagen, cambia `og:image` en `index.html` por la URL absoluta de `thumb.jpg`.

## Sistemas incluidos
- Gráficos 3D con sombreado tipo cómic y contornos (Three.js incluido en `three.min.js`): personajes con cara y trajes detallados, zombis deformes animados, armas detalladas, decorado y explosiones.
- Pantalla de carga animada, menú principal con tu personaje en 3D, música de menú, ambiente de suspense, latido con poca vida y voces de zombi sintetizadas.
- PC: WASD para moverte, mirilla con el ratón, clic para disparar y E para la granada (recarga de 10 s). Móvil: joystick y apuntado automático.
- 8 tipos de zombi, entre ellos zombis soldado que disparan y mutantes que saltan sobre ti.
- 6 mapas, cada uno con su cielo: Afueras, Ciudad en ruinas, Noche oscura, Desierto tóxico (nivel 2), Base militar (nivel 4) e Invierno helado con nieve (nivel 6).
- Pantalla de carga y menú con escena cinemática 3D (horda nocturna, helicóptero con foco, luna).
- Mejoras «Elige tu poder» con rareza y REROLLEAR (tecla R).
- Gemas: +1 por jefe, +2 por logro. Tienda con Cofre legendario (5 gemas, Épico o superior garantizado).
- 20 jefes distintos (uno por ronda), cada uno con cuerpo, color, velocidad y voz propios.
- Pantalla de carga en 3D: calle de la ciudad con el superviviente disparando, ciudadanos huyendo y zombis.
- Jefe musculoso al final de cada ronda, con entrada cinematográfica, embestida y golpe al suelo con onda expansiva. Cada 5 rondas sale un MEGA jefe.
- Obstáculos sólidos (coches, cajas, barriles, tumbas, árboles) que sirven de cobertura. Los barriles rojos explotan.
- Disparo automático por defecto (también se puede poner «al hacer clic») con ayuda de apuntado.
- Ajustes de calidad gráfica, contornos, volúmenes, FPS y controles.
- Supervivencia contra oleadas: te mueves con joystick o WASD y disparas solo. Hay granada con recarga y un jefe gigante cada 5 oleadas.
- 6 tipos de zombi: normal, corredor, explosivo, tanque, escupidor de ácido y jefe.
- Dinero por cada baja y botín de experiencia. Al subir de nivel en partida eliges 1 de 3 mejoras entre 14 posibles: sierras, dron, balas explosivas, vampiro…
- 10 armas en 5 rarezas (Común, Especial, Épica, Legendaria y Mítica). Se compran según tu nivel o salen en cofres de armas al azar, y se mejoran hasta nivel 5.
- 10 conjuntos de ropa con bonus, también por rareza.
- Cofre diario gratis, 3 misiones diarias, 30 logros, reto diario con racha, duelos por enlace, rankings mundiales y tarjeta para compartir.

## Vender gemas y anuncios con premio

### Pagos con tarjeta, Apple Pay y Google Pay (Stripe)
1. Crea una cuenta en https://stripe.com y verifícala con tus datos y tu cuenta bancaria.
2. En Stripe → Desarrolladores → Claves de API, copia la **clave secreta** (`sk_live_...`; para probar sin cobrar de verdad, usa `sk_test_...`).
3. Despliega el juego con `server.js` (por ejemplo en Render: New → Web Service → este proyecto, comando `npm start`).
4. Añade estas variables de entorno en tu hosting:
   - `STRIPE_SECRET_KEY` = tu clave secreta
   - `PUBLIC_URL` = la dirección de tu juego, por ejemplo `https://zomblast.onrender.com`
   - `CURRENCY` = `eur` (opcional)
5. Para que salgan Apple Pay y Google Pay: Stripe → Configuración → Métodos de pago → activa Apple Pay y Google Pay (Stripe verifica tu dominio).

Packs (se cambian en `PACKS`, dentro de `server.js`): 25 💎 0,99 € · 80 💎 2,99 € · 180 💎 5,99 € · 500 💎 14,99 €.
El servidor comprueba cada pago con Stripe antes de dar las gemas, y cada pago solo se puede reclamar una vez.

### Anuncios con premio (+2 💎, máximo 5 al día)
El botón «VER ANUNCIO» aparece solo si hay una red de anuncios activa:
- **CrazyGames o Poki**: sube el juego a su web. Su SDK se carga solo y ellos te pagan una parte de lo que ganan con los anuncios.
- **Google AdSense para juegos (H5 Games Ads)**: solicita el acceso en AdSense y pon tu id de editor en la variable `ADSENSE_CLIENT` (`ca-pub-...`).

### Gemas gratis
Jefes: +2 💎, hasta 15 jefes al día. Logros: +2 💎.

## Cooperativo online (dúo, trío, escuadrón)
- Menú → **CON AMIGOS** → eliges Dúo (2), Trío (3) o Escuadrón (4) → **CREAR SALA**. Sale un código de 5 letras y un botón para copiar el enlace (`…#sala-CÓDIGO`).
- Tu colega entra con **UNIRSE** y el código, o abriendo el enlace. El anfitrión pulsa **¡EMPEZAR PARTIDA!**
- El anfitrión mueve a los zombis y a los jefes. Cada jugador dispara desde su propio móvil u ordenador y el daño que hace se suma en el anfitrión.
- Cuantos más jugadores, más difícil: +60% de vida de los zombis por cada jugador extra, +45% de zombis y +85% de vida de los jefes.
- Si te tumban quedas **CAÍDO**: un compañero tiene que quedarse a tu lado 3 segundos para revivirte. Si caéis todos, se acaba la partida.
- En la web con `server.js` funciona con cualquiera que tenga el enlace. Dentro de Claude, los dos tenéis que haber iniciado sesión y tener acceso al artefacto.

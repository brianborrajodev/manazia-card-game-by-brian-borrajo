# Manazia

Manazia es un juego de cartas **1 contra 1** inspirado en los juegos de cartas digitales como *Hearthstone*. Cada jugador utiliza un mazo y trata de reducir a cero la vida del personaje central de su oponente.

**Estado actual del prototipo:** incluye selección de mano inicial, invocación de cartas y combate local básico. Los ataques se preparan manualmente con atacante y objetivo, y se resuelven al terminar el turno.

## Reglas de la partida

### Preparación

- Cada jugador comienza con un mazo de **30 cartas**.
- Las copias se reparten de forma equilibrada entre todas las cartas disponibles; si sobran copias, se asignan empezando por las cartas de menor coste. Las plantillas se ordenan por coste ascendente y el mazo se baraja al prepararlo.
- Al inicio, cada jugador recibe **3 cartas aleatorias**.
- Cada jugador dispone de **30 segundos** para revisar su mano inicial y puede cambiar una carta por otra aleatoria. Al terminar, las **3 cartas** forman su mano inicial.
- Cada personaje central comienza con **30 puntos de vida**.
- En la modalidad local, ambos jugadores comparten la pantalla y revisan su mano por turnos.

### Turnos

- El primer jugador se elige **aleatoriamente**.
- Durante toda la partida, cada jugador tiene **1 minuto por turno** para realizar sus jugadas.
- Cada jugador empieza con **1/1 de maná**. Al comienzo de cada uno de sus turnos, el máximo de maná aumenta en 1 y se rellena, hasta un máximo de **10/10**.
- El ataque se prepara manualmente: el jugador selecciona una unidad atacante y después fija una carta rival o al héroe como objetivo. El plan queda marcado con una flecha, puede editarse volviendo a seleccionar al atacante y se resuelve al terminar el turno, con una animación de ataque.
- Las cartas recién jugadas no pueden atacar durante el turno en que se invocan. Desde el siguiente turno de su propietario pueden atacar **una vez por turno** mientras sigan vivas. Al atacar una carta, ambas se hacen daño según su ataque. El daño recibido permanece entre turnos; al llegar la vida actual a 0 la carta muere y se retira del campo. Un golpe que iguale o supere su vida restante también la elimina.
- **Provocar:** si el rival tiene una o más cartas con esta habilidad, hay que atacarlas antes de poder atacar directamente al personaje o a otras cartas rivales. Ninguna de las cartas actuales tiene Provocar por ahora.
- Si no se roba porque el mazo está vacío, el daño por agotamiento aumenta progresivamente: 1, 2, 3… puntos de vida por cada robo fallido.

### Cartas del mazo de prueba

Costes de maná del prototipo:

| Carta | Coste | Ataque | Vida | Pasiva |
| --- | ---: | ---: | ---: | --- |
| Asta (Versión niño) | 1 | 1 | 3 | Inmune a efectos secundarios. |
| Mimosa | 5 | 1 | 5 | Al entrar al campo, cura 3 puntos de vida a todos los aliados. |
| Yuno (Versión niño) | 2 | 3 | 3 | Al entrar, puede hacer 1 punto de daño a una carta rival en juego. Asta es inmune a este efecto. |
| Noelle | 4 | 4 | 3 | Al inicio de tu turno, añade 2 de armadura al aliado más cercano. |
| William Vangeance | 8 | 6 | 9 | Al entrar, da +3 ATQ a todos tus aliados, incluido él mismo. |
| Yami Sukehiro | 8 | 8 | 8 | Sus ataques ignoran la armadura de las unidades rivales. |
| Luck Voltia | 5 | 5 | 4 | Tiene un 30% de probabilidades de hacer fallar el ataque rival contra él. |

La armadura absorbe el daño antes que la vida y se consume al recibirlo. Las cartas con armadura muestran un aura azul cristalina mientras les quede escudo; Yami la ignora al atacar.

### Mazo agotado

Cuando un jugador se queda sin cartas, recibe daño progresivo cada vez que le corresponda robar y no pueda hacerlo (1, luego 2, luego 3, etc.).

## Objetivo

Gana quien reduzca a **0 los puntos de vida** del personaje central del oponente.

## Desarrollo

La aplicación está construida con React, TypeScript y Vite. Para instalar las dependencias y ejecutar el entorno de desarrollo:

```bash
npm install
npm run dev
```

Para generar una compilación de producción:

```bash
npm run build
```

## Entorno de desarrollo con Docker

Requiere Docker y una versión reciente de Docker Compose con soporte para Watch. El contenedor publica Vite en el puerto `5173`; Compose sincroniza los cambios del proyecto y Vite los recarga automáticamente (HMR). Los cambios en `package.json` o `package-lock.json` reconstruyen la imagen.

```bash
docker compose up --watch --build
```

Abre [http://localhost:5173](http://localhost:5173). Para detener el entorno, pulsa `Ctrl+C` y ejecuta `docker compose down`.

Las variables locales se configuran en `.env`; usa `.env.example` como referencia. `.env` está excluido de Git. El `APP_SECRET` de ejemplo es solo un marcador: no hay actualmente un backend que lo consuma y los secretos nunca deben exponerse mediante variables `VITE_*` ni incluirse en el código del navegador.

# Manazia

Manazia es un juego de cartas **1 contra 1** inspirado en los juegos de cartas digitales como *Hearthstone*. Cada jugador utiliza un mazo y trata de reducir a cero la vida del personaje central de su oponente.

**Estado actual del prototipo:** incluye selección de mano inicial, invocación de cartas y combate local básico. Los ataques se preparan manualmente con atacante y objetivo, y se resuelven al terminar el turno.

## Reglas de la partida

### Preparación

- Antes de la partida, cada jugador selecciona **exactamente 10 cartas distintas** de la colección para formar su mazo. La selección se realiza por turnos y en privado en la modalidad local.
- Los 10 personajes seleccionados forman el mazo; se baraja y se reparten 3 cartas iniciales.
- Al inicio, cada jugador recibe **3 cartas aleatorias**.
- Cada jugador dispone de **30 segundos** para revisar su mano inicial y puede cambiar una carta por otra aleatoria. Al terminar, las **3 cartas** forman su mano inicial.
- Cada personaje central comienza con **30 puntos de vida**.
- En la modalidad local, ambos jugadores comparten la pantalla y revisan su mano por turnos.

### Turnos

- El primer jugador se elige **aleatoriamente**.
- Durante toda la partida, cada jugador tiene **1 minuto por turno** para realizar sus jugadas.
- Cada jugador empieza con **1/1 de maná**. Al comienzo de cada uno de sus turnos, el máximo de maná aumenta en 1 y se rellena, hasta un máximo de **11/11**.
- El ataque se prepara manualmente: el jugador selecciona una unidad atacante y después fija una carta rival o al héroe como objetivo. El plan queda marcado con una flecha, puede editarse volviendo a seleccionar al atacante y se resuelve al terminar el turno, con una animación de ataque.
- Las cartas recién jugadas no pueden atacar durante el turno en que se invocan. Desde el siguiente turno de su propietario pueden atacar **una vez por turno** mientras sigan vivas. Al atacar una carta, ambas se hacen daño según su ataque. El daño recibido permanece entre turnos; al llegar la vida actual a 0 la carta muere y se retira del campo. Un golpe que iguale o supere su vida restante también la elimina.
- **Provocar:** si el rival tiene una o más cartas con esta habilidad, hay que atacarlas antes de poder atacar directamente al personaje o a otras cartas rivales. Ninguna de las cartas actuales tiene Provocar por ahora.
- Si no se roba porque el mazo está vacío, el daño por agotamiento aumenta progresivamente: 1, 2, 3… puntos de vida por cada robo fallido.

### Cartas del mazo de prueba

Costes de maná del prototipo:

| Carta | Coste | Ataque | Vida | Pasiva |
| --- | ---: | ---: | ---: | --- |
| Asta (Versión niño) | 1 | 1 | 3 | Inmune a efectos secundarios. |
| Yuno (Versión niño) | 2 | 3 | 3 | Al entrar, puede hacer 1 punto de daño a una carta rival en juego. Asta es inmune a este efecto. |
| Sekke Bronzazza | 2 | 1 | 2 | Tiene 1 de armadura. |
| Grey | 3 | 1 | 2 | Silencia a un enemigo aleatorio y anula su pasiva. |
| Gordon Agrippa | 4 | 2 | 4 | Envenena a un enemigo aleatorio durante 2 turnos; pierde 1 de vida al inicio de cada turno. |
| Gauche Adlai | 4 | 2 | 4 | Clona al aliado más cercano al entrar. |
| Finral Roulacase | 4 | 1 | 4 | Destierra al rival seleccionado durante 2 turnos. |
| Fana | 4 | 3 | 2 | Si Mars está en tu campo, obtiene +2 de ataque y +2 de vida al entrar. |
| Mars | 4 | 3 | 4 | Si Fana está en tu campo, obtiene +3 de ataque y +3 de vida al entrar. |
| Klaus Lunettes | 4 | 2 | 3 | Tiene 2 de armadura y Provocar al entrar. |
| Henry Legolant | 4 | 1 | 1 | Reduce a un enemigo aleatorio a 1 de ataque y 1 de vida. |
| Noelle | 4 | 4 | 3 | Al entrar, añade 2 de armadura al aliado más cercano. |
| Secre Swallowtail | 4 | 3 | 3 | Da +2 de ataque y +1 de vida a un aliado aleatorio. |
| Vanessa Enoteca | 4 | 2 | 3 | Concede una resurrección a un aliado aleatorio. |
| Zora Ideale | 4 | 3 | 3 | Anula el primer ataque que recibe. |
| Mimosa | 5 | 1 | 5 | Al entrar al campo, cura 3 puntos de vida a todos los aliados. |
| Luck Voltia | 5 | 5 | 4 | Tiene un 30% de probabilidades de hacer fallar el ataque rival contra él. |
| Asta | 5 | 5 | 5 | Inmune a efectos secundarios. |
| Asta (Unión Demoníaca) | 11 | 6 | 8 | Ignora efectos secundarios. Al entrar, golpea a 2 enemigos aleatorios por 6 de daño. |
| Magna Swing | 5 | Variable | Variable | Se enlaza al rival seleccionado y copia su ataque y vida actual. |
| Yuno | 5 | 6 | 4 | Hace 2 de daño a un rival seleccionado al entrar. |
| Langris Vaude | 5 | 4 | 4 | Obtiene +1 de ataque al inicio de sus próximos 3 turnos. |
| Rhya | 5 | 3 | 4 | Copia el ataque del aliado más fuerte al entrar. |
| Ursula | 5 | 3 | 2 | Maldice a un enemigo aleatorio: pierde 1 de vida al inicio de cada turno mientras Ursula siga viva. |
| Vetto | 5 | 4 | 6 | Provocar: los enemigos deben atacarlo primero. |
| Charmy Pappitson | 6 | 5 | 4 | Da +1 de ataque a todos tus aliados al entrar. |
| Nacht Faust | 6 | 5 | 4 | La unidad que lo mate también muere. |
| Vanica (Base) | 6 | 4 | 4 | Al atacar a un enemigo, absorbe 1 de vida. |
| Charlotte Roselei | 7 | 3 | 6 | Enraíza a 2 enemigos aleatorios durante 2 turnos; no pueden atacar. |
| Dante (Base) | 7 | 2 | 9 | Provocar: los enemigos deben atacarlo primero. |
| Dorothy Unsworth | 7 | 1 | 5 | Destruye a un enemigo aleatorio al entrar. |
| Fuegoleon Vermillion | 7 | 7 | 4 | Quema a un rival aleatorio durante 3 turnos; pierde 1 de vida al inicio de cada turno. |
| Jack the Ripper | 7 | 8 | 4 | Puede atacar 2 veces durante su primer turno listo para atacar. |
| Mereoleona Vermillion | 7 | 5 | 5 | Obtiene +1 de ataque al inicio de cada turno, hasta un máximo de 10. |
| Kaiser Granvorka | 7 | 3 | 10 | Provocar: los enemigos deben atacarlo primero. |
| Nozel Silva | 7 | 5 | 7 | Al entrar, obtiene 3 de armadura. |
| Patry | 7 | 7 | 5 | Tiene un 10% de probabilidades de esquivar los ataques recibidos. |
| Rill Boismortier | 7 | 7 | 4 | Crea 2 señuelos con Provocar, 1 de vida y 0 de ataque al entrar. |
| Zenon (Base) | 7 | 5 | 7 | Al entrar, obtiene 2 de armadura. |
| Vanica (100%) | 8 | 6 | 5 | Al atacar a un enemigo, absorbe 2 de vida. |
| William Vangeance | 8 | 6 | 9 | Al entrar, da +3 ATQ a todos tus aliados, incluido él mismo. |
| Yami Sukehiro | 8 | 8 | 8 | Sus ataques ignoran la armadura de las unidades rivales. |
| Zagred | 8 | 5 | 6 | Es inmune durante su primer turno en el campo. |
| Licht | 9 | 7 | 8 | Cuando un enemigo lo daña, recibe 2 de daño de Licht. |
| Noelle (Valkiria) | 9 | 6 | 4 | Al entrar, otorga 3 de armadura a todos tus aliados. |
| Zenon (100%) | 10 | 6 | 8 | Al entrar, obtiene 4 de armadura. |
| Yuno (Espíritu de Boreas) | 10 | 7 | 7 | Al entrar, hace 2 de daño a un enemigo aleatorio y tiene un 10% de probabilidades de esquivar ataques recibidos. |
| Dante (100%) | 11 | 4 | 10 | Resta 2 de ataque y 2 de vida a 2 enemigos aleatorios. Provocar: los enemigos deben atacarlo primero. |
| Julius Novachrono | 11 | 5 | 10 | Congela a todos los enemigos durante 1 turno; no pueden atacar. |
| Lilith y Naamah | 11 | 5 | 9 | Al entrar, invoca una segunda copia de sí mismos. |
| Megicula | 11 | 4 | 10 | Al atacar a un enemigo, hace 1 de daño a sus aliados adyacentes. |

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

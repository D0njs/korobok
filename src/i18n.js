// Все слова игры. Порядок языков: ru, en, de, es.
const S = {
  title: ['Коробок', 'One Match', 'Ein Streichholz', 'Una cerilla'],
  box: ['КОРОБОК', 'ONE MATCH', 'EIN HOLZ', 'CERILLA'],
  tagline: ['Одна спичка, и небо играет песню', 'One match, and the sky plays a song', 'Ein Streichholz, und der Himmel spielt ein Lied', 'Una cerilla y el cielo toca una canción'],
  swipe: ['Чиркни: проведи вверх', 'Swipe up to strike', 'Zum Anzünden nach oben wischen', 'Desliza hacia arriba para encender'],
  blow: ['Взмахни по небу: ветер сдвинет фонарики', 'Swipe the sky: the wind moves the lanterns', 'Wisch über den Himmel: Wind schiebt die Laternen', 'Desliza por el cielo: el viento mueve los faroles'],
  goal: ['Сыграй песню до конца, пока есть спички', 'Play the song to the end before you run out of matches', 'Spiel das Lied zu Ende, solange du Hölzer hast', 'Toca la canción entera antes de quedarte sin cerillas'],
  gold: ['Золотой фонарик вернёт спичку', 'The golden lantern gives a match back', 'Die goldene Laterne bringt ein Holz zurück', 'El farol dorado devuelve una cerilla'],
  sung: ['Песня спета!', 'Song complete!', 'Lied geschafft!', '¡Canción completa!'],
  one: ['Одной спичкой!', 'With a single match!', 'Mit einem einzigen Holz!', '¡Con una sola cerilla!'],
  used: ['Спичек: {n}. Лучшая цепь: {c}', 'Matches used: {n}. Best chain: {c}', 'Hölzer: {n}. Beste Kette: {c}', 'Cerillas: {n}. Mejor cadena: {c}'],
  choose: ['Кого позвать в небо?', 'Who joins the sky?', 'Wer kommt an den Himmel?', '¿A quién llamas al cielo?'],
  lost: ['Спички кончились', 'Out of matches', 'Keine Hölzer mehr', 'Sin cerillas'],
  almost: ['До конца песни оставалось нот: {n}', 'Notes left to the end: {n}', 'Bis zum Ende fehlten Töne: {n}', 'Notas que faltaban: {n}'],
  record: ['Лучшая цепь: {n}', 'Best chain: {n}', 'Beste Kette: {n}', 'Mejor cadena: {n}'],
  far: ['Спето песен: {n}', 'Songs played: {n}', 'Gespielte Lieder: {n}', 'Canciones tocadas: {n}'],
  top: ['Рекорд: {n}', 'Best: {n}', 'Rekord: {n}', 'Récord: {n}'],
  encoreN: ['Песня {n}, на бис', 'Song {n}, encore', 'Lied {n}, Zugabe', 'Canción {n}, bis'], more: ['На бис!', 'Encore!', 'Zugabe!', '¡Otra!'],
  band0: ['+ контрабас', '+ double bass', '+ Kontrabass', '+ contrabajo'], band1: ['+ гитара', '+ guitar', '+ Gitarre', '+ guitarra'], band2: ['+ барабаны', '+ drums', '+ Schlagzeug', '+ batería'], band3: ['+ скрипки', '+ strings', '+ Geigen', '+ violines'], band4: ['+ трубы', '+ brass', '+ Trompeten', '+ trompetas'], band5: ['Весь оркестр!', 'Full orchestra!', 'Ganzes Orchester!', '¡Toda la orquesta!'],
  tourN: ['Гастроли {n}', 'Tour {n}', 'Tournee {n}', 'Gira {n}'], opened: ['Открыты гастроли {n}', 'Tour {n} unlocked', 'Tournee {n} ist offen', 'Gira {n} desbloqueada'],
  heat1: ['Песни длиннее', 'Longer songs', 'Längere Lieder', 'Canciones más largas'], heat2: ['Ветра меньше', 'Less wind', 'Weniger Wind', 'Menos viento'], heat3: ['Спички дарят реже', 'Gift matches are rarer', 'Seltener geschenkte Hölzer', 'Menos cerillas de regalo'],
  heat4: ['В коробке на спичку меньше', 'One match fewer', 'Ein Holz weniger', 'Una cerilla menos'], heat5: ['Песни ещё длиннее', 'Even longer songs', 'Noch längere Lieder', 'Canciones aún más largas'], heat6: ['Небо больше не ждёт', 'The sky waits for no one', 'Der Himmel wartet nicht', 'El cielo ya no espera'],
  heat7: ['Искры гаснут быстрее', 'Sparks fade faster', 'Funken verlöschen schneller', 'Las chispas duran menos'], heat8: ['Самые длинные песни', 'The longest songs', 'Die längsten Lieder', 'Las canciones más largas'], heat9: ['Без золотого фонарика', 'No golden lantern', 'Ohne goldene Laterne', 'Sin farol dorado'],
  songN: ['Песня {n} из {m}', 'Song {n} of {m}', 'Lied {n} von {m}', 'Canción {n} de {m}'],
  again: ['Ещё раз', 'Again', 'Nochmal', 'Otra vez'], home: ['На гастроли', 'On tour', 'Auf Tournee', 'De gira'], share: ['Поделиться', 'Share', 'Teilen', 'Compartir'], copied: ['Ссылка скопирована', 'Link copied', 'Link kopiert', 'Enlace copiado'], close: ['Закрыть', 'Close', 'Schließen', 'Cerrar'],
  two1: ['Одна спичка, два подарка!', 'One match, two gifts!', 'Ein Holz, zwei Geschenke!', '¡Una cerilla, dos regalos!'], two2: ['И второй подарок!', 'And the second gift!', 'Und das zweite Geschenk!', '¡Y el segundo regalo!'], fresh: ['Новинка!', 'New!', 'Neu!', '¡Nuevo!'],
  daily: ['Песня дня', 'Song of the day', 'Lied des Tages', 'Canción del día'], day: ['Три спички. Сколько фонариков зажжёшь?', 'Three matches. How many lanterns can you light?', 'Drei Hölzer. Wie viele Laternen schaffst du?', 'Tres cerillas. ¿Cuántos faroles encenderás?'], lamps: ['Зажжено фонариков', 'Lanterns lit', 'Laternen entzündet', 'Faroles encendidos'],
  streak: ['Дней подряд: {n}', 'Days in a row: {n}', 'Tage in Folge: {n}', 'Días seguidos: {n}'], tomorrow: ['Завтра будет новая песня', 'A new song tomorrow', 'Morgen kommt ein neues Lied', 'Mañana, una canción nueva'], sungN: ['Спето песен подряд', 'Songs in a row', 'Lieder in Folge', 'Canciones seguidas'],
  album: ['Альбом', 'Album', 'Album', 'Álbum'], songsGot: ['Песни: {n} из {m}', 'Songs: {n} of {m}', 'Lieder: {n} von {m}', 'Canciones: {n} de {m}'], star1: ['песня спета', 'finished', 'geschafft', 'completa'], star2: ['тремя спичками', '3 matches', '3 Hölzer', '3 cerillas'], star3: ['одной', '1 match', '1 Holz', '1 cerilla'],
  zoo: ['Кто живёт в небе', 'Who lives in the sky', 'Wer am Himmel lebt', 'Quién vive en el cielo'], inNotes: ['ещё {n} нот', '{n} notes left', 'noch {n} Töne', 'faltan {n} notas'], here: ['Новый гость ждёт в небе', 'A new guest awaits in the sky', 'Ein neuer Gast wartet am Himmel', 'Un nuevo invitado te espera'], soon: ['До нового гостя нот: {n}', 'Notes to the next guest: {n}', 'Töne bis zum nächsten Gast: {n}', 'Notas para el próximo invitado: {n}'],
  gala: ['Все песни спеты!', 'Every song played!', 'Alle Lieder gespielt!', '¡Todas las canciones!'], galaText: ['Весь берег аплодирует тебе', 'The whole shore is cheering for you', 'Das ganze Ufer jubelt dir zu', 'Toda la orilla te aplaude'],
  pause: ['Пауза', 'Paused', 'Pause', 'Pausa'], resume: ['Играть', 'Resume', 'Weiter', 'Seguir'], quit: ['Начать заново', 'Start over', 'Neu beginnen', 'Empezar de nuevo'],
  music: ['Музыка', 'Music', 'Musik', 'Música'], sfx: ['Звуки', 'Sounds', 'Geräusche', 'Sonidos'], buzz: ['Вибрация', 'Vibration', 'Vibration', 'Vibración'], on: ['есть', 'on', 'an', 'sí'], off: ['нет', 'off', 'aus', 'no'],
  nogl: ['Этот браузер слишком старый для игры. Открой ссылку в свежем Safari или Chrome.', 'This browser is too old for the game. Please open the link in a current Safari or Chrome.', 'Dieser Browser ist zu alt für das Spiel. Öffne den Link in einem aktuellen Safari oder Chrome.', 'Este navegador es demasiado antiguo. Abre el enlace en un Safari o Chrome actual.'],
};
// Карточки: [имя, что делает]
const CARDS = {
  lamp: [['Ещё фонарики', 'Плюс пять в небо'], ['More lanterns', 'Five more in the sky'], ['Mehr Laternen', 'Fünf mehr am Himmel'], ['Más faroles', 'Cinco más en el cielo']],
  fish: [['Рыбки', 'Плывут стайкой'], ['Goldfish', 'Swim in a school'], ['Goldfische', 'Schwimmen im Schwarm'], ['Peces', 'Nadan en banco']],
  crane: [['Журавли', 'Горят и летят дальше'], ['Cranes', 'Keep flying on fire'], ['Kraniche', 'Fliegen brennend weiter'], ['Grullas', 'Vuelan en llamas']],
  rabbit: [['Лунные зайцы', 'Искра прыгает к соседям'], ['Moon rabbits', 'Sparks hop to neighbours'], ['Mondhasen', 'Funken hüpfen weiter'], ['Conejos', 'La chispa salta a otros']],
  jelly: [['Медузы', 'Искры висят долго'], ['Jellyfish', 'Sparks linger'], ['Quallen', 'Funken bleiben lange'], ['Medusas', 'Chispas que perduran']],
  star: [['Звёзды', 'Бьют пятью лучами'], ['Stars', 'Shoot five rays'], ['Sterne', 'Schießen fünf Strahlen'], ['Estrellas', 'Lanzan cinco rayos']],
  hedgehog: [['Ёжики', 'Иголки во все стороны'], ['Hedgehogs', 'Needles fly everywhere'], ['Igel', 'Nadeln in alle Richtungen'], ['Erizos', 'Púas en todas partes']],
  bee: [['Пчёлы', 'Рой из восьми'], ['Bees', 'A swarm of eight'], ['Bienen', 'Ein Schwarm aus acht'], ['Abejas', 'Un enjambre de ocho']],
  cat: [['Кот', 'Стягивает всех к себе'], ['Cat', 'Pulls everyone in'], ['Katze', 'Zieht alle an'], ['Gato', 'Atrae a todos']],
  doll: [['Матрёшка', 'Внутри ещё две'], ['Nesting doll', 'Two more inside'], ['Matroschka', 'Zwei weitere drin'], ['Matrioska', 'Dos más dentro']],
  whale: [['Кит', 'Взрыв на полнеба'], ['Whale', 'Bursts across the sky'], ['Wal', 'Explodiert riesig'], ['Ballena', 'Estalla en medio cielo']],
  dragon: [['Дракон', 'Горит от головы до хвоста'], ['Dragon', 'Burns head to tail'], ['Drache', 'Brennt von Kopf bis Schwanz'], ['Dragón', 'Arde de cabeza a cola']],
  pack: [['Полный коробок', 'Плюс пять спичек'], ['Full box', 'Five more matches'], ['Volle Schachtel', 'Fünf Hölzer mehr'], ['Caja llena', 'Cinco cerillas más']],
  tar: [['Смола', 'Все искры висят дольше'], ['Pine tar', 'All sparks last longer'], ['Harz', 'Alle Funken halten länger'], ['Resina', 'Las chispas duran más']],
  powder: [['Порох', 'Все взрывы шире'], ['Gunpowder', 'All bursts are wider'], ['Pulver', 'Alle Explosionen größer'], ['Pólvora', 'Explosiones más amplias']],
  breeze: [['Ветерок', 'Плюс два порыва на спичку'], ['Breeze', 'Two more gusts per match'], ['Brise', 'Zwei Böen mehr pro Holz'], ['Brisa', 'Dos ráfagas más por cerilla']],
};
const LANGS = ['ru', 'en', 'de', 'es']; let L = 0;
export function speak(lang) { const l = lang || (navigator.languages || [navigator.language || 'en']).map(x => x.slice(0, 2)).find(x => LANGS.includes(x) || ['uk', 'be', 'kk'].includes(x)) || 'en'; L = Math.max(0, LANGS.indexOf(['uk', 'be', 'kk'].includes(l) ? 'ru' : l)); document.documentElement.lang = LANGS[L]; return LANGS[L]; }
export const tr = (k, v = {}) => S[k][L].replace(/\{(\w)\}/g, (_, x) => v[x]);
export const card = id => CARDS[id][L];
export const pick = list => list[L];
export { LANGS, S, CARDS };

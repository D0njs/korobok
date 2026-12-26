// Строки интерфейса. Названия спичек, теней и миров лежат в names.js.
import { NAMES } from './names.js';

const S = {
  // ключ: [ru, en, de, es]
  title: ['Коробок', 'Strike Twelve', 'Strike Twelve', 'Strike Twelve'],
  tagline: ['Одна спичка. Один чирк. И весь стол в огне.', 'One match. One strike. The whole table ablaze.', 'Ein Holz. Ein Strich. Der ganze Tisch brennt.', 'Una cerilla. Un gesto. Toda la mesa arde.'],
  tagline0: ['Каждая ошибка вернётся через двенадцать секунд. Каждая удача тоже.', 'Every mistake comes back in twelve seconds. So does every triumph.', 'Jeder Fehler kommt in zwölf Sekunden zurück. Jeder Triumph auch.', 'Cada error vuelve en doce segundos. Cada acierto también.'],
  strike: ['Чиркнуть', 'Strike', 'Anzünden', 'Encender'],
  daily: ['Коробок дня', 'Daily box', 'Schachtel des Tages', 'Caja del día'],
  dailyDone: ['Сегодня: {n}', 'Today: {n}', 'Heute: {n}', 'Hoy: {n}'],
  streak: ['Дней подряд: {n}', 'Days in a row: {n}', 'Tage in Folge: {n}', 'Días seguidos: {n}'],
  endless: ['Бесконечная ночь', 'Endless night', 'Endlose Nacht', 'Noche sin fin'],
  boxes: ['Коробки', 'Boxes', 'Schachteln', 'Cajas'],
  factory: ['Спички', 'Matches', 'Hölzer', 'Cerillas'],
  orders: ['Заказы', 'Orders', 'Aufträge', 'Encargos'],
  album: ['Альбом', 'Album', 'Album', 'Álbum'],
  settings: ['Настройки', 'Settings', 'Einstellungen', 'Ajustes'],
  locked: ['Сначала пройди: {x}', 'Clear {x} first', 'Schaffe zuerst: {x}', 'Supera antes: {x}'],
  grade: ['Сорт {n}', 'Grade {n}', 'Sorte {n}', 'Grado {n}'],
  best: ['Лучший счёт: {n}', 'Best score: {n}', 'Bestwert: {n}', 'Récord: {n}'],
  noBest: ['Ещё не пройдено', 'Not cleared yet', 'Noch nicht geschafft', 'Aún sin superar'],
  loopN: ['Петля {n}', 'Loop {n}', 'Schleife {n}', 'Bucle {n}'],
  ofN: ['из {n}', 'of {n}', 'von {n}', 'de {n}'],
  clean: ['Чисто', 'Clean', 'Sauber', 'Limpio'],
  leaked: ['До свечи дошли: {n}', 'Reached the candle: {n}', 'Bis zur Kerze: {n}', 'Llegaron a la vela: {n}'],
  pick: ['Чиркни: взмахни от спички вверх', 'Strike: swipe up from the match', 'Anzünden: vom Holz nach oben wischen', 'Enciende: desliza hacia arriba'],
  level: ['Уровень {n}', 'Level {n}', 'Stufe {n}', 'Nivel {n}'],
  pause: ['Пауза', 'Paused', 'Pause', 'Pausa'],
  resume: ['Продолжить', 'Resume', 'Weiter', 'Seguir'],
  restart: ['Начать заново', 'Restart', 'Neu starten', 'Reiniciar'],
  leave: ['Уйти к коробкам', 'Back to boxes', 'Zu den Schachteln', 'Volver a las cajas'],
  won: ['Рассвет', 'Dawn', 'Morgenrot', 'Amanecer'],
  lost: ['Свеча погасла', 'The candle is out', 'Die Kerze ist aus', 'La vela se apagó'],
  lostBoss: ['Спички кончились', 'Out of matches', 'Keine Hölzer mehr', 'Sin cerillas'],
  leftN: ['Спичек осталось: {n}', 'Matches left: {n}', 'Hölzer übrig: {n}', 'Cerillas restantes: {n}'],
  reached: ['Дошёл до петли {n}', 'You reached loop {n}', 'Bis Schleife {n}', 'Llegaste al bucle {n}'],
  score: ['Счёт', 'Score', 'Punkte', 'Puntos'],
  record: ['Новый рекорд', 'New record', 'Neuer Rekord', 'Nuevo récord'],
  sparks: ['Искры', 'Sparks', 'Funken', 'Chispas'],
  shadows: ['Тени', 'Shadows', 'Schatten', 'Sombras'],
  flashes: ['Вспышки', 'Flashes', 'Blitze', 'Destellos'],
  combo: ['Серия', 'Chain', 'Serie', 'Cadena'],
  again: ['Ещё раз', 'Again', 'Nochmal', 'Otra vez'],
  next: ['Дальше: {x}', 'Next: {x}', 'Weiter: {x}', 'Siguiente: {x}'],
  home: ['К коробкам', 'Boxes', 'Schachteln', 'Cajas'],
  share: ['Поделиться снимком', 'Share the photo', 'Foto teilen', 'Compartir foto'],
  shareShort: ['Поделиться', 'Share', 'Teilen', 'Compartir'],
  close: ['Закрыть', 'Close', 'Schließen', 'Cerrar'],
  shareText: ['«Коробок», {box}. Счёт {score}. Каждая линия это мой огонь.', 'Strike Twelve, {box}. Score {score}. Every line is my fire.', 'Strike Twelve, {box}. {score} Punkte. Jede Linie ist mein Feuer.', 'Strike Twelve, {box}. {score} puntos. Cada línea es mi fuego.'],
  saved: ['Снимок сохранён', 'Photo saved', 'Foto gespeichert', 'Foto guardada'],
  buy: ['Открыть за {n}', 'Unlock for {n}', 'Für {n} freischalten', 'Desbloquear por {n}'],
  owned: ['В коробке', 'In the box', 'In der Schachtel', 'En la caja'],
  poor: ['Не хватает искр: {n}', '{n} more sparks needed', 'Es fehlen {n} Funken', 'Faltan {n} chispas'],
  labels: ['Этикетки', 'Labels', 'Etiketten', 'Etiquetas'],
  labelHint: ['Одна этикетка меняет всю партию', 'One label changes the whole run', 'Ein Etikett verändert die ganze Partie', 'Una etiqueta cambia toda la partida'],
  wearing: ['Наклеена', 'Applied', 'Aufgeklebt', 'Pegada'],
  wear: ['Наклеить', 'Apply', 'Aufkleben', 'Pegar'],
  photos: ['Снимки', 'Photos', 'Fotos', 'Fotos'],
  noPhotos: ['Здесь будут снимки твоих партий: все пути огня на одной этикетке.', 'Your runs will hang here: every path of fire on a single label.', 'Hier hängen bald deine Partien: alle Feuerwege auf einem Etikett.', 'Aquí colgarán tus partidas: todos los caminos del fuego en una etiqueta.'],
  goals: ['Достижения', 'Achievements', 'Erfolge', 'Logros'],
  newMatch: ['Новая спичка в продаже', 'A new match is on sale', 'Ein neues Holz ist im Angebot', 'Hay una cerilla nueva'],
  orderDone: ['Заказ выполнен: +{n}', 'Order complete: +{n}', 'Auftrag erledigt: +{n}', 'Encargo listo: +{n}'],
  goalDone: ['Достижение: {x}', 'Achievement: {x}', 'Erfolg: {x}', 'Logro: {x}'],
  ordersHint: ['Заказы выполняются сами, пока ты играешь', 'Orders fill up while you play', 'Aufträge erfüllen sich beim Spielen', 'Los encargos avanzan mientras juegas'],
  music: ['Музыка', 'Music', 'Musik', 'Música'],
  sfx: ['Звуки', 'Sounds', 'Klänge', 'Sonidos'],
  buzz: ['Вибрация', 'Vibration', 'Vibration', 'Vibración'],
  calm: ['Меньше вспышек и тряски', 'Fewer flashes and shakes', 'Weniger Blitze und Wackeln', 'Menos destellos y temblor'],
  sens: ['Чуткость пальца', 'Finger sensitivity', 'Fingergefühl', 'Sensibilidad del dedo'],
  lang: ['Язык', 'Language', 'Sprache', 'Idioma'],
  wipe: ['Стереть прогресс', 'Erase progress', 'Fortschritt löschen', 'Borrar progreso'],
  wipeSure: ['Нажми ещё раз, чтобы стереть всё', 'Tap again to erase everything', 'Nochmal tippen, um alles zu löschen', 'Toca otra vez para borrar todo'],
  install: ['Чтобы играть без браузера: «Поделиться», затем «На экран „Домой“».', 'To play without the browser: Share, then Add to Home Screen.', 'Ohne Browser spielen: Teilen, dann „Zum Home-Bildschirm“.', 'Para jugar sin navegador: Compartir y luego Añadir a inicio.'],
  safety: ['Настоящие спички детям не игрушка.', 'Real matches are not toys.', 'Echte Streichhölzer sind kein Spielzeug.', 'Las cerillas de verdad no son un juguete.'],
  noGL: ['Телефон не смог включить графику. Обнови систему или открой игру в другом браузере.', 'This phone could not start the graphics. Update the system or try another browser.', 'Die Grafik startet nicht. Aktualisiere das System oder nimm einen anderen Browser.', 'No se pudo iniciar el gráfico. Actualiza el sistema o prueba otro navegador.'],
  litN: ['Сгорело', 'Burnt', 'Verbrannt', 'Quemadas'],
  bestStrike: ['Лучший чирк', 'Best strike', 'Bester Zug', 'Mejor golpe'],
  table: ['Стол {n}', 'Table {n}', 'Tisch {n}', 'Mesa {n}'],
  needLight: ['Нужно света: {n}', 'Light needed: {n}', 'Licht nötig: {n}', 'Luz necesaria: {n}'],
  dawn: ['Светло!', 'Bright!', 'Hell!', '¡Luz!'],
  dark: ['Темно', 'Darkness', 'Dunkel', 'Oscuridad'],
  savedN: ['Сбережено чирков: {n}', 'Strikes saved: {n}', 'Gesparte Hölzer: {n}', 'Cerillas ahorradas: {n}'],
  willBurn: ['Загорится: {n}', 'Will burn: {n}', 'Es brennen: {n}', 'Arderán: {n}'],
  handEmpty: ['Коробок пуст', 'The box is empty', 'Schachtel leer', 'La caja está vacía'],
  shake: ['Встряхнуть коробок', 'Shake the box', 'Schachtel schütteln', 'Agitar la caja'],
  empty: ['Сначала выложи спички на стол', 'Lay some matches first', 'Leg zuerst Hölzer auf den Tisch', 'Primero pon cerillas en la mesa'],
  burntFinger: ['Ай! Догорела в пальцах', 'Ouch! Burnt to your fingers', 'Autsch! Bis zu den Fingern', '¡Ay! Se quemó en los dedos'],
  label: ['Этикетка', 'Label', 'Etikett', 'Etiqueta'],
  pickMatch: ['Возьми спичку в коробок', 'Take a match for your box', 'Nimm ein Holz in die Schachtel', 'Elige una cerilla para la caja'],
  pickLabel: ['Наклей этикетку', 'Stick on a label', 'Kleb ein Etikett auf', 'Pega una etiqueta'],
  picksN: ['Ещё выборов: {n}', 'Picks left: {n}', 'Noch {n} mal wählen', 'Elecciones: {n}'],
  pair: ['Даёт две', 'You get two', 'Du bekommst zwei', 'Recibes dos'],
  have: ['Есть {n}, дадут ещё две', 'You have {n}, get two more', 'Du hast {n}, zwei dazu', 'Tienes {n}, recibes dos'],
  teach_lay: ['Тяни спичку на стол', 'Drag a match onto the table', 'Zieh ein Holz auf den Tisch', 'Arrastra una cerilla a la mesa'],
  teach_join: ['Клади так, чтобы спички касались', 'Make the matches touch', 'Die Hölzer müssen sich berühren', 'Haz que se toquen'],
  teach_strike: ['Проведи по тёрке и поднеси огонь', 'Swipe the striker, bring the flame', 'Über die Reibe ziehen, Feuer bringen', 'Frota la lija y acerca el fuego'],
};

export const LANGS = ['ru', 'en', 'de', 'es'];
export const LANG_NAMES = { ru: 'Русский', en: 'English', de: 'Deutsch', es: 'Español' };
let cur = 0;
export function setLang(code) {
  const c = code || (navigator.language || 'en').slice(0, 2).toLowerCase();
  const near = { uk: 'ru', be: 'ru', kk: 'ru' };
  cur = Math.max(0, LANGS.includes(c) ? LANGS.indexOf(c) : LANGS.indexOf(near[c] || 'en'));
  document.documentElement.lang = LANGS[cur];
  document.title = t('title');
}
export const lang = () => LANGS[cur];
export function t(key, vars) {
  let s = S[key] ? S[key][cur] : key;
  if (vars) for (const k in vars) s = s.replace('{' + k + '}', typeof vars[k] === 'number' ? num(vars[k]) : vars[k]);
  return s;
}
// Имя и описание из names.js: name('matches', 'plain') -> 'Простая'
export function name(group, id, i = 0) {
  const g = (NAMES[LANGS[cur]] || NAMES.en || {})[group] || {};
  return (g[id] && g[id][i]) || (i ? '' : id);
}
export const num = n => n.toLocaleString(LANGS[cur]);

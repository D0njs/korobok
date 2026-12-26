// Быстрая проверка: игра загрузилась без ошибок. node tests/boot.mjs
import { open } from './play.mjs';
const g = await open(390, 844, 8600 + Math.floor(Math.random() * 300));
console.log(g.errors.length ? g.errors.slice(0, 5) : 'загрузка без ошибок', await g.page.evaluate(() => window.korobok && window.korobok.mode));
await g.close();

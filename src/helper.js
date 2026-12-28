// Помощник в отдельном потоке: высчитывает звуки, пока игра спокойно рисует.
import { synth } from './synth.js';

onmessage = ({ data: [key, sr] }) => { const d = synth(key, sr); postMessage([key, d], [d.buffer]); };

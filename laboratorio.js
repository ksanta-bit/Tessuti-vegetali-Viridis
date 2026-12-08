'use strict';
const all = window.TAVOLE;
const elm = id => document.getElementById(id);
const field = elm('vista');
const box = elm('tavola');
const panel = elm('scheda');
const modes = ['esplora', 'sfida'];
const title = elm('nome-tavola');
const hintButton = elm('indizio');
const nextButton = elm('avanti');
const live = elm('riscontro');
const progress = elm('avanzamento');
const text = elm('testo');
const heading = elm('richiesta');
let scene = all[0];
let mode = 'esplora';
let order = [];
let index = 0;
let previousErrors = false;
let score = 0;
let locked = false;
let selected = -1;

for (const item of all) {
  const option = new Option(item.title, item.id);
  field.add(option);
}
function svg(type, values) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', type);
  for (const [key, value] of Object.entries(values)) node.setAttribute(key, value);
  return node;
}
function current() { return order[index]; }
function putFeedback(value, state = '') {
  live.textContent = value;
  live.dataset.state = state;
}
function shuffle(entries) {
  for (let i = entries.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [entries[i], entries[j]] = [entries[j], entries[i]];
  }
  return entries;
}
function newRound() {
  order = shuffle(scene.points.map((_, number) => number));
  index = 0;
  score = 0;
  previousErrors = false;
  locked = false;
  selected = -1;
}
function updateMarked() {
  for (const button of box.querySelectorAll('.pin')) {
    const active = Number(button.dataset.mark) === selected;
    button.setAttribute('aria-pressed', String(active));
    button.disabled = mode === 'sfida' && locked;
  }
  for (const group of box.querySelectorAll('svg g[data-mark]')) {
    group.classList.toggle('scelto', Number(group.dataset.mark) === selected);
  }
}
function buildFigure() {
  box.replaceChildren();
  const img = new Image();
  img.src = scene.art;
  img.alt = scene.title + '. ' + scene.intro;
  img.width = 900;
  img.height = 550;
  box.append(img);
  const caption=elm('didascalia');
  caption.replaceChildren();
  caption.textContent=scene.credit ? 'Fotografia in sezione. ' : 'Modello illustrativo senza scala. Ogni freccia indica un punto da osservare. ';
  if(scene.credit) {
    const link=document.createElement('a');
    link.href=scene.creditUrl;
    link.textContent=scene.credit;
    caption.append(link);
  }
  const lines = svg('svg', {viewBox:'0 0 900 550', 'aria-hidden':'true', class:'linee'});
  box.append(lines);
  for (const [number, item] of scene.points.entries()) {
    const dx = item.lx - item.x;
    const dy = item.ly - item.y;
    const norm = Math.hypot(dx,dy) || 1;
    const ux = dx / norm, uy = dy / norm;
    const x = item.x + ux * 70, y = item.y + uy * 70;
    const ax = item.x + ux * 13, ay = item.y + uy * 13;
    const group = svg('g', {'data-mark':number});
    group.append(
      svg('path',{d:`M ${x} ${y} L ${ax} ${ay}`, class:'linea-tratto'}),
      svg('path',{d:`M ${item.x} ${item.y} L ${ax-uy*6} ${ay+ux*6} L ${ax+uy*6} ${ay-ux*6} Z`, class:'linea-punta'})
    );
    lines.append(group);
    const button = document.createElement('button');
    button.className = 'pin';
    button.type = 'button';
    button.dataset.mark = String(number);
    button.style.left = `${x / 9}%`;
    button.style.top = `${y / 5.5}%`;
    button.textContent = String(number+1);
    button.setAttribute('aria-label', mode === 'esplora' ? `Punto ${number+1}, ${item.name}` : `Punto ${number+1}`);
    button.addEventListener('click', ()=>choose(number));
    box.append(button);
  }
  updateMarked();
}
function updateQuestion(focus = false) {
  putFeedback('');
  hintButton.hidden = mode !== 'sfida' || index >= order.length;
  nextButton.hidden = true;
  elm('ricomincia').hidden = mode !== 'sfida';
  if (mode === 'esplora') {
    heading.textContent='Seleziona un punto della figura';
    text.textContent=scene.intro;
    progress.textContent=scene.pages + ' di Viridis';
  } else if (index < order.length) {
    heading.textContent=scene.points[current()].question;
    text.textContent='Scegli il punto a cui arriva la freccia.';
    progress.textContent=`Domanda ${index+1} di ${order.length} · ${score} al primo tentativo`;
  } else {
    heading.textContent='Tavola completata';
    text.textContent=`Hai riconosciuto ${score} strutture su ${order.length} al primo tentativo, senza indizio.`;
    progress.textContent='Scegli un’altra tavola o ricomincia.';
  }
  if (focus) heading.focus();
}
function choose(number) {
  if (mode === 'esplora') {
    selected = number;
    const item = scene.points[number];
    heading.textContent=item.name;
    text.textContent=item.explanation;
    putFeedback(`Punto ${number+1} selezionato.`);
  } else if (!locked && index < order.length) {
    const item = scene.points[number];
    if (number === current()) {
      if (!previousErrors) score += 1;
      selected = number;
      locked = true;
      putFeedback(`Esatto. ${item.explanation}`,'corretto');
      hintButton.hidden=true;
      nextButton.textContent=index+1===order.length ? 'Vedi il risultato' : 'Prossima domanda';
      nextButton.hidden=false;
      nextButton.focus();
      progress.textContent=`Domanda ${index+1} di ${order.length} · ${score} al primo tentativo`;
    } else {
      previousErrors = true;
      selected = number;
      putFeedback('Riprova. ' + scene.points[current()].hint,'riprova');
    }
  }
  updateMarked();
}
function changeMode(next, focus = false) {
  mode = next;
  modes.forEach(k=>elm(k).setAttribute('aria-pressed',String(k === next)));
  newRound();
  buildFigure();
  updateQuestion(focus);
}
field.addEventListener('change',()=>{
  scene=all.find(s=>s.id===field.value);
  title.textContent=scene.title;
  changeMode(mode);
});
modes.forEach(k=>elm(k).addEventListener('click',()=>changeMode(k)));
hintButton.addEventListener('click',()=>{
  if (!locked && index < order.length) {
    previousErrors=true;
    putFeedback(scene.points[current()].hint);
  }
});
nextButton.addEventListener('click',()=>{
  index += 1;
  locked = index >= order.length;
  selected=-1;
  previousErrors=false;
  updateQuestion(true);
  updateMarked();
});
elm('ricomincia').addEventListener('click',()=>changeMode('sfida',true));
const id = location.hash.replace(/^#tavola-/, '');
const direct = all.find(s => s.id === id);
if (direct) { scene=direct; field.value=direct.id; }
title.textContent=scene.title;
changeMode('esplora');

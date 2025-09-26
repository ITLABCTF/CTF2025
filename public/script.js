// script.js
// - bouton qui se promène
// - écoute globale du clavier (buffer) ; quand buffer contient la phrase -> envoi serveur
// - si serveur renvoie ok -> affichage décoratif du flag

const btn = document.getElementById('ctf-btn');
const area = document.getElementById('wandering-area');
const flagContainer = document.getElementById('flag-container');

let running = true;
function moveBtnRandomly() {
  const rect = area.getBoundingClientRect();
  const btnRect = btn.getBoundingClientRect();
  const maxX = Math.max(0, rect.width - btnRect.width - 8);
  const maxY = Math.max(0, rect.height - btnRect.height - 8);
  const x = Math.random() * maxX;
  const y = Math.random() * maxY;
  btn.style.transform = `translate(${x}px, ${y}px)`;
  btn.style.boxShadow = `0 8px 24px rgba(2,8,12,0.55)`;
}
const interval = setInterval(moveBtnRandomly, 1200);
moveBtnRandomly();

btn.addEventListener('click', () => {
  btn.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 250 });
});

// --- keyboard capture ---
let buffer = '';
const TARGET = '1 octobre 1985';
const MAX_BUFFER = 60; // éviter mémoire infinie

// ignore keypress when focus on inputs (we have none), but keep defensive
function allowedKey(e) {
  if (e.key.length === 1) return true; // characters
  if (e.key === 'Backspace' || e.key === 'Enter' || e.key === ' ' ) return true;
  return false;
}

window.addEventListener('keydown', (e) => {
  if (!allowedKey(e)) return;
  // normalize: accept lowercased characters and spaces; ignore modifiers
  if (e.ctrlKey || e.metaKey || e.altKey) return;

  if (e.key === 'Backspace') {
    buffer = buffer.slice(0, -1);
  } else if (e.key === 'Enter') {
    buffer += '\n';
  } else {
    buffer += e.key;
  }

  // keep size limited
  if (buffer.length > MAX_BUFFER) buffer = buffer.slice(-MAX_BUFFER);

  // check if buffer contains the phrase (case-insensitive)
  if (buffer.toLowerCase().includes(TARGET)) {
    // Prevent multiple triggers
    if (window.__flagRequested) return;
    window.__flagRequested = true;
    requestFlag(TARGET).then(res => {
      if (res.ok) showFlag(res.flag);
      else {
        // clear buffer to prevent repeated failing attempts
        buffer = '';
        window.__flagRequested = false;
      }
    }).catch(()=>{ window.__flagRequested = false; buffer = ''; });
  }
});

// --- request flag from server ---
async function requestFlag(phrase) {
  try {
    const resp = await fetch('/api/get-flag', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passphrase: phrase })
    });
    if (!resp.ok) {
      const data = await resp.json().catch(()=>({ message:"Erreur" }));
      return { ok: false, message: data.message || 'Non autorisé' };
    }
    const json = await resp.json();
    return json;
  } catch (e) {
    return { ok: false, message: 'Erreur réseau' };
  }
}

// --- fancy reveal ---
function showFlag(flagText) {
  // build DOM
  const wrapper = document.createElement('div');
  wrapper.className = 'flag-card';

  // garland area (top)
  const garlands = document.createElement('div');
  garlands.className = 'garlands';
  // create colored dots
  const colors = ['#ff6b6b','#ffd93d','#9bdeac','#5ad1ff','#ff9dd6','#d6a1ff'];
  for (let i=0;i<12;i++){
    const dot = document.createElement('span');
    dot.className = 'garland-dot';
    dot.style.background = colors[i % colors.length];
    dot.style.animationDelay = (i*80)+'ms';
    dot.style.marginLeft = (i===0?12:20)+'px';
    garlands.appendChild(dot);
  }
  wrapper.appendChild(garlands);

  // flag content
  const txt = document.createElement('div');
  txt.className = 'flag-text';
  txt.textContent = flagText;
  const sub = document.createElement('div');
  sub.className = 'flag-sub';
  sub.textContent = 'Félicitations — message trouvé';

  wrapper.appendChild(txt);
  wrapper.appendChild(sub);

  // append to container and show
  flagContainer.innerHTML = '';
  flagContainer.appendChild(wrapper);
  flagContainer.classList.remove('flag-hidden');
  flagContainer.classList.add('flag-visible');

  // small confetti: create floating squares
  for (let i=0;i<20;i++){
    const c = document.createElement('div');
    c.style.position='absolute';
    c.style.left = Math.random()*80 + '%';
    c.style.top = Math.random()*40 + '%';
    c.style.width = (6+Math.random()*10)+'px';
    c.style.height = c.style.width;
    c.style.background = colors[Math.floor(Math.random()*colors.length)];
    c.style.opacity = Math.random()*.9+.5;
    c.style.borderRadius = (Math.random()>.5)?'2px':'50%';
    c.style.transform = `translateY(-20px) rotate(${Math.random()*360}deg)`;
    c.style.pointerEvents = 'none';
    c.style.animation = `confettiFall ${2000+Math.random()*1400}ms linear forwards`;
    c.style.zIndex = 50;
    flagContainer.appendChild(c);
  }

  // add keyframes for confetti dynamically (only once)
  if (!document.getElementById('confetti-style')) {
    const style = document.createElement('style');
    style.id = 'confetti-style';
    style.textContent = `
      @keyframes confettiFall {
        0% { transform: translateY(-40px) rotate(0deg); opacity:1 }
        100% { transform: translateY(260px) rotate(360deg); opacity:0 }
      }
    `;
    document.head.appendChild(style);
  }
}

// server.js
const express = require('express');
const bodyParser = require('body-parser');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const path = require('path');

const app = express();
app.use(helmet());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// Rate limiter pour empêcher bruteforce rapide
const limiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 12,             // max 12 requêtes par IP par minute
  standardHeaders: true,
  legacyHeaders: false
});
app.use('/api/', limiter);

// Flag stocké en variable d'environnement (meilleure pratique)
const FLAG = process.env.FLAG || null; // -> définir en prod / ne pas committer

// Endpoint d'extraction du flag — POST JSON { passphrase: "..." }
app.post('/api/get-flag', (req, res) => {
  const input = typeof req.body.passphrase === 'string' ? req.body.passphrase : '';
  // On exige une correspondance exacte (sans trim côté client) mais on peut normaliser.
  // Ici on accepte la phrase exacte "1 octobre 1985" (insensible à la casse)
  if (input.trim().toLowerCase() === '1 octobre 1985') {
    if (!FLAG) {
      return res.status(500).json({ ok: false, message: 'Flag non configuré sur le serveur.' });
    }
    return res.json({ ok: true, flag: FLAG });
  } else {
    return res.status(403).json({ ok: false, message: 'Rien à voir ici.' });
  }
});

// small safeguard: don't leak flag in stack traces
process.on('uncaughtException', (err) => {
  console.error('Erreur serveur :', err && err.message);
});

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`Serveur démarré sur http://localhost:${port}`));

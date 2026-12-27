// Crea el repo en GitHub (si no existe) y sube el código. Se borra al terminar.
import { spawnSync } from 'node:child_process';

const NAME = 'boletas-facturas';

function token() {
  const r = spawnSync('git', ['credential', 'fill'], {
    input: 'protocol=https\nhost=github.com\n\n',
    encoding: 'utf8',
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
  });
  const out = r.stdout || '';
  const m = out.match(/^password=(.+)$/m);
  if (!m) throw new Error('No hay token de GitHub guardado');
  return m[1].trim();
}

const T = token();
const H = { Authorization: `Bearer ${T}`, Accept: 'application/vnd.github+json', 'User-Agent': 'freebuff' };

const me = await (await fetch('https://api.github.com/user', { headers: H })).json();
console.log('usuario:', me.login);
if (!me.login) { console.log('respuesta:', JSON.stringify(me)); process.exit(1); }

let repo = await (await fetch(`https://api.github.com/repos/${me.login}/${NAME}`, { headers: H })).json();
if (repo.message === 'Not Found') {
  const r = await fetch('https://api.github.com/user/repos', {
    method: 'POST',
    headers: { ...H, 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: NAME, private: true, description: 'Lector de boletas y facturas (Angular + NestJS)' }),
  });
  repo = await r.json();
  console.log('repositorio creado:', r.status, repo.full_name || repo.message);
} else {
  console.log('repositorio ya existe:', repo.full_name);
}
if (!repo.clone_url) process.exit(1);
console.log('clone:', repo.clone_url);

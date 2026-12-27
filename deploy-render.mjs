// Crea el servicio web de la API en Render. Se borra al terminar.
import { readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

const KEY = process.env.RENDER_KEY;
const OWNER = 'tea-dco7i6mk1f9s73arrlp0';
const API = 'https://api.render.com/v1';
const H = { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json', Accept: 'application/json' };

function envFile(path) {
  const map = {};
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m) map[m[1]] = m[2].trim();
  }
  return map;
}

const local = envFile('backend/.env');
const vars = [
  ['NODE_VERSION', '22.12.0'],
  ['HOST', '0.0.0.0'],
  ['JWT_SECRET', randomBytes(32).toString('hex')],
  ['JWT_EXPIRES_IN', '7d'],
  ['GEMINI_MODEL', local.GEMINI_MODEL || 'gemini-3.5-flash-lite'],
  ['GEMINI_API_KEY', local.GEMINI_API_KEY],
  ['CLOUDINARY_URL', local.CLOUDINARY_URL],
  ['CLOUDINARY_CLOUD_NAME', local.CLOUDINARY_CLOUD_NAME],
  ['CLOUDINARY_API_KEY', local.CLOUDINARY_API_KEY],
  ['CLOUDINARY_API_SECRET', local.CLOUDINARY_API_SECRET],
  ['CORS_ORIGIN', 'https://frontend-three-flame-30.vercel.app'],
].filter(([, v]) => v);

const body = {
  type: 'web_service',
  name: 'boletas-api',
  ownerId: OWNER,
  repo: 'https://github.com/larryvastian/boletas-facturas',
  branch: 'main',
  autoDeploy: 'yes',
  rootDir: 'backend',
  envVars: vars.map(([key, value]) => ({ key, value })),
  serviceDetails: {
    env: 'node',
    plan: 'free',
    region: 'oregon',
    healthCheckPath: '/api/health',
    envSpecificDetails: {
      buildCommand: 'npm install && npm run build',
      startCommand: 'npm run start:prod',
    },
  },
};

const r = await fetch(`${API}/services`, { method: 'POST', headers: H, body: JSON.stringify(body) });
const txt = await r.text();
console.log('status:', r.status);
try {
  const j = JSON.parse(txt);
  if (j.service) {
    console.log('id:', j.service.id);
    console.log('url:', j.service.serviceDetails?.url || 'sin URL aún');
  } else {
    console.log(JSON.stringify(j, null, 2).slice(0, 1500));
  }
} catch {
  console.log(txt.slice(0, 1500));
}

# Boletas y Facturas — lector inteligente

Sube una foto o un PDF de una boleta o factura. La IA (Gemini) lee los datos, tú los revisas, los confirmas y quedan en una lista con resumen de total, IGV, top de proveedores y exportación a Excel.

## Demo pública

- App: <https://boletas-ia.vercel.app>
- Usuario de prueba: `demo@demo.com` / `123456`
- API: <https://boletas-api-36cx.onrender.com/api>

La app publicada corre en **modo demostración** (base en memoria): un aviso en pantalla lo indica y los datos se reinician cuando el servicio se reinicia. El usuario demo y sus comprobantes de ejemplo se crean solos en cada arranque.

![Panel con totales, gráfico mensual y top de proveedores](capturas/panel.png)

![Inicio de sesión con el aviso de modo demostración](capturas/login.png)

## Stack

- **Frontend:** Angular 22 + Angular Material (`frontend/`).
- **Backend:** NestJS + Mongoose (`backend/`).
- **Base de datos:** MongoDB (local o Atlas).
- **Archivos:** Cloudinary (o disco local en `backend/uploads` si no hay claves).
- **IA:** Gemini (devuelve JSON).
- **Excel:** ExcelJS. **Gráfico:** Chart.js.

## Puesta en marcha

```bash
# Backend
cd backend
cp .env.example .env   # completa las variables
npm install
npm run start:dev      # http://127.0.0.1:3000/api

# Frontend
cd frontend
npm install
npm start              # http://127.0.0.1:4200
```

### Variables del backend

| Variable | Uso |
| --- | --- |
| `MONGODB_URI` | Cadena de conexión de MongoDB (Atlas o local). |
| `JWT_SECRET` | Firma de los tokens. |
| `JWT_EXPIRES_IN` | Duración del token (por ejemplo `7d`). |
| `GEMINI_API_KEY` | Clave de Google AI Studio. |
| `GEMINI_MODEL` | Modelo a usar (por ejemplo `gemini-3.5-flash-lite`). |
| `CLOUDINARY_URL` | `cloudinary://api_key:api_secret@cloud_name`. También sirven `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` y `CLOUDINARY_API_SECRET` por separado. |
| `CORS_ORIGIN` | Origen del frontend en producción. |
| `PUBLIC_URL` | URL pública de la API para armar las URLs de los archivos. |
| `UPLOAD_DIR` | Carpeta local de respaldo (por defecto `uploads`). |

Sin `CLOUDINARY_*` los archivos se guardan en disco. En Render el disco es efímero, así que en producción Cloudinary es obligatorio.

Sin `MONGODB_URI` la API arranca en **modo demostración**: usa una base MongoDB en memoria. Sirve para probar, pero los usuarios y los comprobantes se pierden cada vez que el servicio se reinicia. Para guardar los datos de verdad hay que definir `MONGODB_URI`.

## Límites de subida

- Formatos: JPG, PNG, WEBP y PDF.
- Tamaño máximo: **15 MB**. Si el archivo pesa más, la API responde `413` con el mensaje en español y la app lo muestra en pantalla.

## Cloudinary: abrir las URLs de PDF

Cloudinary **bloquea la entrega de PDF y ZIP por defecto en las cuentas nuevas y gratis**. El archivo se sube y se borra bien, pero al abrir su URL la API responde `401` con `deny or ACL failure`.

Para que las URLs de los PDF se abran hay que activar el ajuste en la cuenta:

1. Entra a <https://console.cloudinary.com/app/settings/security>.
2. Activa **Allow delivery of PDF and ZIP files**.
3. Guarda el cambio y vuelve a probar la URL del PDF.

No hay API para este cambio: se hace solo desde la consola. Los JPG, PNG y WEBP no se ven afectados.

Los PDF se suben con `resource_type: 'image'` para poder previsualizarlos en el navegador. El campo `resourceType` guardado en cada comprobante es el que se usa al borrar.

## Deploy

1. **MongoDB Atlas:** crea el clúster y copia la cadena `mongodb+srv://...` en `MONGODB_URI`.
2. **Render (API):** usa `render.yaml` (`rootDir: backend`, health check `/api/health`). Carga `MONGODB_URI`, `GEMINI_API_KEY`, `CLOUDINARY_*` (o `CLOUDINARY_URL`), `CORS_ORIGIN` y `PUBLIC_URL`.
3. **Vercel (frontend):** publica `frontend/` con su `vercel.json`; apunta `apiUrl` al dominio de Render.

Direcciones publicadas:

- API: <https://boletas-api-36cx.onrender.com/api>
- App: <https://boletas-ia.vercel.app> (también <https://frontend-three-flame-30.vercel.app>)
- Código: <https://github.com/larryvastian/boletas-facturas>

## Pruebas rápidas

```bash
curl http://127.0.0.1:3000/api/health
```

- Registro: `POST /api/auth/register` → `201` (repetido → `400`).
- Login: `POST /api/auth/login` → `{ token, user }` (clave mala → `401`).
- Extraer: `POST /api/receipts/extract` con `archivo` (sin archivo → `400`, más de 15 MB → `413`).
- Lista: `GET /api/receipts?q=RUC`;
  resumen: `GET /api/dashboard/resumen`; Excel: `GET /api/dashboard/exportar`.
- Borrar: `DELETE /api/receipts/:id` (`200`; id inexistente → `404`).

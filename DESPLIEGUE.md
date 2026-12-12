# Despliegue gratuito para la demo

Objetivo: que la app funcione sin el portátil ni `localhost`, en iPhone y Android, y sin pagar nada.

| Pieza | Dónde va | Coste |
|---|---|---|
| Base de datos (PostgreSQL) | **Neon**, plan Free | 0 € |
| Backend (NestJS) | **Render**, plan Free | 0 € |
| Mantener el backend despierto | **cron-job.org** | 0 € |
| App en iPhone y Android | **EAS Update + Expo Go** | 0 € |
| App instalable en Android | **EAS Build** (APK) | 0 € |

Tiempo total aproximado: 1 h 30 min, más la espera de la cola de EAS Build para el APK, que puede ser larga en el plan gratis. **Lanzad el APK con al menos un día de margen.**

---

## Qué está preparado en esta rama

- `render.yaml`: configuración de Render (servicio `pinmaternidad-api`, plan free, Frankfurt, carpeta `backend`).
- `backend/package.json`:
  - `build:deploy`: instala dependencias, genera Prisma y compila.
  - `start:deploy`: aplica las migraciones y arranca el servidor.
  - `start:prod` corregido: el build deja la salida en `dist/src/main`, no en `dist/main`.
- `backend/src/main.ts`: CORS activado.
- `frontend/src/api/config.ts`: usa `EXPO_PUBLIC_API_URL` si existe. Si no existe (en local con `npx expo start`), sigue usando la IP del portátil, así que el desarrollo en local funciona igual que antes.
- `frontend/eas.json`: perfil `preview` (APK de Android, canal `preview`, entorno `preview`).
- `frontend/app.json`:
  - `runtimeVersion: { policy: "sdkVersion" }`, necesario para que Expo Go abra las actualizaciones publicadas.
  - Identificadores `com.pinmaternidad.app` para Android e iOS.

---

## Antes de empezar

- Tener a mano los valores de `backend/.env` (`GEMINI_API_KEY`, `GEMINI_MODEL`, `DEMO_RESET_KEY`). Se copian en Render.
- Tener estos cambios en **`main`** en GitHub (merge de la rama `despliegue`). Render despliega desde `main`.
- Node instalado (ya lo tenéis).

---

## Paso 1. Crear la base de datos en Neon (10 min)

1. Entra en https://neon.tech y regístrate con GitHub.
2. **Create project**:
   - Project name: `pinmaternidad`
   - Postgres version: la que venga por defecto (16 o superior vale)
   - Region: **AWS Europe Central 1 (Frankfurt)**, la misma región que Render
3. Al crearse aparece **Connection string**. Antes de copiarla:
   - **Desactiva "Connection pooling"**. Prisma necesita la conexión directa para las migraciones.
   - Copia la cadena. Tiene esta forma:
     `postgresql://neondb_owner:XXXX@ep-algo-123456.eu-central-1.aws.neon.tech/neondb?sslmode=require`
4. Guárdala, porque se usa en los pasos 2 y 3. **Es una contraseña: no la subas a Git ni la pegues en el chat del grupo.**

## Paso 2. Cargar las tablas y los datos de la demo en Neon (5 min)

Desde tu portátil, en PowerShell:

```powershell
cd C:\Users\Usuario\Desktop\pinAppMaternidad\backend
$env:DATABASE_URL = "PEGA_AQUI_LA_CADENA_DE_NEON"
npx prisma migrate deploy
npx prisma db seed
Remove-Item Env:DATABASE_URL
```

- Comprueba en la salida que pone `Datasource "db": PostgreSQL database "neondb" ... at "ep-....neon.tech"`. Si pone `localhost`, para: la variable no se ha aplicado.
- `migrate deploy` debe aplicar todas las migraciones y `db seed` terminar sin errores.
- En Neon → **Tables** deberías ver las tablas con datos.

## Paso 3. Desplegar el backend en Render (15 min)

1. Entra en https://render.com y regístrate con GitHub. No pide tarjeta para el plan Free.
2. **New + → Blueprint**.
3. Conecta el repositorio `rgomarg/pinAppMaternidad` y elige la rama **`main`**. Render lee `render.yaml`.
4. Te pedirá los valores de las variables marcadas como secretas:

   | Variable | Valor |
   |---|---|
   | `DATABASE_URL` | La cadena de Neon del paso 1 |
   | `GEMINI_API_KEY` | La de `backend/.env` |
   | `GEMINI_MODEL` | La de `backend/.env` |
   | `DEMO_RESET_KEY` | La de `backend/.env` (es el código del botón de reiniciar la demo) |

5. **Apply** y espera a que el despliegue termine (5–10 min). En **Logs** debe aparecer `Nest application successfully started`.
6. Copia la URL del servicio, arriba a la izquierda. Debería ser `https://pinmaternidad-api.onrender.com`. **Si el nombre estaba cogido, Render te dará otra parecida: usa esa en los pasos siguientes.**
7. Prueba en el navegador `https://TU-URL.onrender.com/`. Debe responder `Hello World!`.

> Si el Blueprint da problemas, se puede crear igual con **New + → Web Service**: rama `main`, Root Directory `backend`, Build Command `npm run build:deploy`, Start Command `npm run start:deploy`, Instance Type **Free** y las mismas variables de entorno.

## Paso 4. Mantener el backend despierto (5 min)

El plan Free de Render apaga el servidor tras 15 min sin peticiones, y con eso se pararían las notificaciones programadas y la primera carga tardaría unos 50 s. Para evitarlo:

1. Entra en https://cron-job.org y crea una cuenta gratis.
2. **Create cronjob**:
   - URL: `https://TU-URL.onrender.com/`
   - Schedule: **Every 10 minutes**
3. Guarda. Las 750 h gratis al mes de Render cubren un servicio encendido todo el mes.

## Paso 5. Configurar Expo (15 min)

Hazlo con una cuenta de Expo que sea **miembro de la organización `pinMaternidad`**, que es el `owner` en `app.json`.

1. Instala la CLI de EAS e inicia sesión:
   ```powershell
   npm install --global eas-cli
   eas login
   eas whoami
   ```
2. Vincula el proyecto y configura las actualizaciones:
   ```powershell
   cd C:\Users\Usuario\Desktop\pinAppMaternidad\frontend
   eas update:configure
   ```
   Esto añade `updates.url` y `extra.eas.projectId` a `app.json`. Si te ofrece instalar `expo-updates`, acepta: el APK lo necesita para recibir actualizaciones. **Revisa después que `runtimeVersion` sigue siendo `{ "policy": "sdkVersion" }`.** Si lo ha cambiado, vuelve a ponerlo.
3. Crea la variable con la URL del backend:
   - En https://expo.dev entra en el proyecto → **Environment variables** → **Add variable**:
     - Name: `EXPO_PUBLIC_API_URL`
     - Value: `https://TU-URL.onrender.com` (sin `/` al final)
     - Environments: marca **preview**
     - Visibility: **Plain text**
   - O bien por consola:
     ```powershell
     eas env:create --name EXPO_PUBLIC_API_URL --value https://TU-URL.onrender.com --environment preview --visibility plaintext
     ```
4. Sube los cambios de `app.json`:
   ```powershell
   git add app.json package.json package-lock.json
   git commit -m "Configurar EAS Update"
   git push
   ```
5. Añade al equipo: en expo.dev → organización **pinMaternidad** → **Members** → invita a cada compañero.

## Paso 6. Publicar la app para iPhone y Android con Expo Go (10 min)

1. Publica el código de la app en los servidores de Expo:
   ```powershell
   cd C:\Users\Usuario\Desktop\pinAppMaternidad\frontend
   eas update --channel preview --environment preview --message "Demo feria"
   ```
2. Al terminar, la consola muestra un enlace a la actualización en expo.dev. Ábrelo y pulsa **Preview**: aparece un QR.
3. En cada móvil:
   - Instala **Expo Go** desde la App Store o Google Play.
   - Abre Expo Go e **inicia sesión con tu cuenta de Expo** (la que es miembro de `pinMaternidad`).
   - Escanea el QR: en iPhone con la cámara, en Android desde Expo Go.
4. La app carga desde internet. Para comprobarlo, apaga el portátil y usa los datos móviles: debe funcionar igual.

## Paso 7. APK instalable para Android (5 min de trabajo + cola)

1. Opcional: en `app.json` cambia `"name": "frontend"` por el nombre que queréis ver debajo del icono.
2. Lanza el build:
   ```powershell
   cd C:\Users\Usuario\Desktop\pinAppMaternidad\frontend
   eas build --platform android --profile preview
   ```
   - Si pregunta por crear un Android Keystore, responde **Yes**: EAS lo genera y lo guarda.
   - El build se hace en los servidores de Expo y en el plan gratis puede tardar desde unos minutos hasta horas.
3. Al terminar te da un enlace y un QR. Cualquiera con Android lo abre, descarga el `.apk` y lo instala. Tendrá que permitir "instalar apps de origen desconocido".
4. El APK usa el canal `preview`, así que cada `eas update` posterior le llega también al reabrir la app. No hace falta recompilar salvo que cambien dependencias nativas.

> En iPhone no se puede instalar como app propia sin pagar la cuenta de Apple Developer (99 $/año). Por eso en iOS se usa Expo Go (paso 6).

---

## Cómo actualizar después

- **Backend:** cada merge o push a `main` hace que Render redespliegue solo.
- **App:** repite el comando del paso 6 (`eas update ...`). Los móviles cogen la versión nueva al cerrar y volver a abrir la app, a veces hace falta hacerlo dos veces.
- **Reiniciar los datos de la demo:** usa el botón de reinicio de la app, con `DEMO_RESET_KEY`. Si falla por falta de memoria en Render, repite el paso 2 desde el portátil.

## Checklist antes de la feria

- [ ] `https://TU-URL.onrender.com/` responde `Hello World!`
- [ ] cron-job.org muestra ejecuciones correctas cada 10 min
- [ ] La app abre en al menos un iPhone y un Android con el portátil apagado y con datos móviles
- [ ] Probados los flujos de la demo: familia, calendario, foro, crecimiento, panel de admin, exportar PDF y resumen con Gemini
- [ ] Probado el reinicio de la demo
- [ ] APK instalado en los Android del equipo
- [ ] Plan B: el backend local listo con `docker compose up -d` y `npm run start:dev`, por si algo falla

## Problemas frecuentes

| Síntoma | Causa y solución |
|---|---|
| La app no carga datos o tarda ~50 s la primera vez | Render estaba dormido. Revisa el cron del paso 4 |
| Expo Go dice que la actualización no es compatible | Revisa que `runtimeVersion` en `app.json` sea `{ "policy": "sdkVersion" }`, sube el cambio y repite el paso 6 |
| Expo Go no abre el QR en iPhone | Inicia sesión en Expo Go con una cuenta miembro de `pinMaternidad` |
| La app llama a `192.168.x.x` en lugar de Render | Falta la variable `EXPO_PUBLIC_API_URL` en el entorno `preview` de EAS, o el update se publicó sin `--environment preview` |
| Render falla al desplegar con un error de Prisma | Revisa que `DATABASE_URL` sea la cadena **sin pooling** y que acabe en `?sslmode=require` |
| Cambia la URL de Render | Actualiza `EXPO_PUBLIC_API_URL` en expo.dev, repite el paso 6 y cambia la URL en cron-job.org |

## Límites de los planes gratuitos

- **Render Free:** 512 MB de RAM y 750 h/mes. Se duerme sin tráfico (de ahí el cron).
- **Neon Free:** 0,5 GB de almacenamiento. La base de datos se suspende sola y tarda menos de un segundo en despertar.
- **EAS Free:** número limitado de builds al mes, con cola, y actualizaciones para hasta 1.000 usuarios al mes.
- **Sin autenticación:** cualquiera con la URL del backend puede llamar a la API. Vale para una demo con datos ficticios, pero no para usuarios reales.

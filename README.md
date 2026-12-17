# Gestor de Tareas (Firebase + GitHub Pages)

Aplicación web multiusuario para gestionar, delegar y hacer seguimiento de tareas con React, Tailwind CSS y Firebase (Auth + Cloud Firestore).

## Características

- **Autenticación Email / Contraseña** con Firebase Auth.
- **Visibilidad multiusuario por permisos**:
  - Cada usuario ve las tareas que ha creado o que le han sido delegadas (por correo electrónico).
  - Los usuarios con rol **Admin** pueden ver, editar y eliminar todas las tareas y gestionar roles de otros usuarios.
- **Campos completos de tarea**:
  - Título y descripción detallada
  - Quién lo pidió y fecha de petición (por defecto, la fecha de creación)
  - Delegación múltiple (varias personas seleccionando del equipo o añadiendo su email)
  - Estado (`Pendiente`, `Pendiente información`, `Consultado`, `Respondido/Resuelto`)
  - Fecha objetivo y marcador de **Urgente**
  - Fecha de resolución y descripción de la resolución
- **Despliegue automático en GitHub Pages** mediante GitHub Actions.

---

## 1. Configurar Firebase

1. Ve a [Firebase Console](https://console.firebase.google.com/) y crea un nuevo proyecto.
2. En **Compilación > Authentication > Sign-in method**, activa el proveedor **Correo electrónico/contraseña**.
3. En **Compilación > Firestore Database**, crea la base de datos en modo producción.
4. En la pestaña **Reglas** de Firestore, pega el contenido del archivo `firestore.rules` de este proyecto y pulsa **Publicar**.
5. En **Configuración del proyecto > Tus apps**, registra una app **Web** (`</>`) y copia los valores de `firebaseConfig`.

### Crear el primer administrador

Por seguridad, todas las cuentas nuevas se crean con `role: "user"`. Para convertir tu usuario en administrador:
1. Regístrate en la aplicación con tu email.
2. En Firebase Console, abre **Firestore Database > Datos > colección `users` > tu documento**.
3. Cambia el campo `role` de `"user"` a `"admin"`.

---

## 2. Desarrollo local

1. Copia `.env.example` a `.env` y rellena tus claves de Firebase:
   ```bash
   cp .env.example .env
   ```
2. Instala las dependencias e inicia el servidor de desarrollo:
   ```bash
   npm install
   npm run dev
   ```

---

## 3. Subir a GitHub y activar GitHub Pages

1. Inicializa un repositorio Git dentro de la carpeta `gestor-tareas` y súbelo a tu repositorio en GitHub (en la rama `main`).
2. En tu repositorio de GitHub, ve a **Settings > Secrets and variables > Actions > New repository secret** y añade estos 6 secretos con los valores de tu `firebaseConfig`:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
3. Ve a **Settings > Pages** y en **Build and deployment > Source** selecciona **GitHub Actions**.
4. Cada `push` a `main` compilará y publicará la web automáticamente en `https://<tu-usuario>.github.io/<tu-repositorio>/`.
5. **Importante en Firebase**: En Firebase Console > Authentication > Settings > Authorized domains, añade `<tu-usuario>.github.io` si no estuviera incluido.

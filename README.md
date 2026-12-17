# Big Bank — App bancaria (demo)

Aplicación web de banca de demostración construida con **Vite** y **Tailwind CSS v4**, que consume una API simulada con **json-server**. Permite iniciar sesión, registrarse, consultar cuentas y movimientos, abrir y administrar cuentas, actualizar el perfil y realizar operaciones bancarias básicas.

| Dato | Detalle |
| --- | --- |
| **Proyecto** | **Big Bank** (marca visible en la interfaz: **BigBank**) |
| **Banco elegido (referente de identidad visual)** | **Pi-bank** |
| **Integrantes** | Alejandro Cardona Areiza, Andrés Felipe Gómez Jiménez, Juan Esteban Palacios Cano y Andrés Felipe Jaramillo Gónzales |
| **Tablero Jira** | [Big Bank — Proyecto PI en Jira](https://meta-ai.atlassian.net/jira/software/projects/PI/summary?atlOrigin=eyJpIjoiMzJlYmY1ZWM1MDRkNGI0MGIyZmRmOWJhMjAwNTg5MWQiLCJwIjoiaiJ9) |
| **Estado** | Integración final estable de `develop` hacia `main`: autenticación, sesión protegida, dashboard, cuentas, operaciones, historial, perfil y documentación de entrega. |

## Stack

| Herramienta | Uso |
| --- | --- |
| [Vite](https://vite.dev/) | Servidor de desarrollo y build |
| [Tailwind CSS v4](https://tailwindcss.com/) | Estilos y sistema de diseño |
| [json-server](https://github.com/typicode/json-server) | API REST simulada a partir de `db/db.json` |
| [SweetAlert2](https://sweetalert2.github.io/) | Alertas, confirmaciones y mensajes de resultado |
| [Animate.css](https://animate.style/) | Animaciones de interfaz |

## Requisitos

- Node.js 22.12 o superior
- npm
- Navegador moderno con soporte para módulos ES

## Instalación y ejecución

El proyecto necesita dos procesos, cada uno en su propia terminal: la API simulada con JSON Server y el frontend con Vite.

### 1. Instalar dependencias

```bash
git clone https://github.com/meta-aii/banco-app-meta.git
cd banco-app-meta
git switch main
npm install
```

`npm install` instala también **json-server**, incluido en las dependencias de desarrollo del proyecto.

### 2. Iniciar JSON Server

```bash
npm run api
```

El script ejecuta `json-server db/db.json --port 3000`. La API queda disponible en el puerto `3000` y toma sus datos semilla de `db/db.json`.

Si se prefiere ejecutar directamente la herramienta:

```bash
npx json-server db/db.json --port 3000
```

### 3. Iniciar el frontend

En otra terminal:

```bash
npm run dev
```

Vite mostrará en consola la URL local (por defecto `http://localhost:5173`). La pantalla inicial es el login; ingresa con tu documento y contraseña.

### Scripts disponibles

| Comando | Acción |
| --- | --- |
| `npm run dev` | Inicia el servidor de desarrollo de Vite |
| `npm run build` | Genera el build de producción en `dist/` |
| `npm run preview` | Sirve localmente el build de producción |
| `npm run api` | Levanta JSON Server en el puerto `3000` usando `db/db.json` |

## Funcionalidades implementadas

### Autenticación y registro

- Inicio de sesión con **documento** y **contraseña**.
- Contraseñas protegidas con **PasswordLib**, un algoritmo propio de cuatro bloques que mezcla cada carácter con primos, un módulo de 32 bits y una ronda final de mezcla, implementado desde cero en `src/js/lib/password-hash.js` sin librerías criptográficas externas.
- Los usuarios creados antes del hash se migran automáticamente al iniciar sesión.
- Registro de nuevos usuarios con validación de:
  - Campos obligatorios y formato de correo.
  - Fecha de nacimiento existente, no futura y mayoría de edad (18 años cumplidos).
  - Un menor que cumple 18 años al día siguiente sigue siendo rechazado.
  - Unicidad de correo electrónico y documento.
- Creación de usuarios con rol `client` en `db/db.json`.
- Mensajes de éxito y error con SweetAlert2.

### Sesión y navegación

- Sesión almacenada en `sessionStorage` y validada en las vistas privadas con `requireAuth`.
- Redirección al login cuando no hay sesión activa.
- Menú de sesión en el avatar con cierre de sesión y confirmación.
- Navegación compartida:
  - Barra inferior en móvil.
  - Menú lateral en escritorio.
  - Secciones: **Inicio**, **Cuentas**, **Transacciones** y **Perfil**.

### Dashboard (Inicio)

- Saludo dinámico según la hora del día, nombre e iniciales del usuario.
- Saldo total consolidado y resumen de cuentas.
- Tarjetas de cuentas con estado y saldo; se pueden desplegar al tocar el grupo de tarjetas.
- Accesos rápidos integrados a la tarjeta de saldo: **Transferir**, **Depositar**, **Retirar** e **Historial**.
- Listado de los últimos 5 movimientos del usuario.
- Estados de carga, vacío y error para la información de cuentas y actividad.

### Gestión de cuentas

- Listado de cuentas del usuario con tipo (ahorros/corriente), número enmascarado, saldo y estado.
- Detalle individual de la cuenta seleccionada con su información y movimientos.
- Bloqueo y desbloqueo de cuentas con confirmación previa y actualización inmediata.
- Apertura de cuentas nuevas de ahorros o corriente, con generación de número de cuenta único y saldo inicial en `$0`.
- Eliminación de cuentas con confirmación irreversible; también elimina los movimientos asociados a esa cuenta.
- Contador de cuentas y estados vacíos cuando no hay cuentas registradas.

### Operaciones

- Pantalla de operaciones accesible desde los accesos rápidos:
  - Depósito en cuentas propias.
  - Retiro de cuentas propias.
  - Transferencia a cuentas BigBank mediante número de cuenta.
  - Transferencia entre cuentas propias del mismo usuario.
- Validaciones de monto, saldo disponible, cuenta destino existente y cuentas diferentes.
- Los montos se manejan como enteros positivos en COP; los decimales, cero y valores negativos se rechazan con `MONTO_INVALIDO`.
- Se permite retirar o transferir exactamente el saldo disponible, dejando la cuenta en `$0`.
- Validación de cuentas bloqueadas mediante `accountStatus.js`; una cuenta bloqueada no puede operar como origen ni como destino.
- Manejo de usuarios sin cuentas con mensajes controlados y estados vacíos.
- Confirmación previa con SweetAlert2 antes de ejecutar la operación.
- Actualización de saldos y registro de movimientos (`deposit`, `withdrawal`, `transfer_in`, `transfer_out`).
- Comprobante de operación y redirección al dashboard después de una operación exitosa.
- Manejo de fallos multi-petición mediante compensación y reversión de cambios (ver [Manejo de errores en transferencias](#manejo-de-errores-en-transferencias-y-consistencia-con-json-server)).

### Historial de movimientos

- Resumen de ingresos y egresos totales.
- Filtro de movimientos por todas las cuentas o por una cuenta específica.
- Agrupación de movimientos por mes.
- Filas de movimiento con descripción, cuenta asociada, fecha y monto.
- Modal de detalle de movimiento con animación de entrada.
- Estados de carga, vacío y error.

### Perfil

- Vista de perfil con navegación y sesión activa.
- Muestra nombre, documento, fecha de nacimiento, correo y teléfono del usuario autenticado.
- El documento es de solo lectura y no se puede editar.
- Permite actualizar correo y teléfono, valida que el correo no pertenezca a otro usuario, persiste los cambios con `PATCH` y actualiza la sesión local.
- Permite cambiar la contraseña de acceso validando la contraseña actual, confirmando la nueva y guardándola con hash mediante `PATCH`.

## Estructura del proyecto

```text
app-banco-meta/
├── .env.example                       # Ejemplo de variables de entorno para Vite
├── .github/
│   └── pull_request_template.md       # Plantilla de Pull Request
├── db/
│   └── db.json                        # Datos semilla (users, accounts, transactions)
├── docs/
│   └── capturas/                      # Capturas de la aplicación y evidencias de Jira
├── src/
│   ├── assets/
│   │   ├── favicon.png
│   │   └── fonts/                     # Fuentes Gilroy (Light y ExtraBold)
│   ├── css/
│   │   └── styles.css                 # Tailwind, fuentes, variables de marca y estilos
│   ├── js/
│   │   ├── accountStatus.js           # Reglas de cuentas bloqueadas y transferencias
│   │   ├── api.js                     # Cliente de la API (usuarios, cuentas, movimientos)
│   │   ├── config.js                  # URL base única de la API
│   │   ├── cuentas.js                 # Listado, detalle, apertura, bloqueo y eliminación de cuentas
│   │   ├── layout.js                  # Shell privado: sesión, navegación y menú de usuario
│   │   ├── operaciones.js             # Formulario y flujo de depósitos, retiros y transferencias
│   │   ├── perfil.js                  # Datos personales y cambio de contraseña
│   │   ├── session.js                 # Guard, almacenamiento y cierre de sesión
│   │   ├── transacciones.js           # Historial, resumen y filtros de movimientos
│   │   ├── auth/
│   │   │   ├── login.js               # Inicio de sesión y migración de contraseñas
│   │   │   └── register.js            # Registro de usuarios con validación de edad y hash
│   │   ├── components/
│   │   │   ├── bottom-nav.js          # Navegación inferior/lateral compartida
│   │   │   ├── transaction-modal.js   # Modal de detalle y comprobante de movimiento
│   │   │   └── transaction-row.js     # Componente reutilizable de movimiento
│   │   ├── dashboard/
│   │   │   ├── dashboard.js           # Carga general del dashboard
│   │   │   ├── dashboardAccounts.js   # Tarjetas de cuentas y saldo consolidado
│   │   │   └── dashboardActivity.js   # Últimos movimientos del usuario
│   │   ├── lib/
│   │   │   ├── age.js                 # Cálculo de mayoría de edad y fechas seguras
│   │   │   └── password-hash.js       # Algoritmo propio PasswordLib
│   │   └── operaciones/
│   │       ├── comprobante.js         # Comprobante visual de operaciones
│   │       ├── confirmacion.js        # SweetAlert2, formato de montos y errores
│   │       ├── core.js                # Referencias, errores de red y validación de montos
│   │       ├── deposito-retiro.js     # Lógica de depósito y retiro
│   │       ├── transferencia-propias.js # Transferencia entre cuentas propias
│   │       └── transferencia-terceros.js # Transferencia a terceros
│   └── pages/
│       ├── cuentas.html               # Mis cuentas
│       ├── dashboard.html             # Inicio
│       ├── operaciones.html           # Depósito, retiro y transferencia
│       ├── perfil.html                # Perfil e información personal del usuario
│       ├── register.html              # Registro de usuario
│       └── transacciones.html         # Historial de movimientos
├── .gitignore                         # Archivos que no se suben al repositorio
├── index.html                         # Login / punto de entrada
├── package.json                       # Dependencias y scripts
├── package-lock.json                  # Versiones exactas de las dependencias
├── README.md                          # Documentación del proyecto
├── render.yaml                        # Configuración del backend en Render
├── tailwind.config.js                 # Tema: fuentes y colores de marca
├── vercel.json                        # Configuración del frontend en Vercel
└── vite.config.js                     # Plugin de Tailwind y build multipágina
```

## Pantallas y rutas

| Pantalla | Ruta | Descripción |
| --- | --- | --- |
| Login | `/index.html` | Inicio de sesión con documento y contraseña |
| Registro | `/src/pages/register.html` | Creación de cuenta de usuario |
| Dashboard | `/src/pages/dashboard.html` | Resumen de saldo, cuentas, movimientos y accesos rápidos |
| Mis cuentas | `/src/pages/cuentas.html` | Gestión de cuentas y detalle de movimientos |
| Operaciones | `/src/pages/operaciones.html?tipo=transferencia` | Transferencia a terceros o entre cuentas propias |
| Operaciones | `/src/pages/operaciones.html?tipo=deposito` | Depósito en cuenta propia |
| Operaciones | `/src/pages/operaciones.html?tipo=retiro` | Retiro de cuenta propia |
| Historial | `/src/pages/transacciones.html` | Movimientos, totales y filtros por cuenta |
| Perfil | `/src/pages/perfil.html` | Información personal, contacto y cambio de contraseña |

## Cambiar de backend

La URL base del backend está definida una sola vez en `src/js/config.js`:

- En desarrollo se usa `DEFAULT_API_URL` (línea 2), que apunta a `http://localhost:3000`.
- En producción se toma la variable de entorno `VITE_API_URL`; si no está definida, se usa `DEFAULT_API_URL`.
- Para conectar otro backend, modifica esa línea o define `VITE_API_URL` en Vercel (sin barra final).

Todas las pantallas consumen las peticiones a través de `src/js/api.js`.

## Despliegue en Render y Vercel

El proyecto se despliega como dos servicios independientes desde el mismo repositorio:

| Servicio | Plataforma | Configuración |
| --- | --- | --- |
| Backend JSON Server | Render | `render.yaml` |
| Frontend Vite | Vercel | `vercel.json` |

### 1. Backend en Render (JSON Server)

1. Sube los cambios a GitHub.
2. En Render selecciona **New → Blueprint** y conecta el repositorio. Render detecta `render.yaml` y crea el Web Service `bigbank-json-server`.
3. El blueprint configura:
   - Runtime: Node `22.12.0`.
   - Build Command: `npm install --include=dev`.
   - Start Command: `npx json-server db/db.json --host 0.0.0.0 --port $PORT`.
   - Health Check Path: `/users`.
4. Cuando termine el despliegue, copia la URL pública del servicio (por ejemplo `https://bigbank-json-server.onrender.com`) y compruébala abriendo `/users` en el navegador.

Si prefieres crear el servicio manualmente con **New → Web Service**, usa los mismos comandos de build y start.

> **Nota:** en el plan gratuito de Render el servicio puede dormir por inactividad y su sistema de archivos es efímero. Los cambios que la aplicación haga en `db/db.json` se pierden al reiniciar o redesplegar; para una demo académica es suficiente, pero para persistencia real se necesita un disco persistente de Render o una base de datos externa.

### 2. Frontend en Vercel (Vite)

1. En Vercel selecciona **Add New → Project** e importa el repositorio.
2. Vercel detecta `vercel.json` y usa:
   - Framework: Vite.
   - Install Command: `npm install`.
   - Build Command: `npm run build`.
   - Output Directory: `dist`.
3. En **Settings → Environment Variables**, agrega para Production:
   - `VITE_API_URL` = URL pública del backend en Render, sin barra final.
4. Haz clic en **Deploy**.

`vite.config.js` incluye las 7 páginas HTML como entradas del build, por lo que se generan `dist/index.html` y `dist/src/pages/*.html` para que la navegación directa a `/src/pages/dashboard.html`, `/src/pages/cuentas.html`, etc. funcione en Vercel.

Si cambias la URL de Render, actualiza `VITE_API_URL` en Vercel y vuelve a desplegar el frontend, ya que las variables de Vite se incrustan durante el build. Para pruebas locales contra un backend desplegado puedes copiar `.env.example` a `.env.local` y completar `VITE_API_URL`.

## Endpoints disponibles

json-server expone automáticamente los recursos de `db/db.json`:

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/users` | Lista de usuarios |
| `GET` | `/users?email:contains=...` | Busca usuario por correo |
| `GET` | `/users?document:contains=...` | Busca usuario por documento |
| `POST` | `/users` | Crea un usuario |
| `PATCH` | `/users/:id` | Actualiza un usuario |
| `GET` | `/accounts` | Lista de cuentas |
| `GET` | `/accounts?userId=...` | Cuentas de un usuario |
| `GET` | `/accounts?number=...` | Busca cuenta por número |
| `POST` | `/accounts` | Crea una cuenta |
| `PATCH` | `/accounts/:id` | Actualiza una cuenta |
| `DELETE` | `/accounts/:id` | Elimina una cuenta |
| `GET` | `/transactions` | Lista de movimientos |
| `GET` | `/transactions?accountId=...` | Movimientos de una cuenta |
| `POST` | `/transactions` | Registra un movimiento |
| `DELETE` | `/transactions/:id` | Elimina un movimiento |

El cliente implementa estos accesos en `src/js/api.js`. La función `deleteAccount` elimina primero los movimientos asociados a la cuenta y después la cuenta.

## Modelo de datos

La base simulada `db/db.json` contiene tres colecciones: `users`, `accounts` y `transactions`.

### `users`

| Campo | Tipo | Descripción |
| --- | --- | --- |
| `id` | número | Identificador único del usuario |
| `name` | texto | Nombre completo |
| `document` | texto | Número de documento; se usa para iniciar sesión y es único |
| `birthDate` | fecha ISO (`YYYY-MM-DD`) | Fecha de nacimiento; se valida la mayoría de edad |
| `email` | texto | Correo electrónico único |
| `phone` | texto | Número de teléfono celular |
| `passwordHash` | texto | Hash de 32 caracteres hexadecimales generado por PasswordLib |
| `password` | texto / `null` | Campo heredado de usuarios semilla; se migra a `passwordHash` y se deja en `null` tras el primer inicio de sesión |
| `role` | texto | Rol del usuario; los clientes usan `client` |
| `createdAt` | fecha ISO | Fecha de creación de la cuenta |

### `accounts`

| Campo | Tipo | Descripción |
| --- | --- | --- |
| `id` | número | Identificador único de la cuenta |
| `userId` | número | Referencia a `users.id` |
| `number` | texto | Número de cuenta único de 10 dígitos |
| `type` | texto | `savings` (ahorros) o `current` (corriente) |
| `balance` | entero | Saldo disponible en COP; todos los montos son enteros |
| `status` | texto | `active` o `blocked` |
| `createdAt` | fecha ISO | Fecha de apertura |

### `transactions`

| Campo | Tipo | Descripción |
| --- | --- | --- |
| `id` | número | Identificador único del movimiento |
| `accountId` | número | Referencia a `accounts.id` de la cuenta afectada |
| `type` | texto | `deposit`, `withdrawal`, `transfer_in` o `transfer_out` |
| `amount` | entero | Monto del movimiento en COP |
| `description` | texto | Descripción legible del movimiento |
| `targetAccount` | texto / `null` | Número de cuenta destino en transferencias |
| `balanceAfter` | entero | Saldo de la cuenta después del movimiento |
| `date` | fecha ISO | Fecha y hora del movimiento |

**Relaciones:** un usuario puede tener muchas cuentas (`users 1:N accounts`); una cuenta puede tener muchos movimientos (`accounts 1:N transactions`). Al eliminar una cuenta se eliminan primero sus movimientos.

> Los datos son de demostración. Las contraseñas nuevas se almacenan con el hash propio PasswordLib (32 caracteres hexadecimales); los usuarios semilla con contraseña heredada se migran al iniciar sesión. El algoritmo es didáctico y no está auditado para producción, así que este proyecto no debe usarse con información real.

## Usuarios de prueba

El inicio de sesión se realiza con **documento** y contraseña. Todos los usuarios semilla usan la contraseña `Demo1234*`:

| Nombre | Documento | Correo | Fecha de nacimiento | Caso de prueba |
| --- | --- | --- | --- | --- |
| Laura Gómez | `1000000001` | `laura@correo.com` | `1998-05-14` | Usuaria con dos cuentas activas (ahorros y corriente) y movimientos de ejemplo |
| Carlos Ramírez | `1000000002` | `carlos@correo.com` | `1990-11-02` | Usuario con varias cuentas activas, incluidas cuentas en `$0` |
| Andrés Gómez | `1000000003` | `andres@correo.com` | `1988-03-21` | Usuario con una cuenta en estado **bloqueada** para probar validaciones de operaciones |
| Ana Torres | `1000000004` | `ana@correo.com` | `2012-06-20` | **Menor de edad** (14 años al cierre de esta documentación) y sin cuentas; sirve para probar la validación de mayoría de edad y el caso de usuario sin cuentas |

> El registro de nuevos usuarios rechaza fechas futuras, fechas inválidas y a cualquier persona menor de 18 años, incluso si cumple años al día siguiente.

## Manejo de errores en transferencias y consistencia con JSON Server

**Limitación:** JSON Server no maneja transacciones atómicas. Una transferencia requiere varias peticiones independientes: `PATCH` para descontar el saldo de la cuenta origen, `PATCH` para acreditar la cuenta destino y `POST` para registrar los movimientos (`transfer_out` y `transfer_in`). Si una petición falla a mitad del proceso, las anteriores ya quedaron guardadas en `db.json`.

**Solución implementada:** las operaciones se ejecutan de forma secuencial y registran el estado de cada paso (`sourceUpdated`/`originUpdated`, `destinationUpdated` y los movimientos creados). Si cualquier petición falla, el cliente ejecuta una **compensación (rollback)** antes de responder:

1. Elimina con `DELETE` los movimientos que alcanzaron a crearse.
2. Restaura con `PATCH` los saldos originales de las cuentas modificadas.
3. Devuelve el código `ERROR_MULTI_PETICION` indicando si la reversión fue completada.
4. La interfaz muestra una alerta SweetAlert2: si la reversión fue exitosa informa que los cambios fueron restaurados; si la compensación también falla informa que se contacte a soporte.

El mismo criterio se aplica a depósitos y retiros: si el `POST` del movimiento falla después de actualizar el saldo, se restaura el saldo original mediante `PATCH`.

**Alcance:** esta compensación no equivale a una transacción ACID real. Si se corta la conexión durante la propia compensación, `db.json` podría quedar inconsistente; por eso los mensajes diferencian el rollback exitoso del fallido. En un backend real conviene reemplazar estas peticiones por un único endpoint transaccional en el servidor.

## Guía de marca

### Identidad

**Big Bank** es una propuesta de banca digital académica. Su identidad comunica confianza, cercanía y claridad mediante un contraste entre azul marino y amarillo, formas redondeadas y una tipografía geométrica de alto peso. Para la identidad visual, la tipografía y la paleta de colores se tomó como referencia a **Pi-bank**, el banco elegido para el ejercicio de diseño; el nombre del proyecto y de la aplicación se mantiene como **Big Bank**.

- **Nombre del proyecto:** Big Bank.
- **Marca visible en la interfaz:** BigBank.
- **Banco elegido como referente visual:** Pi-bank (paleta azul marino/amarillo, tipografía Gilroy y estilo de componentes).
- **Logotipo:** palabra `Big` en azul marino y bloque `Bank` en azul marino con texto amarillo sobre superficies claras; en las tarjetas de producto se invierte el acento según el fondo.
- **Tono de comunicación:** cercano, claro y formal. Los mensajes explican qué ocurrió y qué puede hacer el usuario a continuación.

### Paleta de color

Los colores se definen como variables CSS en `src/css/styles.css` y se exponen en Tailwind como `brand.*` desde `tailwind.config.js`.

| Token | Valor | Uso principal |
| --- | --- | --- |
| `--brand-yellow` | `#FFDC00` | Acento principal, iconos activos, tarjetas y llamados a la acción |
| `--brand-yellow-hover` | `#E6C600` | Estado hover del botón principal |
| `--brand-yellow-soft` | `#FFFBEB` | Fondos suaves de selección y estados activos |
| `--brand-navy` | `#032A55` | Texto principal, marca, botones y tarjetas oscuras |
| `--brand-navy-hover` | `#021E3A` | Estado hover de botones azul marino |
| `--brand-white` | `#FFFFFF` | Superficies y tarjetas |
| `--brand-surface` | `#F4F7FA` | Fondo general de la aplicación |
| `--brand-border` | `#DCE4EE` | Bordes y divisores |
| `--brand-text-main` | `#032A55` | Texto principal |
| `--brand-text-muted` | `#52677D` | Texto secundario y ayudas |
| `--brand-income` | `#059669` | Ingresos y resultados positivos |
| `--brand-expense` | `#DC2626` | Egresos, errores y acciones destructivas |
| `--brand-warning` | `#D97706` | Advertencias y estados intermedios |

### Tipografía

- **Familia:** Gilroy, cargada con `@font-face` desde `src/assets/fonts/`.
- **Pesos disponibles:** Light (`300`) para texto de apoyo y ExtraBold (`800`) para títulos, marcas y cifras destacadas.
- **Respaldo:** `system-ui`, `Segoe UI`, `Roboto`, `Helvetica Neue`, `Arial` y `sans-serif`.
- **Configuración Tailwind:** `font-gilroy` en `tailwind.config.js`.

### Componentes y movimiento

- Tarjetas de cuenta con degradados azul marino/amarillo, número enmascarado con opción de mostrar y monograma BB de fondo.
- Botones tipo píldora, bordes redondeados y estados de foco visibles en amarillo.
- Navegación inferior en móvil y menú lateral en escritorio a partir del breakpoint `lg`.
- Alertas y confirmaciones con SweetAlert2; colores de confirmación alineados con la marca.
- Animaciones con **Animate.css** en tres interacciones distintas:
  1. Entrada de la barra de navegación (`animate__fadeInUp`).
  2. Apertura del menú de sesión (`animate__fadeInDown`).
  3. Apertura del modal de movimientos: fondo con `animate__fadeIn` y panel con `animate__zoomIn`.

### Accesibilidad y uso

- Los textos principales y secundarios mantienen contraste sobre fondos claros y oscuros.
- Se usan etiquetas semánticas, `aria-label`, `aria-current`, textos alternativos y estados de foco visibles.
- El diseño es responsive y prioriza móvil; las pantallas se adaptan a escritorio con el menú lateral.
- Para cambios de estilos se deben reutilizar las variables CSS y las clases `brand.*`; no se recomienda introducir colores hexadecimales sueltos en los componentes.

## Capturas

Las capturas de la aplicación se almacenan en `docs/capturas/` y fueron tomadas de la versión final con la identidad BigBank.

### Login

<img src="docs/capturas/login.png" alt="Pantalla de inicio de sesión de BigBank" width="760">

### Registro

<img src="docs/capturas/registro.png" alt="Pantalla de registro de BigBank" width="760">

### Dashboard

<img src="docs/capturas/dashboard.png" alt="Dashboard de BigBank con saldo consolidado, cuentas y movimientos recientes" width="900">

### Mis cuentas

<img src="docs/capturas/cuentas.png" alt="Pantalla de cuentas de BigBank con detalle y movimientos" width="900">

### Operaciones — transferencia

<img src="docs/capturas/transferencia.png" alt="Formulario de transferencia de BigBank" width="900">

### Historial de movimientos

<img src="docs/capturas/transacciones.png" alt="Historial de movimientos de BigBank" width="900">

### Perfil

<img src="docs/capturas/perfil.png" alt="Pantalla de perfil de BigBank con datos personales y cambio de contraseña" width="760">

## Jira y cierres de sprint

El proyecto se gestiona con Scrum en Jira. El siguiente enlace corresponde al tablero del proyecto y está compartido con acceso para el docente:

**[Abrir tablero de BigBank en Jira](https://meta-ai.atlassian.net/jira/software/projects/PI/summary?atlOrigin=eyJpIjoiMzJlYmY1ZWM1MDRkNGI0MGIyZmRmOWJhMjAwNTg5MWQiLCJwIjoiaiJ9)**

### Cierre Sprint 1

<img src="docs/capturas/jira-sprint-1.png" alt="Captura del tablero de Jira con el cierre del Sprint 1: todas las tareas en Listo" width="920">

### Cierre Sprint 2

<img src="docs/capturas/jira-sprint-2.png" alt="Captura del tablero de Jira con el cierre del Sprint 2: todas las tareas en Listo" width="920">

## Equipo y responsabilidades

| Integrante | Responsabilidad |
| --- | --- |
| Alejandro Cardona Areiza | PI-20 — Transferencia a terceros |
| Andrés Felipe Gómez Jiménez | Líder, integración final y PI-21 — Confirmación previa, manejo de errores multi-petición y comprobante |
| Juan Esteban Palacios Cano | PI-18 — Depósito y retiro en cuentas propias |
| Andrés Felipe Jaramillo Gónzales | PI-19 — Transferencia entre cuentas propias |

## Flujo de trabajo

El equipo trabaja con **Scrum** y gestiona las tareas en **Jira**.

### Ramas

| Rama | Uso | Sale de | Se une a |
| --- | --- | --- | --- |
| `main` | Versión estable | — | — |
| `develop` | Integración del sprint | `main` | `main` |
| `feature/PI-#-descripcion` | Historia o tarea | `develop` | `develop` |
| `bugfix/PI-#-descripcion` | Error encontrado durante el sprint | `develop` | `develop` |
| `hotfix/PI-#-descripcion` | Error urgente en la versión estable | `main` | `main` y `develop` |

### Cómo trabajar una tarea

```bash
git switch develop
git pull
git switch -c feature/PI-18-descripcion

# después de programar
git add .
git commit -m "PI-18 feat: descripción corta"
git push -u origin feature/PI-18-descripcion
```

Luego se abre un Pull Request hacia `develop`, que necesita al menos una aprobación antes de unirse. Para la integración final, el líder integra `develop` hacia `main`.

### Commits

Formato: `PI-# tipo: descripción corta`

| Tipo | Cuándo usarlo |
| --- | --- |
| `feat` | Funcionalidad nueva |
| `fix` | Corrección de un error |
| `docs` | Cambios en la documentación |
| `style` | Formato del código, sin cambiar la lógica |
| `refactor` | Reorganización del código, sin cambiar el comportamiento |
| `chore` | Configuración y mantenimiento |

### Estados en Jira

| Estado | Cuándo |
| --- | --- |
| Por hacer | La tarea está en el sprint, sin empezar |
| En curso | Se creó la rama |
| En revisión | Se abrió el Pull Request |
| Listo | El Pull Request se unió |

# Inventory Manager

Sistema web full-stack para la gestión y el control de inventario, desarrollado con React, Node.js, Express y PostgreSQL.

Inventory Manager permite administrar productos, controlar existencias, registrar movimientos de inventario y consultar reportes desde una interfaz web moderna. Está concebido como una solución genérica y configurable, que puede adaptarse a las necesidades operativas de distintos tipos de negocios.

## Capturas de pantalla

### Inicio de sesión
![Inicio de sesión](docs/screenshots/login.png)

### Dashboard
![Dashboard](docs/screenshots/dashboard.png)

### Gestión de productos
![Productos](docs/screenshots/products.png)

### Movimientos de inventario
![Movimientos](docs/screenshots/movements.png)

### Reportes
![Reportes](docs/screenshots/reports.png)

## Características principales

- **Dashboard:** visualización de indicadores generales del inventario.
- **Gestión de productos:** creación, consulta, actualización y eliminación de productos.
- **Control de existencias:** seguimiento de cantidades disponibles y alertas de stock bajo.
- **Movimientos de inventario:** registro de entradas y salidas de productos.
- **Categorías y proveedores:** administración de catálogos.
- **Reportes:** consulta del inventario actual, productos con stock bajo, entradas y salidas.
- **Autenticación:** inicio de sesión mediante credenciales y autenticación con JWT.
- **Control de acceso por roles:** permisos diferenciados para administradores y usuarios.
- **Seguridad:** validación de datos, protección de rutas y bloqueo temporal de IP ante múltiples intentos fallidos de inicio de sesión.
- **Interfaz adaptable:** diseño pensado para facilitar las tareas de administración y consulta del inventario.

## Tecnologías utilizadas

### Frontend
- React
- Vite
- JavaScript
- CSS

### Backend
- Node.js
- Express
- JavaScript
- JSON Web Tokens (JWT)
- bcrypt
- express-validator

### Base de datos
- PostgreSQL

### Herramientas de desarrollo
- Git y GitHub
- Postman
- pgAdmin
- Visual Studio Code

## Estructura del proyecto

```text
inventory-manager/
│
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   ├── middlewares/
│   │   ├── routes/
│   │   └── ...
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── layouts/
│   │   ├── pages/
│   │   └── services/
│   └── package.json
│
├── docs/
│   └── screenshots/
│       ├── login.png
│       ├── dashboard.png
│       ├── products.png
│       ├── movements.png
│       └── reports.png
│
├── .gitignore
└── README.md
```

## Requisitos previos

Para instalar y ejecutar el proyecto localmente necesitas:

- Node.js
- npm
- PostgreSQL
- Git

## Instalación y ejecución

### 1. Clonar el repositorio

```bash
git clone https://github.com/Sl0t1012/inventory-manager.git
cd inventory-manager
```

### 2. Configurar el backend

Desde la carpeta raíz del proyecto:

```bash
cd backend
npm install
```

Crear el archivo `.env` a partir del archivo de ejemplo.

En Windows PowerShell, desde la carpeta raíz:

```powershell
Copy-Item .\backend\.env.example .\backend\.env
```

Configurar las variables de entorno con los datos de tu instalación de PostgreSQL y una clave secreta propia para JWT.

Variables necesarias:

```env
DB_HOST=
DB_PORT=
DB_NAME=
DB_USER=
DB_PASSWORD=
JWT_SECRET=
PORT=3000
```

Asegúrate de contar con una base de datos PostgreSQL creada y con la estructura necesaria para la aplicación.

### 3. Iniciar el backend

Desde la carpeta `backend`:

```bash
npm run dev
```

El servidor estará disponible en:

```text
http://localhost:3000
```

### 4. Configurar e iniciar el frontend

Abre otra terminal y, desde la carpeta raíz del proyecto, ejecuta:

```bash
cd frontend
npm install
npm run dev
```

Vite iniciará la aplicación en la dirección local indicada en la terminal, normalmente:

```text
http://localhost:5173
```

### 5. Compilar el frontend

Desde la carpeta `frontend`:

```bash
npm run build
```

## Seguridad

El proyecto incorpora diferentes mecanismos de seguridad:

- Contraseñas protegidas mediante hash con bcrypt.
- Autenticación basada en JWT.
- Protección de rutas según roles de usuario.
- Validación de datos recibidos por la API.
- Restricciones para operaciones administrativas.
- Bloqueo temporal de IP después de múltiples intentos fallidos de inicio de sesión.
- Protección de operaciones sensibles, como la eliminación de registros.

**Importante:** no publiques archivos `.env`, contraseñas, tokens ni credenciales reales en el repositorio.

## Estado del proyecto

Inventory Manager cuenta con una versión funcional de frontend y backend, integrada con PostgreSQL.

El proyecto se desarrolla como una solución genérica y configurable, con potencial de adaptación a distintos tipos de negocios y sus respectivos procesos de inventario.

## Autor

**Gonzalo Vergara**

Desarrollador Full Stack Junior

GitHub: [Sl0t1012](https://github.com/Sl0t1012)

Repositorio: [Inventory Manager](https://github.com/Sl0t1012/inventory-manager)

# Inventory Manager

Sistema web full-stack para la gestión y el control de inventario, desarrollado con React, Node.js, Express y PostgreSQL.

Inventory Manager permite administrar productos, controlar existencias, registrar movimientos de inventario y consultar reportes desde una interfaz web. El proyecto está diseñado como una solución genérica que puede servir como base para adaptarse a las necesidades de distintos tipos de negocios.

## Características principales

- **Dashboard:** visualización de indicadores generales del inventario.
- **Gestión de productos:** creación, consulta, actualización y eliminación de productos.
- **Control de existencias:** seguimiento de cantidades disponibles y alertas de stock bajo.
- **Movimientos de inventario:** registro de entradas y salidas de productos.
- **Categorías y proveedores:** administración de catálogos.
- **Reportes:** consulta de inventario actual, productos con stock bajo, entradas y salidas.
- **Autenticación:** inicio de sesión mediante credenciales y autenticación con JWT.
- **Control de acceso por roles:** permisos diferenciados para administradores y usuarios.
- **Seguridad:** validación de datos, protección de rutas y bloqueo temporal de IP ante múltiples intentos fallidos de inicio de sesión.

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
- JWT
- bcrypt
- express-validator

### Base de datos
- PostgreSQL

### Herramientas
- Git y GitHub
- Postman
- pgAdmin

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
├── .gitignore
└── README.md
```

## Requisitos previos

Para ejecutar el proyecto localmente necesitas:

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

### 4. Configurar el frontend

Abre otra terminal y ejecuta:

```bash
cd frontend
npm install
npm run dev
```

Vite iniciará la aplicación en la dirección local que indique la terminal, normalmente:

```text
http://localhost:5173
```

### 5. Compilar el frontend

Desde la carpeta `frontend`:

```bash
npm run build
```

## Seguridad

El proyecto incorpora mecanismos de seguridad como:

- Contraseñas protegidas mediante hash con bcrypt.
- Autenticación basada en JWT.
- Protección de rutas según roles.
- Validación de datos recibidos por la API.
- Restricciones para operaciones administrativas.
- Bloqueo temporal de IP después de múltiples intentos fallidos de inicio de sesión.

**Importante:** no publiques archivos `.env`, contraseñas, tokens ni credenciales reales en el repositorio.

## Estado del proyecto

Inventory Manager cuenta con una versión funcional de frontend y backend, con integración a PostgreSQL y funcionalidades de gestión de inventario.

El proyecto se plantea como una base genérica y configurable, con potencial de adaptación a distintos tipos de negocios.

## Autor

**Gonzalo Vergara**

Desarrollador Full Stack Junior

GitHub: https://github.com/Sl0t1012

---

Proyecto desarrollado con fines de aprendizaje, portafolio y evolución hacia una solución de gestión de inventario adaptable a pequeños negocios.

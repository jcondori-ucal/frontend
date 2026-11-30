# Kodo Motors · Portal del Cliente (Frontend Web)

Portal web de cara al cliente final para la red de talleres autorizados **Kodo Motors** (Mazda Perú). Desarrollado con **Next.js 14 (App Router)**, **TypeScript** y **Tailwind CSS**.

---

## 🚀 Funcionalidades Principales

1. **Vitrina Kodo (Showroom Mazda 2026)**:
   - Visualizador 3D interactivo con pinturas Takuminuri (Soul Red Crystal, Machine Grey, Polymetal Grey, Jet Black, Snowflake White).
   - Catálogo interactivo de modelos con especificaciones técnicas, precio en USD y disponibilidad en tiempo real.
2. **Reserva de Cita en 5 Pasos**:
   - Selección de sede entre las 7 sedes oficiales de Lima.
   - Selección de servicio (mantenimiento preventivo, diagnóstico, frenos, neumáticos, etc.).
   - Validación de placa peruana (formato `ABC-123`), celular (`9XXXXXXXX`) y email.
   - Turnos cada 30 min calculados con el horario de la sede y la duración del servicio; las horas tomadas vienen
     de la API sin datos de otros clientes.
   - **Sin cuenta:** el cliente reserva con su celular y su placa. Si ya existen se reutilizan; una placa registrada
     solo se agenda con el celular de su dueño (lo controla el backend).
3. **Seguimiento en Vivo de Vehículo (`/mi-vehiculo`)**:
   - Búsqueda por placa con animación flapboard estilo aeropuerto mecánico.
   - Etapa real de la última orden de la placa (recibido → diagnóstico → en proceso → listo → entregado),
     sede, servicio y fecha de ingreso o entrega.
   - Sin montos ni datos personales (privacidad); si la placa no tiene órdenes, lo dice e invita a reservar.
   - Contacto directo con el asesor vía WhatsApp.
   - **Mis citas:** si el cliente escribe también el celular de su reserva, se muestran sus citas vigentes
     (fecha, hora, sede, servicio y estado). Placa y celular deben ser del mismo dueño; si no coinciden la
     respuesta es una lista vacía, sin revelar si la placa existe.
4. **Directorio de 7 Sedes Operativas**:
   - Información de contacto, horarios de atención, teléfonos y mapas de acceso.

---

## 🛠️ Requisitos e Instalación

### Requisitos
- Node.js >= 18
- Backend Kodo Motors en ejecución en `http://localhost:4000` (o configurar `NEXT_PUBLIC_API_URL`)

### Instalación de dependencias
```bash
npm install
```

### Ejecución en Modo Desarrollo (Puerto 3001)
```bash
npm run dev
```
La aplicación estará disponible en [http://localhost:3001](http://localhost:3001).

### Compilación y Producción
```bash
npm run build
npm start
```

---

## 📁 Estructura del Proyecto

```
frontend-cliente/
├── app/
│   ├── catalogo/         # Showroom interactivo de vehículos Mazda
│   ├── mi-vehiculo/      # Rastreo en vivo por placa (6 etapas)
│   ├── reservar/         # Flujo de reserva de citas en 5 pasos
│   ├── sedes/            # Directorio de las 7 sedes operativas
│   ├── globals.css       # Estilos globales y paleta Kodo Motors
│   ├── layout.tsx        # Layout con Navbar y Footer
│   └── page.tsx          # Landing page con visualizador 3D
├── components/
│   ├── CarVisualizer.tsx # Visualizador 3D de pinturas Takuminuri
│   ├── Footer.tsx        # Pie de página institucional
│   ├── Navbar.tsx        # Barra de navegación con indicador de estado
│   ├── Plate.tsx         # Renderizador de placa peruana oficial
│   └── ServiceStageTracker.tsx # Rastreador de 6 etapas
├── lib/
│   └── api.ts            # Cliente HTTP tipado hacia la API REST
├── types/
│   └── index.ts          # Tipos TypeScript para todas las entidades
├── next.config.js        # Configuración de proxies /api y headers
├── tailwind.config.ts    # Configuración de Tailwind y paleta de colores
└── tsconfig.json         # Configuración estricta de TypeScript
```

---

## 📡 Endpoints Consumidos
- `GET /api/salud`: Verificación de disponibilidad de la API.
- `GET /api/sedes`: Lista de sedes operativas y horarios.
- `GET /api/servicios`: Lista de servicios disponibles y precios.
- `GET /api/catalogo`: Modelos Mazda 2026 y stock.
- `GET /api/publico/disponibilidad?sede_id=&fecha=`: horas ya tomadas de una sede (sin datos de nadie).
- `POST /api/publico/reservas`: nueva cita con `cliente` (celular) y `vehiculo` (placa), sin sesión.
- `GET /api/ordenes/placa/:placa`: etapa en vivo de la orden por placa (pública y mínima).
- `GET /api/publico/satisfaccion`: promedio de satisfacción de la portada (solo números, sin comentarios).
- `POST /api/publico/reservas/consulta`: citas vigentes de un auto con `placa` y `telefono` del dueño (sin sesión).

Contrato completo: `docs/API-PORTAL-PUBLICO.md` en el backend (`kodo-motors-expo-backend`).

## 🌐 Idioma
El portal está **solo en español** por decisión del proyecto (excepción acordada a los estándares de
multilenguaje es/en). Para no cerrar la puerta a otros idiomas, los textos nuevos se escriben en
`lib/i18n.ts` con su versión en español e inglés; el resto de textos de las pantallas sigue escrito dentro de
los componentes. Falta el selector de idioma en la interfaz y migrar esos textos si se decide ofrecer inglés.

## 🧭 Alcance
Este repositorio es el **portal del cliente**: no tiene login ni pantallas para el personal. La gestión de
servicios, órdenes y atención por asesores corresponde al repositorio `backoffice` (ver `docs/PLAN-V1.md`
en el backend).

## ✅ Pruebas
```bash
npm test          # Vitest: reglas puras de lib/ (turnos, cuerpo de la reserva, errores, seguimiento)
npm run typecheck # TypeScript sin compilar
```


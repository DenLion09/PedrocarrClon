# Especificación de Requisitos de Software (SRS)

## Sistema

**Nombre del sistema:** PEDROCARR SRL - Plataforma de transporte interprovincial

**Versión del documento:** 1.0

**Fecha de actualización:** 1 de diciembre de 2026

**Fuente funcional principal:** https://www.pedrocarr.com/

## 1. Introducción

### 1.1 Propósito

Este documento define los requisitos funcionales y no funcionales del sitio web de PEDROCARR SRL. La plataforma permitirá a los usuarios consultar rutas interprovinciales en Cuba, buscar disponibilidad, realizar reservaciones, solicitar transportación privada y comunicarse con la empresa.

### 1.2 Alcance

El sistema comprenderá:

- Inicio y presentación institucional de PEDROCARR.
- Buscador de viajes interprovinciales.
- Selección de origen, destino, fecha, pasajeros y moneda.
- Consulta y presentación de destinos operados.
- Solicitud de viajes privados o recorridos personalizados.
- Información sobre beneficios y características del servicio.
- Galería de momentos y experiencias.
- Formulario de contacto.
- Acceso a FAQs, términos y condiciones y política de privacidad.
- Iniciar sesión, cambiar idioma y navegar por el menú.
- Canal de atención por WhatsApp y enlaces de redes sociales.

### 1.3 Usuarios

- **Visitante:** consulta rutas, destinos, información del servicio y datos de contacto.
- **Pasajero registrado:** inicia sesión, busca viajes y realiza o administra reservaciones.
- **Cliente de viaje privado:** solicita cotizaciones personalizadas.
- **Agencia autorizada/B2B:** comercializa el servicio conforme a sus contratos.
- **Administrador:** gestiona contenido, rutas, tarifas, disponibilidad y solicitudes.

### 1.4 Referencias

- Sitio público: https://www.pedrocarr.com/
- Destinos: https://www.pedrocarr.com/destinations
- Preguntas frecuentes: https://www.pedrocarr.com/faq
- Términos y condiciones: https://www.pedrocarr.com/term-and-conditions
- Política de privacidad: https://www.pedrocarr.com/privacy-policies

## 2. Descripción general

La plataforma está orientada al transporte terrestre de pasajeros entre las principales provincias y ciudades de Cuba. El sitio combina una interfaz pública informativa con el flujo de reserva y pago de viajes.

PEDROCARR ofrece:

- Transporte en ómnibus modernos y climatizados.
- Conductores profesionales.
- Puntualidad y seguridad.
- Atención personalizada.
- Viajes regulares y recorridos privados.
- Servicio disponible en más de 30 destinos.

## 3. Requisitos funcionales

### 3.1 Navegación y presentación

| Código | Requisito |
|---|---|
| RF-001 | El sistema mostrará el nombre y logotipo de PEDROCARR en las vistas principales. |
| RF-002 | El sistema permitirá navegar al inicio desde el logotipo o la opción correspondiente. |
| RF-003 | El sistema permitirá acceder a la pantalla de inicio de sesión. |
| RF-004 | El sistema permitirá cambiar el idioma disponible. |
| RF-005 | El sistema permitirá abrir y cerrar el menú principal. |
| RF-006 | El sistema mostrará una sección introductoria con el mensaje “Conectamos Cuba de extremo a extremo”. |
| RF-007 | El sistema mostrará las características del servicio: ómnibus modernos, climatización, conductores profesionales, puntualidad, viaje seguro y atención personalizada. |
| RF-008 | El sistema mostrará enlaces a Destinos, FAQs, Términos y Condiciones y Política de Privacidad. |
| RF-009 | El sistema mostrará dirección, correo electrónico, teléfonos, Facebook y WhatsApp de PEDROCARR. |

### 3.2 Buscador de viajes

| Código | Requisito |
|---|---|
| RF-010 | El buscador permitirá seleccionar el tipo de viaje “Viaje simple”. |
| RF-011 | El usuario podrá seleccionar el origen del viaje. |
| RF-012 | El usuario podrá seleccionar el destino del viaje. |
| RF-013 | El sistema deberá permitir intercambiar el origen y el destino. |
| RF-014 | El usuario podrá seleccionar la fecha del viaje. |
| RF-015 | El usuario podrá indicar la cantidad de pasajeros. |
| RF-016 | El buscador mostrará inicialmente un adulto como pasajero por defecto. |
| RF-017 | El usuario podrá seleccionar la moneda. La opción pública observada usa CUP como valor predeterminado. |
| RF-018 | El sistema habilitará el botón Buscar únicamente cuando existan los datos necesarios para realizar la consulta. |
| RF-019 | Al buscar, el sistema deberá mostrar las rutas y horarios disponibles para el origen, destino y fecha seleccionados. |
| RF-020 | El sistema no permitirá utilizar el mismo origen y destino en una consulta. |
| RF-021 | Las búsquedas deberán incluir únicamente itinerarios vigentes y disponibles. |
| RF-022 | El sistema mostrará un mensaje comprensible cuando no existan rutas o disponibilidad para los datos seleccionados. |

### 3.3 Destinos

| Código | Requisito |
|---|---|
| RF-023 | El sistema mostrará los destinos operados organizados por nombre y provincia. |
| RF-024 | El sistema permitirá navegar entre los destinos mediante controles anterior, siguiente y paginadores. |
| RF-025 | Desde un destino, el sistema permitirá iniciar una búsqueda de viaje. |
| RF-026 | La vista de destinos incluirá al menos los destinos publicados por la plataforma. |

La lista publicada incluye: Aero Habana Terminal 3, La Habana, Ciego de Ávila, Camagüey, Las Tunas, Holguín, Bayamo, Santiago de Cuba, Guantánamo, Varadero, Aero Varadero, Matanzas, Santa Clara, Sancti Spíritus, Baracoa, Pinar del Río, Manzanillo, Cienfuegos, Trinidad y Puerto Padre.

### 3.4 Viaje privado

| Código | Requisito |
|---|---|
| RF-027 | El sistema permitirá solicitar un viaje privado personalizado. |
| RF-028 | La solicitud indicará excursiones, eventos, empresas, instituciones, bodas y viajes turísticos como posibles servicios. |
| RF-029 | El usuario podrá informar el recorrido, la cantidad de pasajeros y la fecha estimada. |
| RF-030 | El sistema permitirá enviar la solicitud para que el equipo prepare una propuesta personalizada. |
| RF-031 | El sistema podrá utilizar correo, teléfono o WhatsApp como canales alternativos de solicitud. |
| RF-032 | El sistema mostrará que la cotización no genera compromiso. |

### 3.5 Cuenta y reservaciones

| Código | Requisito |
|---|---|
| RF-033 | El usuario podrá registrarse e iniciar sesión mediante la plataforma. |
| RF-034 | El pasajero podrá consultar su perfil, reservas y voucher. |
| RF-035 | La reserva recopilará los datos requeridos de todos los pasajeros. |
| RF-036 | El sistema exigirá nombres, apellidos, fecha de nacimiento e identificación para la emisión. |
| RF-037 | El sistema confirmará una reserva únicamente después del registro del pago y emitirá el boleto correspondiente. |
| RF-038 | El boleto mostrará código de reserva, itinerario, fecha, hora, origen, destino, datos del pasajero, tarifa y moneda. |
| RF-039 | El sistema permitirá tramitar modificaciones sujetas a las condiciones publicadas. |
| RF-040 | El sistema permitirá solicitar cancelaciones mediante la plataforma, agencia, WhatsApp o correo oficial. |
| RF-041 | Las cancelaciones realizadas por canales escritos exigirán el número de reserva y comprobación de identidad. |
| RF-042 | El sistema calculará las penalidades de cancelación según el tiempo de anticipación establecido en las FAQs y términos vigentes. |
| RF-043 | El sistema mostrará el estado de la reserva y de la operación de reembolso. |

### 3.6 Pasajeros, equipaje y transporte especial

| Código | Requisito |
|---|---|
| RF-044 | El sistema aplicará las tarifas correspondientes a adultos, menores y personas con bonificaciones autorizadas. |
| RF-045 | Los menores de 0 a 4 años podrán viajar sin pago en el regazo de un adulto, o pagar una tarifa reducida si requieren asiento propio. |
| RF-046 | El sistema permitirá reservar un asiento adicional. |
| RF-047 | El sistema aplicará la franquicia publicada de equipaje por pasajero. |
| RF-048 | El sistema solicitará la declaración de equipaje especial, cuando corresponda. |
| RF-049 | El sistema permitirá transportar bicicletas declaradas como carga no acompañada PLUS, según las reglas vigentes. |
| RF-050 | El sistema validará los requisitos publicados para el transporte de mascotas domésticas antes de confirmar el servicio. |

### 3.7 Pago

| Código | Requisito |
|---|---|
| RF-051 | La plataforma mostrará las tarifas vigentes en CUP para el mercado nacional cubano. |
| RF-052 | El sistema integrará los medios de pago habilitados y mostrará únicamente los disponibles para el usuario. |
| RF-053 | El proceso podrá utilizar tarjetas magnéticas, billeteras electrónicas nacionales o pagos presenciales en agencia. |
| RF-054 | El sistema informará claramente si una reserva está pendiente de pago, pagada, vencida o cancelada. |
| RF-055 | Las reservas no pagadas dentro del plazo indicado deberán vencer automáticamente. |
| RF-056 | Las devoluciones se realizarán a la tarjeta desde la cual se generó el débito, salvo que las políticas vigentes indiquen otro mecanismo válido. |
| RF-057 | El sistema conservará trazabilidad de importes, moneda, transacción y estado de pago. |

### 3.8 Galería y momentos

| Código | Requisito |
|---|---|
| RF-058 | El sistema mostrará una sección titulada “Momentos PEDROCARR”. |
| RF-059 | El sistema mostrará una galería de imágenes representativas de los viajes. |
| RF-060 | El usuario podrá abrir imágenes individuales o ampliar la galería. |
| RF-061 | El sistema permitirá iniciar una nueva búsqueda desde el llamado a la acción “Empieza tu próxima aventura”. |

### 3.9 Contacto y soporte

| Código | Requisito |
|---|---|
| RF-062 | El sistema mostrará un formulario de contacto con nombre, correo electrónico, teléfono y mensaje. |
| RF-063 | El formulario validará los datos antes de enviarlos. |
| RF-064 | El sistema habilitará el envío únicamente cuando los campos obligatorios sean válidos. |
| RF-065 | Después del envío, el sistema informará si la solicitud fue registrada o si ocurrió un error. |
| RF-066 | El sistema ofrecerá un acceso directo a WhatsApp desde cualquier página principal. |
| RF-067 | El sistema podrá abrir enlaces de correo, teléfono y Facebook sin perder la navegación principal. |

## 4. Requisitos no funcionales

| Código | Requisito |
|---|---|
| RNF-001 | La interfaz será adaptable a teléfonos, tabletas y equipos de escritorio. |
| RNF-002 | El sitio será compatible con navegadores web modernos. |
| RNF-003 | Las páginas principales utilizarán carga gradual o indicadores mientras obtienen datos remotos. |
| RNF-004 | Los datos personales y los pagos se transmitirán mediante HTTPS y servicios seguros. |
| RNF-005 | Las contraseñas se almacenarán con mecanismos criptográficos seguros y nunca en texto plano. |
| RNF-006 | La plataforma protegerá formularios, sesiones y pagos contra inyección, acceso no autorizado y abuso automatizado. |
| RNF-007 | El usuario podrá administrar o bloquear cookies desde su navegador. |
| RNF-008 | El sistema describirá las cookies y obtendrá el consentimiento que corresponda antes de su uso no esencial. |
| RNF-009 | El sistema conservará registros de seguridad y operaciones sensibles de forma auditables. |
| RNF-010 | La plataforma ofrecerá mensajes de error claros y no revelará detalles técnicos internos. |
| RNF-011 | El buscador, la navegación y el envío de formularios responderán sin demoras apreciables en condiciones normales de uso. |
| RNF-012 | Los textos serán comprensibles en español y seguirán una terminología consistente. |
| RNF-013 | Las imágenes tendrán textos alternativos y los controles serán accesibles mediante teclado. |
| RNF-014 | Las actualizaciones de términos y políticas serán visibles en la plataforma sin afectar reservas ya emitidas. |
| RNF-015 | La información mostrada deberá coincidir con las tarifas, horarios y destinos vigentes en el sistema. |
| RNF-016 | La disponibilidad deberá actualizarse de manera consistente para evitar reservas duplicadas del mismo asiento. |

## 5. Reglas de negocio

1. Las reservas confirmadas se rigen por la versión de los términos vigente al momento de su emisión.
2. Las reservas en línea deben cerrarse dos horas antes de la salida prevista, salvo que las políticas operativas indiquen otro plazo visible.
3. El check-in se realiza presencialmente desde una hora antes de la salida y finaliza diez minutos antes de la partida.
4. Los menores de 16 años deberán viajar acompañados por un adulto.
5. El pasajero presentado en el check-in deberá coincidir con el titular registrado en el boleto.
6. El boleto es nominativo, personal e intransferible.
7. La tarifa incluye asiento y franquicia de equipaje publicada.
8. Las modificaciones aplicarán el recargo vigente y deberán confirmar el saldo de la operación.
9. Las cancelaciones por aviso tendrán la penalidad correspondiente, salvo casos especiales contemplados por los términos vigentes.
10. Las devoluciones se acreditarán al medio de pago utilizado en la transacción original.
11. El pasajero será responsable de la información proporcionada y de la presentación de documentación válida.
12. PEDROCARR podrá cancelar salidas o transferir pasajeros por necesidades operativas o fuerza mayor, ofreciendo reprogramación o reintegro según corresponda.

## 6. Restricciones y consideraciones

- El sistema público actual está presentado principalmente en español.
- Las reservas de moneda nacional están dirigidas a pasajeros nacionales residentes en Cuba.
- Los medios de pago disponibles pueden variar según el canal y la ubicación del usuario.
- Los datos, horarios, destinos y tarifas deben administrarse como contenido dinámico.
- Las políticas expuestas pueden cambiar; el sistema deberá mostrar la versión vigente y conservar la aplicable a reservas anteriores.
- Los procesos administrativos internos no son completamente verificables desde el sitio público y deberán detallarse durante la fase de diseño.

## 7. Criterios generales de aceptación

- El usuario puede completar una búsqueda con origen, destino y fecha válidos.
- Los destinos publicados se muestran con nombre e provincia.
- El sitio permite distinguir entre viaje regular y viaje privado.
- El formulario de contacto valida y gestiona los datos de manera segura.
- Los enlaces institucionales llevan a la sección correspondiente.
- Las políticas, FAQs y términos están accesibles desde el pie de página.
- La plataforma mantiene coherencia visual y funcional en dispositivos móviles y escritorio.
- La reserva no se considera confirmada hasta que el pago queda registrado y se emite el boleto.

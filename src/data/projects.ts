export const projects = [
  {
    name: 'Halo',
    year: 2026,
    tech: ['React', 'Node.js', 'Python', 'AWS Lambda', 'DynamoDB', 'WebSocket', 'Gemini', 'RAG'],
    es: {
      role: 'Full Stack e IA · Equipo de 4',
      summary: 'Una plataforma para reportar emergencias urbanas en tiempo real y anticipar incidentes.',
      problem:
        'Un reporte necesita contexto. ¿Dónde ocurrió el incidente? ¿Qué información puede consultar la persona que lo reporta? ¿Qué patrones aparecen con el tiempo?',
      work: [
        'Diseñé el chat en tiempo real con WebSocket y Gemini. Incorporé recuperación de información (RAG) para aportar contexto a las respuestas.',
        'Implementé los reportes geolocalizados y desarrollé el frontend en React y el backend en Node.js junto con el equipo.',
        'Construí modelos de pronóstico con ARIMA y Prophet en AWS Lambda con DynamoDB.',
      ],
      result:
        'El mismo sistema reúne reportes con ubicación, consultas por chat y pronósticos de incidentes.',
    },
    en: {
      role: 'Full stack and AI · Team of 4',
      summary: 'A platform for reporting urban emergencies in real time and forecasting incidents.',
      problem:
        'Reports need context. Where did the incident occur? What information can the person reporting it access? What patterns emerge over time?',
      work: [
        'I designed a real-time chat with WebSocket and Gemini, using retrieval-augmented generation (RAG) to ground replies in relevant information.',
        'I implemented geolocated reports and worked with the team on the React frontend and Node.js backend.',
        'I built forecasting models with ARIMA and Prophet on AWS Lambda with DynamoDB.',
      ],
      result: 'Location-based reports, chat and incident forecasts are available in one system.',
    },
  },
  {
    name: 'College X Nexus',
    year: 2026,
    tech: ['React', 'Node.js', 'Express', 'PostgreSQL', 'RBAC'],
    es: {
      role: 'Full Stack',
      summary: 'Gestión de estudiantes, cursos y pagos con permisos por rol y un historial de cambios.',
      problem:
        'Al administrar registros académicos y pagos, cada persona necesita permisos específicos y los administradores necesitan revisar los cambios.',
      work: [
        'Implementé el control de acceso por roles (RBAC) y la trazabilidad de cambios en una API REST con Express y PostgreSQL.',
        'Construí en React el panel de auditoría con filtros para administradores.',
      ],
      result:
        'El equipo administrativo puede consultar el historial desde el panel y restringir las operaciones según el rol de cada usuario.',
    },
    en: {
      role: 'Full stack',
      summary:
        'Student, course and payment management with role-based permissions and a change history.',
      problem:
        'Academic and payment records require specific permissions for each user and a way for administrators to review changes.',
      work: [
        'I implemented role-based access control (RBAC) and change tracking in a REST API with Express and PostgreSQL.',
        'I built the React audit dashboard with filters for administrators.',
      ],
      result:
        'Administrators can review the change history in the dashboard and restrict operations by user role.',
    },
  },
  {
    name: 'UCB Explorer',
    year: 2025,
    tech: ['Flutter', 'Dart', 'Firebase', 'Firestore', 'Gemini'],
    es: {
      role: 'Full Stack móvil',
      summary:
        'Una app para explorar la universidad a través de códigos QR, trivias y un asistente con IA.',
      problem:
        'El reto era conectar espacios físicos de la universidad con actividades que los estudiantes pudieran realizar desde su celular.',
      work: [
        'Creé las trivias y el registro con Flutter y Dart. Mejoré el escáner QR y refiné la interfaz.',
        'Colaboré en el backend con Firebase y Firestore e integré un chatbot con Gemini.',
      ],
      result:
        'Los estudiantes pueden escanear códigos, participar en trivias y hacer consultas sin salir de la aplicación.',
    },
    en: {
      role: 'Mobile full stack',
      summary: 'An app for exploring campus through QR codes, quizzes and an AI assistant.',
      problem:
        'The challenge was to connect physical spaces on campus to activities students could complete on their phones.',
      work: [
        'I built quizzes and registration in Flutter and Dart, improved QR scanning and refined the interface.',
        'I worked on the Firebase and Firestore backend and integrated a Gemini chatbot.',
      ],
      result: 'Students can scan codes, take quizzes and ask questions within the app.',
    },
  },
];

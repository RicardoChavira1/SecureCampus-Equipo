# Matriz de Integración de Seguridad — SecureCampus (Prácticas 0 a 9)

**Asignatura:** Desarrollo Seguro · TecNM / Instituto Tecnológico de Toluca  
**Repositorio:** `RicardoChavira1/SecureCampus-Equipo`  
**Stack Tecnológico:** Next.js 16.4.6 (TypeScript), Firebase Authentication, Cloud Firestore, Docker y GitHub Actions.

| Práctica | Tema / Control de Seguridad | Implementación en `securecmpus` | Archivo(s) de Evidencia |
| :--- | :--- | :--- | :--- |
| **SC-LAB-000** | Control de versiones seguro, `.gitignore` y exclusión de secretos | Exclusión de `.env*`, `node_modules/`, `.next/`, `__pycache__/` y commits atómicos trazables | `.gitignore`, `securecmpus/.gitignore`, `securecmpus/.dockerignore` |
| **SC-LAB-001** | Activos, amenazas, RBAC, protección contra IDOR/BOLA y Rate Limiting | Matriz de 4 roles (`ESTUDIANTE`, `PROFESOR`, `JEFE_CARRERA`, `ADMIN`), aislamiento por UID y bloqueo tras 5 intentos fallidos | `securecmpus/firestore.rules`, `securecmpus/app/login/page.tsx` |
| **SC-LAB-004** | SAST, DAST, mitigación XSS y cabeceras HTTP de seguridad | Escape automático en JSX, `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff` y `poweredByHeader: false` | `securecmpus/next.config.ts` |
| **SC-LAB-006** | Validación estricta, ReBAC, Transactional Outbox y Auditoría Forense | Rango de notas `[0, 100]`, titularidad `profesorUid == auth.uid`, cola asíncrona `notification_outbox` y bitácora inmutable `auditoria_logs` | `securecmpus/app/profesor/calificaciones/page.tsx`, `securecmpus/firestore.rules` |
| **SC-LAB-007** | Control de acceso a nivel de objeto (HTTP 200 / 400 / 401 / 403) | Bloqueo ante manipulación de `grupoId` ajeno y restricción de lectura/escritura por propietario en servidor | `securecmpus/app/profesor/calificaciones/page.tsx`, `securecmpus/app/estudiante/calificaciones/page.tsx` |
| **SC-LAB-008** | Almacenamiento seguro en cliente y endurecimiento de contenedores | Uso de `sessionStorage` sin secretos, imagen Docker multi-etapa con `USER nextjs`, `read_only: true`, `cap_drop: [ALL]` y puerto `127.0.0.1:3000` | `securecmpus/Dockerfile`, `securecmpus/compose.yaml`, `securecmpus/app/login/page.tsx` |
| **SC-LAB-009** | Pipeline DevSecOps automatizado (SCA, SAST, Build y Trivy) | Ejecución automática en GitHub Actions de `npm audit`, `eslint`, `next build`, `docker build` y escaneo `Trivy` | `.github/workflows/ci-security.yml` |
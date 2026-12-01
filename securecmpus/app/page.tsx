import Link from "next/link";
import { 
  GraduationCap, 
  UserCheck, 
  Briefcase, 
  Lock, 
  ArrowRight,
  FileText,
} from "lucide-react";

export default function Home() {
  const modulos = [
    {
      rol: "Estudiante",
      tag: "Alumno",
      icono: <GraduationCap className="w-6 h-6 text-blue-400" />,
      desc: "Consulta tus calificaciones, historial académico y carga de materias.",
      ruta: "/estudiante/calificaciones",
      border: "border-blue-500/20 hover:border-blue-500/60",
      accent: "from-blue-500/10 to-transparent",
      badge: "bg-blue-500/10 text-blue-300 border-blue-500/20",
    },
    {
      rol: "Profesor",
      tag: "Docente",
      icono: <UserCheck className="w-6 h-6 text-emerald-400" />,
      desc: "Consulta tus grupos asignados y registra calificaciones.",
      ruta: "/profesor/grupos",
      border: "border-emerald-500/20 hover:border-emerald-500/60",
      accent: "from-emerald-500/10 to-transparent",
      badge: "bg-emerald-500/10 text-emerald-300 border-emerald-500/20",
    },
    {
      rol: "Jefe de Carrera",
      tag: "Coordinación",
      icono: <Briefcase className="w-6 h-6 text-indigo-400" />,
      desc: "Organiza grupos, horarios y asignaciones de profesores.",
      ruta: "/jefatura/grupos",
      border: "border-indigo-500/20 hover:border-indigo-500/60",
      accent: "from-indigo-500/10 to-transparent",
      badge: "bg-indigo-500/10 text-indigo-300 border-indigo-500/20",
    },
    {
      rol: "Administrador",
      tag: "Administración",
      icono: <Lock className="w-6 h-6 text-amber-400" />,
      desc: "Gestiona cuentas de usuario, permisos y registros de actividad.",
      ruta: "/admin/dashboard",
      border: "border-amber-500/20 hover:border-amber-500/60",
      accent: "from-amber-500/10 to-transparent",
      badge: "bg-amber-500/10 text-amber-300 border-amber-500/20",
    },
  ];


  return (
    <div className="relative space-y-16 py-8">
      {/* Resplandor decorativo de fondo */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-96 bg-blue-600/10 blur-[130px] -z-10 pointer-events-none rounded-full" />

      {/* Sección Hero */}
      <section className="text-center max-w-3xl mx-auto space-y-6 pt-4">

        <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white leading-tight">
          Tu portal de <br />
          <span className="bg-gradient-to-r from-blue-400 via-indigo-300 to-emerald-400 bg-clip-text text-transparent">
            gestión académica
          </span>
        </h1>

        <p className="text-slate-400 text-base sm:text-lg leading-relaxed max-w-2xl mx-auto">
          Consulta tu información académica y realiza tus trámites escolares en un solo lugar.
        </p>

        {/* Acciones principales */}
        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <Link
            href="/login"
            className="group px-7 py-3.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold text-sm transition-all duration-300 shadow-lg shadow-blue-600/25 flex items-center gap-2 hover:scale-[1.02]"
          >
            Ingresar al Portal Institucional
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </Link>
          <Link
            href="/recuperar"
            className="px-6 py-3.5 bg-slate-900/80 hover:bg-slate-800 border border-slate-700/80 text-slate-300 rounded-xl font-semibold text-sm transition-all backdrop-blur-sm hover:text-white"
          >
            Recuperar Contraseña
          </Link>
        </div>

      </section>

      {/* Portales por Rol */}
      <section className="space-y-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-400" />
              Servicios académicos
            </h2>
            <p className="text-xs text-slate-400">
              Selecciona el módulo correspondiente a tu perfil.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {modulos.map((m, index) => (
            <Link
              key={index}
              href={m.ruta}
              className={`relative p-6 rounded-2xl bg-gradient-to-b ${m.accent} bg-slate-900/70 border ${m.border} transition-all duration-300 hover:-translate-y-1.5 flex flex-col justify-between group shadow-lg backdrop-blur-sm overflow-hidden`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="p-3 bg-slate-800/90 rounded-xl w-fit border border-slate-700/50 shadow-inner group-hover:scale-105 transition-transform">
                    {m.icono}
                  </div>
                  <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md border ${m.badge}`}>
                    {m.tag}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h3 className="text-lg font-bold text-white group-hover:text-blue-300 transition-colors">
                    {m.rol}
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {m.desc}
                  </p>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-800/60 flex items-center justify-between text-xs font-semibold text-slate-300 group-hover:text-blue-400">
                <span>Ingresar al módulo</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          ))}
        </div>
      </section>

    </div>
  );
}
"use client";

import React, {
  FormEvent,
  useEffect,
  useMemo,
  useState,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  onAuthStateChanged,
  signOut,
  User,
} from "firebase/auth";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { auth, db } from "../../../lib/firebase";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle,
  Edit3,
  LogOut,
  PlusCircle,
  Save,
  ShieldCheck,
  Users,
} from "lucide-react";

interface Profesor {
  uid: string;
  nombre: string;
}

interface Grupo {
  id: string;
  claveMateria: string;
  nombreMateria: string;
  periodo: string;
  profesorUid: string;
  profesorNombre?: string;
  cupoMaximo: number;
  horario: string;
  inscritosActuales: number;
  numeroUnidades: number;
}

type RolPermitido = "JEFE_CARRERA" | "ADMIN";

const FORM_INICIAL = {
  claveMateria: "",
  nombreMateria: "",
  periodo: "2026-2",
  profesorUid: "",
  cupoMaximo: "30",
  horario: "",
  numeroUnidades: "3",
};

export default function JefaturaGruposPage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [rolActual, setRolActual] = useState<RolPermitido>("JEFE_CARRERA");

  const [profesores, setProfesores] = useState<Profesor[]>([]);
  const [grupos, setGrupos] = useState<Grupo[]>([]);

  const [form, setForm] = useState(FORM_INICIAL);
  const [editandoId, setEditandoId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const [errorMsg, setErrorMsg] = useState("");
  const [noticia, setNoticia] = useState("");
  const [accesoDenegado, setAccesoDenegado] = useState(false);

  const profesoresPorUid = useMemo(
    () =>
      new Map(
        profesores.map((profesor) => [
          profesor.uid,
          profesor.nombre,
        ])
      ),
    [profesores]
  );

  const cargarDatos = async () => {
    const [gruposSnap, profesoresSnap, inscripcionesSnap] = await Promise.all([
      getDocs(collection(db, "grupos")),
      getDocs(
        query(
          collection(db, "usuarios"),
          where("rol", "==", "PROFESOR")
        )
      ),
      getDocs(collection(db, "inscripciones")),
    ]);

    const inscritosPorGrupo = new Map<string, number>();

    inscripcionesSnap.forEach((documento) => {
      const grupoId = documento.data().grupoId;
      if (typeof grupoId === "string" && grupoId.trim() !== "") {
        inscritosPorGrupo.set(
          grupoId,
          (inscritosPorGrupo.get(grupoId) || 0) + 1
        );
      }
    });

    const listaGrupos: Grupo[] = gruposSnap.docs.map((documento) => {
      const data = documento.data();

      const inscritosGuardados = Math.max(
        0,
        Number(data.inscritosActuales || 0)
      );

      const inscritosReales = inscritosPorGrupo.get(documento.id) || 0;

      return {
        id: documento.id,
        claveMateria: data.claveMateria || "",
        nombreMateria: data.nombreMateria || "",
        periodo: data.periodo || "",
        profesorUid: data.profesorUid || "",
        profesorNombre: data.profesorNombre || "",
        cupoMaximo: Math.max(0, Number(data.cupoMaximo || 0)),
        horario: data.horario || "POR DEFINIR",
        numeroUnidades: Math.max(1, Number(data.numeroUnidades || 3)),
        inscritosActuales: Math.max(inscritosGuardados, inscritosReales),
      };
    });

    const listaProfesores: Profesor[] = profesoresSnap.docs
      .filter((documento) => documento.data().activo !== false)
      .map((documento) => {
        const data = documento.data();
        return {
          uid: documento.id,
          nombre: data.nombre || data.correo || "Docente",
        };
      });

    setGrupos(listaGrupos);
    setProfesores(listaProfesores);
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        router.push("/login");
        return;
      }

      setUser(currentUser);

      try {
        const usuarioSnap = await getDoc(doc(db, "usuarios", currentUser.uid));

        if (!usuarioSnap.exists()) {
          setAccesoDenegado(true);
          setErrorMsg("No existe un perfil autorizado asociado a esta cuenta.");
          return;
        }

        const userData = usuarioSnap.data();

        // Verificación de estado activo de cuenta (RBAC)
        if (userData.activo === false) {
          await signOut(auth);
          setAccesoDenegado(true);
          setErrorMsg("Tu cuenta institucional está suspendida por seguridad.");
          return;
        }

        const rol = userData.rol;

        if (rol !== "JEFE_CARRERA" && rol !== "ADMIN") {
          setAccesoDenegado(true);
          setErrorMsg("Acceso restringido (403): esta vista es exclusiva para Jefatura de Carrera.");
          return;
        }

        setRolActual(rol);
        setAccesoDenegado(false);

        await cargarDatos();
      } catch {
        setErrorMsg("No se pudo cargar la gestión académica.");
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [router]);

  const registrarAuditoria = async (accion: string, recurso: string, detalle: string) => {
    if (!user) return;

    try {
      await addDoc(collection(db, "auditoria_logs"), {
        usuarioUid: user.uid,
        rol: rolActual,
        accion,
        recurso,
        detalle,
        timestamp: serverTimestamp(),
      });
    } catch {
      // Ignorar fallo en auditoría
    }
  };

  const limpiarFormulario = () => {
    setForm(FORM_INICIAL);
    setEditandoId(null);
  };

  const guardarGrupo = async (evento: FormEvent) => {
    evento.preventDefault();

    setNoticia("");
    setErrorMsg("");

    if (!user) {
      setErrorMsg("No existe una sesión válida.");
      return;
    }

    const claveMateria = form.claveMateria.trim().toUpperCase();
    const nombreMateria = form.nombreMateria.trim();
    const periodo = form.periodo.trim();
    const horario = form.horario.trim();
    const profesorUid = form.profesorUid.trim();
    const cupoMaximo = Number(form.cupoMaximo);
    const numeroUnidades = Number(form.numeroUnidades);

    if (!claveMateria || !nombreMateria || !periodo || !profesorUid || !horario) {
      setErrorMsg("Completa todos los campos del grupo.");
      return;
    }

    if (!Number.isInteger(cupoMaximo) || cupoMaximo < 1 || cupoMaximo > 100) {
      setErrorMsg("El cupo debe ser un número entero entre 1 y 100.");
      return;
    }

    if (!Number.isInteger(numeroUnidades) || numeroUnidades < 1 || numeroUnidades > 10) {
      setErrorMsg("El número de unidades debe ser un entero entre 1 y 10.");
      return;
    }

    const profesorSeleccionado = profesores.find((p) => p.uid === profesorUid);

    if (!profesorSeleccionado) {
      setErrorMsg("El profesor seleccionado no es válido o ya no está activo.");
      return;
    }

    const duplicadoLocal = grupos.some(
      (grupo) =>
        grupo.id !== editandoId &&
        grupo.claveMateria.toUpperCase() === claveMateria &&
        grupo.periodo.toUpperCase() === periodo.toUpperCase()
    );

    if (duplicadoLocal) {
      setErrorMsg("Ya existe un grupo con esa clave de materia y periodo.");
      return;
    }

    setGuardando(true);

    try {
      const gruposCoincidentes = await getDocs(
        query(
          collection(db, "grupos"),
          where("claveMateria", "==", claveMateria),
          where("periodo", "==", periodo)
        )
      );

      const existeDuplicado = gruposCoincidentes.docs.some(
        (documento) => documento.id !== editandoId
      );

      if (existeDuplicado) {
        setErrorMsg("Ya existe un grupo con esa clave de materia y periodo.");
        return;
      }

      if (editandoId) {
        const grupoActual = grupos.find((grupo) => grupo.id === editandoId);

        if (!grupoActual) {
          setErrorMsg("El grupo que intentas editar ya no está disponible.");
          return;
        }

        if (cupoMaximo < grupoActual.inscritosActuales) {
          setErrorMsg("El cupo no puede ser menor al número de alumnos ya inscritos.");
          return;
        }

        await updateDoc(doc(db, "grupos", editandoId), {
          claveMateria,
          nombreMateria,
          periodo,
          profesorUid,
          profesorNombre: profesorSeleccionado.nombre,
          cupoMaximo,
          cupoDisponible: Math.max(0, cupoMaximo - grupoActual.inscritosActuales),
          horario,
          numeroUnidades,
          actualizadoEn: serverTimestamp(),
        });

        await registrarAuditoria(
          "ACTUALIZAR_GRUPO",
          `grupos/${editandoId}`,
          `Grupo ${claveMateria} (${nombreMateria}) actualizado | Titular: ${profesorSeleccionado.nombre}`
        );
        setNoticia("Grupo actualizado correctamente y registrado en bitácora.");
      } else {
        const nuevo = await addDoc(collection(db, "grupos"), {
          claveMateria,
          nombreMateria,
          periodo,
          profesorUid,
          profesorNombre: profesorSeleccionado.nombre,
          creadoPor: user.uid,
          cupoMaximo,
          cupoDisponible: cupoMaximo,
          horario,
          numeroUnidades,
          inscritosActuales: 0,
          creadoEn: serverTimestamp(),
        });

        await updateDoc(nuevo, {
          grupoId: nuevo.id,
        });

        await registrarAuditoria(
          "CREAR_GRUPO",
          `grupos/${nuevo.id}`,
          `Apertura de grupo ${claveMateria} (${nombreMateria}) | Titular: ${profesorSeleccionado.nombre}`
        );
        setNoticia("Grupo creado correctamente y registrado en bitácora.");
      }

      limpiarFormulario();
      await cargarDatos();
    } catch {
      setErrorMsg("No se pudo guardar el grupo. Intenta nuevamente.");
    } finally {
      setGuardando(false);
    }
  };

  const editarGrupo = (grupo: Grupo) => {
    setEditandoId(grupo.id);

    setForm({
      claveMateria: grupo.claveMateria,
      nombreMateria: grupo.nombreMateria,
      periodo: grupo.periodo,
      profesorUid: grupo.profesorUid,
      cupoMaximo: String(grupo.cupoMaximo),
      horario: grupo.horario === "POR DEFINIR" ? "" : grupo.horario,
      numeroUnidades: String(grupo.numeroUnidades || 3),
    });

    setNoticia("");
    setErrorMsg("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-160px)] flex flex-col items-center justify-center gap-4">
        <div className="w-10 h-10 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin" />
        <p className="text-xs text-slate-400">Cargando gestión de grupos...</p>
      </div>
    );
  }

  if (accesoDenegado) {
    return (
      <div className="max-w-md mx-auto my-16 p-6 rounded-2xl bg-rose-950/30 border border-rose-500/30 text-center space-y-4">
        <AlertCircle className="w-12 h-12 text-rose-400 mx-auto" />
        <h2 className="text-lg font-bold text-white">Acceso Denegado</h2>
        <p className="text-xs text-rose-300">{errorMsg}</p>
        <Link
          href="/perfil"
          className="inline-block px-4 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-slate-300 hover:text-white"
        >
          Volver a mi Perfil
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 py-6 max-w-7xl mx-auto px-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="inline-flex items-center gap-2 bg-indigo-950/70 border border-indigo-800/60 px-3 py-1 rounded-full text-[11px] font-semibold text-indigo-300 mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            Portal de Jefatura · Gestión Académica
          </div>

          <h1 className="text-3xl font-black text-white tracking-tight">
            Gestión de Grupos y Materias
          </h1>

          <p className="text-xs text-slate-400">
            Apertura de grupos, asignación docente, unidades temáticas y control de cupo.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/perfil"
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 rounded-xl text-xs font-semibold flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Mi Perfil
          </Link>

          <button
            onClick={async () => {
              await signOut(auth);
              router.push("/login");
            }}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-rose-500/50 text-slate-400 hover:text-rose-400"
            title="Cerrar sesión"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {noticia && (
        <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-200 text-xs flex items-center gap-2">
          <CheckCircle className="w-4 h-4 shrink-0" />
          {noticia}
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-200 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {errorMsg}
        </div>
      )}

      <form
        onSubmit={guardarGrupo}
        className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-5"
      >
        <div className="flex items-center gap-2">
          {editandoId ? (
            <Edit3 className="w-5 h-5 text-indigo-400" />
          ) : (
            <PlusCircle className="w-5 h-5 text-indigo-400" />
          )}

          <h2 className="text-lg font-bold text-white">
            {editandoId ? "Editar grupo" : "Abrir nuevo grupo"}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">
              Clave de materia
            </label>
            <input
              type="text"
              required
              value={form.claveMateria}
              onChange={(evento) =>
                setForm((actual) => ({
                  ...actual,
                  claveMateria: evento.target.value,
                }))
              }
              placeholder="DS-401"
              maxLength={50}
              className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 text-white rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">
              Nombre de materia
            </label>
            <input
              type="text"
              required
              value={form.nombreMateria}
              onChange={(evento) =>
                setForm((actual) => ({
                  ...actual,
                  nombreMateria: evento.target.value,
                }))
              }
              placeholder="Desarrollo Seguro"
              maxLength={100}
              className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 text-white rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">
              Periodo
            </label>
            <input
              type="text"
              required
              value={form.periodo}
              onChange={(evento) =>
                setForm((actual) => ({
                  ...actual,
                  periodo: evento.target.value,
                }))
              }
              placeholder="2026-2"
              maxLength={50}
              className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 text-white rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">
              Horario
            </label>
            <input
              type="text"
              required
              value={form.horario}
              onChange={(evento) =>
                setForm((actual) => ({
                  ...actual,
                  horario: evento.target.value,
                }))
              }
              placeholder="Lun-Mié 10:00-12:00"
              maxLength={50}
              className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 text-white rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">
              Profesor
            </label>
            <select
              required
              value={form.profesorUid}
              onChange={(evento) =>
                setForm((actual) => ({
                  ...actual,
                  profesorUid: evento.target.value,
                }))
              }
              className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 text-white rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
            >
              <option value="">Selecciona un docente</option>
              {profesores.map((profesor) => (
                <option key={profesor.uid} value={profesor.uid}>
                  {profesor.nombre}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">
              Cupo máximo
            </label>
            <input
              type="number"
              required
              min={1}
              max={100}
              value={form.cupoMaximo}
              onChange={(evento) =>
                setForm((actual) => ({
                  ...actual,
                  cupoMaximo: evento.target.value,
                }))
              }
              className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 text-white rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">
              Número de Unidades
            </label>
            <select
              required
              value={form.numeroUnidades}
              onChange={(evento) =>
                setForm((actual) => ({
                  ...actual,
                  numeroUnidades: evento.target.value,
                }))
              }
              className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 text-white rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
            >
              <option value="1">1 Unidad</option>
              <option value="2">2 Unidades</option>
              <option value="3">3 Unidades</option>
              <option value="4">4 Unidades</option>
              <option value="5">5 Unidades</option>
              <option value="6">6 Unidades</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={guardando}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold disabled:opacity-50 flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            {guardando
              ? "Guardando..."
              : editandoId
              ? "Guardar cambios"
              : "Crear grupo"}
          </button>

          {editandoId && (
            <button
              type="button"
              onClick={limpiarFormulario}
              className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold"
            >
              Cancelar edición
            </button>
          )}
        </div>
      </form>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
        <div className="p-4 border-b border-slate-800 flex items-center gap-2">
          <Users className="w-5 h-5 text-indigo-400" />
          <h2 className="font-bold text-white">Grupos registrados</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/80 text-slate-400 uppercase font-mono text-[11px]">
              <tr>
                <th className="px-4 py-3">Clave</th>
                <th className="px-4 py-3">Materia</th>
                <th className="px-4 py-3">Periodo</th>
                <th className="px-4 py-3">Profesor</th>
                <th className="px-4 py-3">Horario</th>
                <th className="px-4 py-3 text-center">Unidades</th>
                <th className="px-4 py-3 text-center">Cupo</th>
                <th className="px-4 py-3 text-center">Acción</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-800/60">
              {grupos.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-8 text-center text-slate-500"
                  >
                    No hay grupos registrados.
                  </td>
                </tr>
              ) : (
                grupos.map((grupo) => (
                  <tr key={grupo.id} className="hover:bg-slate-800/30">
                    <td className="px-4 py-3 font-mono font-bold text-white">
                      {grupo.claveMateria}
                    </td>
                    <td className="px-4 py-3">{grupo.nombreMateria}</td>
                    <td className="px-4 py-3">{grupo.periodo}</td>
                    <td className="px-4 py-3">
                      {profesoresPorUid.get(grupo.profesorUid) ||
                        grupo.profesorNombre ||
                        "Sin asignar"}
                    </td>
                    <td className="px-4 py-3">{grupo.horario}</td>
                    <td className="px-4 py-3 text-center font-mono">
                      {grupo.numeroUnidades}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {grupo.inscritosActuales}/{grupo.cupoMaximo}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => editarGrupo(grupo)}
                        className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-semibold inline-flex items-center gap-1"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Editar
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
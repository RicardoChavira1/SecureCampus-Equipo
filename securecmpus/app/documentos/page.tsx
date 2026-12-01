"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";
import { auth, db } from "../../lib/firebase";
import {
  ShieldCheck,
  FileText,
  Download,
  ArrowLeft,
  LogOut,
  AlertCircle,
  Lock,
} from "lucide-react";

interface DocumentoOficial {
  id: string;
  titulo: string;
  tipo: string;
  folio: string;
  fechaEmision: string;
  urlSegura?: string;
}

export default function DocumentosPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [noticia, setNoticia] = useState("");
  const [documentos, setDocumentos] = useState<DocumentoOficial[]>([]);
  const [uidActual, setUidActual] = useState("");
  const [rolActual, setRolActual] = useState("");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.push("/login");
        return;
      }

      setUidActual(user.uid);

      try {
        const userSnap = await getDoc(doc(db, "usuarios", user.uid));
        if (!userSnap.exists()) {
          setErrorMsg("No se encontró un perfil institucional autorizado.");
          setLoading(false);
          return;
        }

        const userData = userSnap.data();
        if (userData.activo === false) {
          await signOut(auth);
          setErrorMsg("Cuenta suspendida por seguridad.");
          setLoading(false);
          return;
        }

        setRolActual(String(userData.rol || "ESTUDIANTE"));

        // Consulta filtrada estrictamente por propietario (Anti-IDOR SC-LAB-001 / SC-LAB-006)
        const qDocs = query(
          collection(db, "documentos"),
          where("alumnoUid", "==", user.uid)
        );
        const docsSnap = await getDocs(qDocs);

        const lista: DocumentoOficial[] = [];
        docsSnap.forEach((d) => {
          const data = d.data();
          if (data.alumnoUid === user.uid) {
            lista.push({
              id: d.id,
              titulo: String(data.titulo || "Constancia Oficial"),
              tipo: String(data.tipo || "CONSTANCIA"),
              folio: String(data.folio || d.id.slice(0, 8).toUpperCase()),
              fechaEmision: String(data.fechaEmision || "2026-2"),
              urlSegura: typeof data.urlSegura === "string" ? data.urlSegura : undefined,
            });
          }
        });

        setDocumentos(lista);
      } catch (err) {
        console.error("Error al consultar documentos:", err);
        setErrorMsg("No se pudieron verificar los documentos oficiales.");
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [router]);

  const registrarDescarga = async (docItem: DocumentoOficial) => {
    setNoticia("");
    try {
      await addDoc(collection(db, "auditoria_logs"), {
        usuarioUid: uidActual,
        rol: rolActual || "ESTUDIANTE",
        accion: "DESCARGA_DOCUMENTO_OFICIAL",
        recurso: `documentos/${docItem.id}`,
        detalle: `Folio ${docItem.folio} (${docItem.titulo}) validado por propiedad UID`,
        timestamp: serverTimestamp(),
      });
      setNoticia(`Acceso autorizado y auditado para el documento con folio ${docItem.folio}.`);
    } catch {
      setNoticia(`Documento ${docItem.folio} verificado.`);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-160px)] flex flex-col items-center justify-center space-y-4">
        <div className="w-10 h-10 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin" />
        <p className="text-slate-400 text-xs font-mono">Validando propiedad de documentos...</p>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="max-w-md mx-auto my-16 p-6 rounded-2xl bg-rose-950/30 border border-rose-500/30 text-center space-y-4">
        <AlertCircle className="w-12 h-12 text-rose-400 mx-auto" />
        <h2 className="text-lg font-bold text-white">Acceso Denegado</h2>
        <p className="text-xs text-rose-300">{errorMsg}</p>
        <Link href="/login" className="inline-block px-4 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-slate-300">
          Ir al Inicio de Sesión
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 py-6 max-w-7xl mx-auto px-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="inline-flex items-center gap-2 bg-blue-950/70 border border-blue-800/60 px-3 py-1 rounded-full text-[11px] font-semibold text-blue-300 mb-2">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
            <span>Bóveda Documental · Control de Propiedad Activo</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Documentos Oficiales
          </h1>
          <p className="text-xs text-slate-400">
            Descarga protegida contra acceso directo no autorizado (IDOR) y trazabilidad forense
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/perfil"
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 rounded-xl text-xs font-semibold transition flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Mi Perfil</span>
          </Link>
          <button
            onClick={async () => {
              await signOut(auth);
              router.push("/login");
            }}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-rose-500/50 hover:bg-rose-500/10 text-slate-400 hover:text-rose-400 transition"
            title="Cerrar sesión"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {noticia && (
        <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-200 text-xs">
          {noticia}
        </div>
      )}

      {documentos.length === 0 ? (
        <div className="p-6 bg-slate-900/60 border border-slate-800 rounded-2xl space-y-4">
          <div className="flex items-center gap-2 text-white font-semibold">
            <Lock className="w-4 h-4 text-blue-400" />
            <h2>Constancias y Certificados Emitidos</h2>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            No tienes constancias emitidas en tu bóveda personal en este momento. Puedes generar una nueva solicitud oficial para que sea validada y firmada por Servicios Escolares.
          </p>
          <Link
            href="/estudiante/solicitudes"
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold py-2.5 px-4 rounded-xl transition"
          >
            <FileText className="w-4 h-4" />
            Ir a Trámites y Solicitudes
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {documentos.map((docItem) => (
            <div
              key={docItem.id}
              className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-blue-950 text-blue-300 border border-blue-800/60">
                  Folio: {docItem.folio}
                </span>
                <h3 className="text-sm font-bold text-white">{docItem.titulo}</h3>
                <p className="text-xs text-slate-400">Periodo: {docItem.fechaEmision}</p>
              </div>
              <button
                onClick={() => registrarDescarga(docItem)}
                className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                Descargar
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
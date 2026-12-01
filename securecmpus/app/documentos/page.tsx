import Link from "next/link";

export default function DocumentosPage() {
  return (
    <div className="p-8 max-w-7xl mx-auto space-y-4">
      <h1 className="text-2xl font-bold">Documentos oficiales</h1>
      <div className="p-6 bg-slate-800 border border-slate-700 rounded-lg space-y-4">
        <h2 className="text-lg font-semibold text-white">Constancia de estudios</h2>
        <p className="text-sm text-slate-300">La descarga de constancias no está disponible por el momento. Consulta las opciones de trámites escolares.</p>
        <Link href="/estudiante/solicitudes" className="inline-block bg-blue-600 hover:bg-blue-500 text-white font-medium py-2 px-4 rounded">Ver solicitudes</Link>
      </div>
    </div>
  );
}

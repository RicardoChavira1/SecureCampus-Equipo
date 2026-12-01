export default function Footer() {
  return (
    <footer className="w-full bg-slate-950 border-t border-slate-800 text-slate-400 text-xs py-6 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="text-center sm:text-left space-y-1">
          <p className="font-bold text-slate-200 text-sm">SecureCampus</p>
          <p>Sistema de gestión académica</p>
        </div>
        <p>Tecnológico Nacional de México · Instituto Tecnológico de Toluca</p>
      </div>
    </footer>
  );
}

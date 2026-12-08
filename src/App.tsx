import React, { useEffect, useRef, useState } from 'react';
import { DialogConfig, DialogModal } from './components/DialogModal';
import { possuiCadastrosMinimos, validarSenhaConsultas } from './domain/regrasSistema';
import { descreverConexaoAtiva, loadConexaoConfig } from './services/conexaoConfig';
import { DB_CHANGED_EVENT, loadDb } from './services/database';
import { ApuracaoNotasView } from './views/ApuracaoNotasView';
import { CadastradosView } from './views/CadastradosView';
import { CriteriosView } from './views/CriteriosView';
import { DiculgacaoView } from './views/DiculgacaoView';
import { JuradosView } from './views/JuradosView';
import { ResultadosSqlView } from './views/ResultadosSqlView';
import { SobreView } from './views/SobreView';

type ActiveView =
  | 'sobre'
  | 'participantes'
  | 'jurados'
  | 'criterios'
  | 'apuracao'
  | 'consultas'
  | 'divulgacao';

export function App() {
  const [activeView, setActiveView] = useState<ActiveView>('sobre');
  const [cadastrosOpen, setCadastrosOpen] = useState(false);
  const [dialog, setDialog] = useState<DialogConfig | null>(null);
  const [menusLiberados, setMenusLiberados] = useState<boolean>(() =>
    possuiCadastrosMinimos(loadDb())
  );
  const [modalSenhaAberto, setModalSenhaAberto] = useState(false);
  const [senhaConsultas, setSenhaConsultas] = useState('');
  const [erroSenha, setErroSenha] = useState('');
  const [conexaoDescricao, setConexaoDescricao] = useState<string>(() =>
    descreverConexaoAtiva(loadConexaoConfig())
  );
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const atualizarMenus = () => {
      setConexaoDescricao(descreverConexaoAtiva(loadConexaoConfig()));
      const liberado = possuiCadastrosMinimos(loadDb());
      setMenusLiberados(liberado);
      if (!liberado) {
        setModalSenhaAberto(false);
        setActiveView((atual) =>
          atual === 'apuracao' || atual === 'consultas' || atual === 'divulgacao'
            ? 'sobre'
            : atual
        );
      }
    };

    window.addEventListener(DB_CHANGED_EVENT, atualizarMenus);
    window.addEventListener('storage', atualizarMenus);
    return () => {
      window.removeEventListener(DB_CHANGED_EVENT, atualizarMenus);
      window.removeEventListener('storage', atualizarMenus);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setCadastrosOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const abrirConsultasComSenha = () => {
    setCadastrosOpen(false);
    if (activeView === 'consultas') return;
    setSenhaConsultas('');
    setErroSenha('');
    setModalSenhaAberto(true);
  };

  const confirmarSenhaConsultas = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validarSenhaConsultas(senhaConsultas)) {
      setErroSenha('Senha incorreta. Informe a senha de acesso para abrir Consultas.');
      return;
    }
    setModalSenhaAberto(false);
    setSenhaConsultas('');
    setErroSenha('');
    setActiveView('consultas');
  };

  const isCadastrosActive =
    activeView === 'participantes' || activeView === 'jurados' || activeView === 'criterios';

  const navBtnClass = (active: boolean) =>
    `h-9 min-w-[155px] cursor-pointer rounded px-4 text-sm font-bold transition-colors ${
      active
        ? 'bg-[#EEF2FF] text-[#2563EB]'
        : 'bg-white text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
    }`;

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#F8FAFC]">
      {/* 1. CABEÇALHO */}
      <header className="flex h-[78px] shrink-0 flex-col items-center justify-center bg-[#1B365D] px-4 text-center">
        <div className="text-xl font-bold tracking-wide text-white">AVALIAÇÃO DE MODELOS</div>
        <div className="mt-0.5 text-xs tracking-wider text-[#CBD5E1]">
          SISTEMA INTEGRADO DE GESTÃO E AVALIAÇÃO
        </div>
      </header>

      {/* 2. MENU HORIZONTAL */}
      <nav className="relative z-30 flex min-h-[52px] shrink-0 flex-wrap items-center gap-2 border-b border-[#E2E8F0] bg-white px-4 py-1.5">
        <button
          type="button"
          onClick={() => {
            setActiveView('sobre');
            setCadastrosOpen(false);
          }}
          className={navBtnClass(activeView === 'sobre')}
        >
          Sobre o Sistema
        </button>

        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setCadastrosOpen((o) => !o)}
            className={navBtnClass(isCadastrosActive)}
          >
            Cadastros ▾
          </button>
          {cadastrosOpen && (
            <div className="absolute left-0 top-full mt-1 w-48 rounded border border-[#E2E8F0] bg-white py-1 shadow-lg">
              <button
                type="button"
                onClick={() => {
                  setActiveView('participantes');
                  setCadastrosOpen(false);
                }}
                className={`block w-full cursor-pointer px-4 py-2 text-left text-sm ${
                  activeView === 'participantes'
                    ? 'bg-[#EEF2FF] font-bold text-[#2563EB]'
                    : 'text-[#334155] hover:bg-[#F1F5F9]'
                }`}
              >
                Participantes
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveView('jurados');
                  setCadastrosOpen(false);
                }}
                className={`block w-full cursor-pointer px-4 py-2 text-left text-sm ${
                  activeView === 'jurados'
                    ? 'bg-[#EEF2FF] font-bold text-[#2563EB]'
                    : 'text-[#334155] hover:bg-[#F1F5F9]'
                }`}
              >
                Jurados
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveView('criterios');
                  setCadastrosOpen(false);
                }}
                className={`block w-full cursor-pointer px-4 py-2 text-left text-sm ${
                  activeView === 'criterios'
                    ? 'bg-[#EEF2FF] font-bold text-[#2563EB]'
                    : 'text-[#334155] hover:bg-[#F1F5F9]'
                }`}
              >
                Critérios
              </button>
            </div>
          )}
        </div>

        {menusLiberados && (
          <>
            <button
              type="button"
              onClick={() => {
                setActiveView('apuracao');
                setCadastrosOpen(false);
              }}
              className={navBtnClass(activeView === 'apuracao')}
            >
              Apuração de Notas
            </button>

            <button
              type="button"
              onClick={abrirConsultasComSenha}
              className={navBtnClass(activeView === 'consultas')}
            >
              Consultas
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveView('divulgacao');
                setCadastrosOpen(false);
              }}
              className={navBtnClass(activeView === 'divulgacao')}
            >
              Resultados Votação
            </button>
          </>
        )}
      </nav>

      {/* 3. ÁREA CENTRAL */}
      <main className="flex-1 overflow-hidden bg-[#F8FAFC]">
        {activeView === 'sobre' && <SobreView />}
        {activeView === 'participantes' && <CadastradosView showDialog={setDialog} />}
        {activeView === 'jurados' && <JuradosView showDialog={setDialog} />}
        {activeView === 'criterios' && <CriteriosView showDialog={setDialog} />}
        {activeView === 'apuracao' && menusLiberados && <ApuracaoNotasView showDialog={setDialog} />}
        {activeView === 'consultas' && menusLiberados && <ResultadosSqlView showDialog={setDialog} />}
        {activeView === 'divulgacao' && menusLiberados && <DiculgacaoView showDialog={setDialog} />}
      </main>

      {/* 4. RODAPÉ */}
      <footer className="flex h-[35px] shrink-0 items-center justify-center bg-[#1E293B] px-3 text-center text-xs text-[#94A3B8]">
        © 2026 AVALIAÇÃO DE MODELOS – Todos os direitos reservados.&nbsp;&nbsp;&nbsp;|&nbsp;&nbsp;&nbsp;Banco de Dados: {conexaoDescricao}
      </footer>

      {modalSenhaAberto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-senha-consultas-titulo"
        >
          <form
            onSubmit={confirmarSenhaConsultas}
            className="w-full max-w-md rounded border border-[#CBD5E1] bg-white p-6 shadow-xl"
          >
            <h2
              id="modal-senha-consultas-titulo"
              className="text-base font-bold text-[#1E293B]"
            >
              ACESSO RESTRITO – CONSULTAS
            </h2>
            <p className="mt-1 text-xs text-[#475569]">
              Digite a senha de acesso para abrir a tela de Consultas.
            </p>

            <div className="mt-4">
              <label
                htmlFor="input-senha-consultas"
                className="mb-1 block text-xs font-bold text-[#1E293B]"
              >
                Senha:
              </label>
              <input
                id="input-senha-consultas"
                type="password"
                value={senhaConsultas}
                onChange={(e) => {
                  setSenhaConsultas(e.target.value);
                  if (erroSenha) setErroSenha('');
                }}
                placeholder="Digite a senha..."
                className="h-9 w-full rounded border border-[#CBD5E1] bg-white px-3 text-sm text-[#1E293B] focus:border-[#2563EB] focus:outline-none"
                autoFocus
              />
              {erroSenha && (
                <p role="alert" className="mt-2 text-xs font-semibold text-[#DC2626]">
                  {erroSenha}
                </p>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="submit"
                className="h-8 w-28 cursor-pointer rounded bg-[#2563EB] text-xs font-bold text-white hover:bg-[#1D4ED8]"
              >
                Entrar
              </button>
              <button
                type="button"
                onClick={() => {
                  setModalSenhaAberto(false);
                  setSenhaConsultas('');
                  setErroSenha('');
                }}
                className="h-8 w-28 cursor-pointer rounded bg-[#94A3B8] text-xs font-bold text-white hover:bg-[#64748B]"
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      <DialogModal dialog={dialog} onClose={() => setDialog(null)} />
    </div>
  );
}

export default App;

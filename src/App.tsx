import { useState, useEffect } from 'react';
import { Plus, ArrowLeftRight, Trash2, Settings, Sparkles, X } from 'lucide-react';
import {
  MasterConfigModal,
  AddServantModal,
  FixCEModal,
  ServantPoolModal,
  CEPoolModal,
  ChangeOrderModal,
} from './components/modals/AppModals';
import type {
  CharacterFromDB,
  CharacterForm,
  ServantSlotKey,
  UserTeamDocument,
} from './types/fgo';

// Coloque aqui o domínio público do seu backend no Railway (sem barra no final)
const API_BASE_URL = 'https://fgo-bond-optimizer-api-production.up.railway.app';

const TEAM_STORAGE_KEY = 'fgo_user_team_document_v1';

const GRAND_DUEL_CLASSES = [
  'Saber',
  'Archer',
  'Lancer',
  'Rider',
  'Caster',
  'Assassin',
  'Berserker',
  'Extra I',
  'Extra II',
  'Extra I & II',
] as const;

type GrandDuelClass = (typeof GRAND_DUEL_CLASSES)[number];

type ActiveModalType =
  | null
  | 'master-config'
  | 'add-servant'
  | 'fix-ce'
  | 'servant-pool'
  | 'ce-pool'
  | 'change-order';

// Mapeia os 6 índices visuais para as chaves exatas do documento do time
const SLOT_KEYS: ServantSlotKey[] = [
  'sSlot1',
  'sSlot2',
  'sSlot3',
  'sSlot4',
  'sSlot5',
  'sSlot6',
];

function createEmptyTeamDocument(): UserTeamDocument {
  return {
    sSlot1: { char: null },
    sSlot2: { char: null },
    sSlot3: { char: 'Support' },
    sSlot4: { char: null },
    sSlot5: { char: null },
    sSlot6: { char: null },
    ceSlot1: [],
    ceSlot2: [],
    ceSlot3: [],
    ceSlot4: [],
    ceSlot5: [],
    ceSlotG: [],
  };
}

export function App() {
  const [activeTab, setActiveTab] = useState<'event' | 'grand-duel'>('event');
  const [isEventBonusActive, setIsEventBonusActive] = useState<boolean>(false);
  const [eventServer, setEventServer] = useState<'JP' | 'NA'>('JP');
  const [selectedClass, setSelectedClass] = useState<GrandDuelClass>('Saber');
  const [grandSlotIndex, setGrandSlotIndex] = useState<number>(0);

  // Lista de personagens vinda do Supabase via Railway
  const [characters, setCharacters] = useState<CharacterFromDB[]>([]);
  const [isLoadingCharacters, setIsLoadingCharacters] = useState<boolean>(true);

  // Documento/Ficha individual do usuário salvo no navegador (localStorage)
  const [teamDoc, setTeamDoc] = useState<UserTeamDocument>(() => {
    try {
      const saved = localStorage.getItem(TEAM_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as UserTeamDocument;
        parsed.sSlot3 = { char: 'Support' }; // Garante Support fixo no sSlot3
        return parsed;
      }
    } catch {
      // Se falhar a leitura, cria ficha limpa
    }
    return createEmptyTeamDocument();
  });

  const [activeModal, setActiveModal] = useState<ActiveModalType>(null);
  const [targetSlotKey, setTargetSlotKey] = useState<ServantSlotKey | null>(null);

  // Persiste o documento do time no navegador sempre que for editado
  useEffect(() => {
    localStorage.setItem(TEAM_STORAGE_KEY, JSON.stringify(teamDoc));
  }, [teamDoc]);

  // Carrega os personagens do Supabase via Backend
  useEffect(() => {
    async function loadCharacters() {
      try {
        setIsLoadingCharacters(true);
        const res = await fetch(`${API_BASE_URL}/api/characters`);
        if (!res.ok) throw new Error('Erro ao buscar characters');
        const data: CharacterFromDB[] = await res.json();
        setCharacters(data);
      } catch (err) {
        console.error('Erro ao conectar com Railway:', err);
      } finally {
        setIsLoadingCharacters(false);
      }
    }
    loadCharacters();
  }, []);

  // IDs dos personagens já presentes na ficha do usuário (para impedir duplicatas)
  const usedCharacterIds = (['sSlot1', 'sSlot2', 'sSlot4', 'sSlot5', 'sSlot6'] as const)
    .map((key) => teamDoc[key].char?.id)
    .filter((id): id is string => Boolean(id));

  // Soma o custo total dos personagens atualmente na ficha
  const totalCost = usedCharacterIds.reduce((sum, charId) => {
    const found = characters.find((c) => c.id === charId);
    return sum + (found?.cost ?? 0);
  }, 0);

  // Abre o modal Add Servant apontando para o slot clicado (ex: sSlot1)
  const handleOpenAddServant = (slotKey: ServantSlotKey) => {
    if (slotKey === 'sSlot3') return;
    setTargetSlotKey(slotKey);
    setActiveModal('add-servant');
  };

  // Edita a ficha do usuário colocando o personagem escolhido no slot exato
  const handleSelectCharacter = (character: CharacterFromDB) => {
    if (!targetSlotKey || targetSlotKey === 'sSlot3') return;

    setTeamDoc((prev) => ({
      ...prev,
      [targetSlotKey]: {
        char: {
          name: character.name,
          id: character.id,
          class: character.class,
          form: '1', // Padrão inicial: Ascension 1 (editável no card)
          traits: character.traits,
        },
      },
    }));
  };

  // Altera o campo "form" (Ascension 1, 2, 3 ou Costume) do personagem no slot
  const handleChangeForm = (slotKey: Exclude<ServantSlotKey, 'sSlot3'>, form: CharacterForm) => {
    setTeamDoc((prev) => {
      const currentChar = prev[slotKey].char;
      if (!currentChar) return prev;
      return {
        ...prev,
        [slotKey]: {
          char: {
            ...currentChar,
            form,
          },
        },
      };
    });
  };

  // Remove o personagem de um slot específico
  const handleRemoveCharacter = (slotKey: Exclude<ServantSlotKey, 'sSlot3'>) => {
    setTeamDoc((prev) => ({
      ...prev,
      [slotKey]: { char: null },
    }));
  };

  // Empty All limpa toda a ficha (mantendo sSlot3 como Support)
  const handleEmptyAll = () => {
    setTeamDoc(createEmptyTeamDocument());
  };

  return (
    <div className="min-h-screen bg-gray-200 p-4 md:p-8 text-gray-800 font-sans">
      <div className="max-w-6xl mx-auto">
        
        {/* Título Principal */}
        <h1 className="text-2xl md:text-3xl font-semibold text-gray-900 mb-6">
          FGO Bond Point Optimizer
        </h1>

        {/* Área Principal + Card Lateral "How it Work" */}
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          
          {/* Coluna Esquerda: Abas + Painel Principal */}
          <div className="w-full lg:flex-1">
            
            {/* Abas: Event e Grand Duel */}
            <div className="flex gap-1">
              <button
                onClick={() => setActiveTab('event')}
                className={`px-6 py-2.5 rounded-t-xl font-medium text-sm transition-colors cursor-pointer ${
                  activeTab === 'event'
                    ? 'bg-white text-gray-900'
                    : 'bg-gray-500 text-white hover:bg-gray-600'
                }`}
              >
                Event
              </button>
              <button
                onClick={() => setActiveTab('grand-duel')}
                className={`px-6 py-2.5 rounded-t-xl font-medium text-sm transition-colors cursor-pointer ${
                  activeTab === 'grand-duel'
                    ? 'bg-white text-gray-900'
                    : 'bg-gray-500 text-white hover:bg-gray-600'
                }`}
              >
                Grand Duel
              </button>
            </div>

            {/* Container Branco Principal */}
            <div className="bg-white rounded-2xl rounded-tl-none p-5 md:p-6">
              
              {/* Barra Superior de Configurações */}
              <div className="flex flex-wrap justify-between items-start gap-3 mb-5">
                
                {/* Lado Esquerdo: muda conforme a aba ativa */}
                {activeTab === 'event' ? (
                  <div className="flex flex-col items-start gap-2">
                    <button
                      onClick={() => setIsEventBonusActive((prev) => !prev)}
                      className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full border-2 border-blue-600 font-medium text-sm transition-colors cursor-pointer ${
                        isEventBonusActive
                          ? 'bg-blue-600 text-white'
                          : 'bg-white text-blue-700 hover:bg-blue-50'
                      }`}
                    >
                      <Sparkles className="w-4 h-4" />
                      Event Bonus
                    </button>

                    {isEventBonusActive && (
                      <div className="flex items-center gap-2">
                        {(['JP', 'NA'] as const).map((server) => {
                          const isSelected = eventServer === server;
                          return (
                            <button
                              key={server}
                              onClick={() => setEventServer(server)}
                              className={`px-4 py-1 rounded-full border-2 border-blue-600 text-xs font-semibold transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-blue-600 text-white'
                                  : 'bg-white text-blue-700 hover:bg-blue-50'
                              }`}
                            >
                              {server}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {GRAND_DUEL_CLASSES.map((cls) => {
                      const isSelected = selectedClass === cls;
                      return (
                        <button
                          key={cls}
                          onClick={() => setSelectedClass(cls)}
                          className={`px-3 py-1 rounded-full border text-xs font-medium transition-colors cursor-pointer text-center whitespace-nowrap ${
                            isSelected
                              ? 'bg-red-600 border-red-600 text-white shadow-xs'
                              : 'bg-white border-red-500 text-red-600 hover:bg-red-50'
                          }`}
                        >
                          {cls}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Lado Direito: Master Config */}
                <button
                  onClick={() => setActiveModal('master-config')}
                  className="flex items-center gap-1.5 px-4 py-1.5 rounded-full border-2 border-gray-800 text-gray-800 font-medium text-sm hover:bg-gray-100 transition-colors cursor-pointer shrink-0"
                >
                  <Settings className="w-4 h-4" />
                  Master Config
                </button>
              </div>

              {/* Quadro do Time (Party Box) */}
              <div className="border-2 border-gray-800 rounded-2xl p-4 md:p-5 mb-6">
                
                {/* Botões Change Order e Empty All */}
                <div className="flex justify-end gap-2 mb-4">
                  <button
                    onClick={() => setActiveModal('change-order')}
                    className="flex items-center gap-1.5 px-3 py-1 rounded-full border border-gray-800 text-xs font-medium hover:bg-gray-100 transition-colors cursor-pointer"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    Change Order
                  </button>
                  <button
                    onClick={handleEmptyAll}
                    className="flex items-center gap-1.5 px-3 py-1 rounded-full border border-gray-800 text-xs font-medium hover:bg-red-50 hover:border-red-600 hover:text-red-600 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Empty All
                  </button>
                </div>

                {/* Grid Superior dos 6 Slots */}
                <div className="grid grid-cols-3 md:grid-cols-6 gap-3 items-stretch">
                  {SLOT_KEYS.map((slotKey, slotIndex) => {
                    const isSupport = slotKey === 'sSlot3';
                    const isGrandSlot = activeTab === 'grand-duel' && grandSlotIndex === slotIndex;

                    if (isSupport) {
                      return (
                        <div
                          key={slotKey}
                          className="flex flex-col gap-2 md:border-r-2 md:border-gray-400 md:pr-3"
                        >
                          {activeTab === 'grand-duel' && <div className="h-4 mb-0.5" />}

                          <div className="w-full flex-1 rounded-xl border-2 border-gray-800 bg-slate-50 flex flex-col items-center justify-center p-2 text-center">
                            <span className="text-xs font-medium text-gray-500">
                              Support Slot
                            </span>
                          </div>
                        </div>
                      );
                    }

                    const slotData = teamDoc[slotKey].char;

                    return (
                      <div key={slotKey} className="flex flex-col gap-2">
                        {/* Switch vermelho acima do slot (apenas no modo Grand Duel) */}
                        {activeTab === 'grand-duel' && (
                          <div className="flex justify-center mb-0.5">
                            <button
                              type="button"
                              role="switch"
                              aria-checked={isGrandSlot}
                              aria-label={`Marcar ${slotKey} como Grand Servant`}
                              onClick={() => setGrandSlotIndex(slotIndex)}
                              className={`w-9 h-4 rounded-full border border-red-600 p-0.5 flex items-center transition-colors cursor-pointer ${
                                isGrandSlot ? 'bg-red-600' : 'bg-white'
                              }`}
                            >
                              <span
                                className={`w-3.5 h-2.5 rounded-full transition-transform ${
                                  isGrandSlot
                                    ? 'translate-x-4 bg-white'
                                    : 'translate-x-0 bg-white border border-red-500'
                                }`}
                              />
                            </button>
                          </div>
                        )}

                        {/* Quadradinho do Servant (vazio ou preenchido na ficha) */}
                        {slotData ? (
                          <div className="w-full aspect-[4/5] rounded-xl border-2 border-blue-700 bg-blue-50/60 p-2 flex flex-col justify-between relative">
                            <button
                              type="button"
                              onClick={() => handleRemoveCharacter(slotKey)}
                              title="Remover personagem"
                              className="absolute top-1.5 right-1.5 p-0.5 rounded-full bg-white border border-gray-300 text-gray-500 hover:text-red-600 hover:border-red-500 transition-colors cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleOpenAddServant(slotKey)}
                              className="text-left pr-5 cursor-pointer group"
                            >
                              <span className="block text-[10px] font-semibold uppercase text-blue-700">
                                {slotData.class}
                              </span>
                              <span className="block text-xs font-bold text-gray-900 leading-snug mt-0.5 group-hover:text-blue-700 line-clamp-2">
                                {slotData.name}
                              </span>
                            </button>

                            {/* Seletor do campo "form" (Ascension 1, 2, 3 ou Costume) */}
                            <select
                              value={slotData.form}
                              onChange={(e) =>
                                handleChangeForm(slotKey, e.target.value as CharacterForm)
                              }
                              aria-label="Selecionar Ascension ou Costume"
                              className="w-full text-[10px] bg-white border border-gray-400 rounded-md px-1 py-0.5 text-gray-800 focus:outline-none focus:border-blue-600 cursor-pointer"
                            >
                              <option value="1">Ascension 1</option>
                              <option value="2">Ascension 2</option>
                              <option value="3">Ascension 3</option>
                              <option value="costume">Costume</option>
                            </select>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleOpenAddServant(slotKey)}
                            className="w-full aspect-[4/5] rounded-xl border-2 border-gray-800 p-1.5 flex flex-col items-center justify-center hover:bg-gray-50 transition-colors cursor-pointer group"
                          >
                            <div className="w-full h-full rounded-lg border-2 border-dashed border-gray-400 group-hover:border-blue-500 flex flex-col items-center justify-center p-1">
                              <div className="w-7 h-7 rounded-full border-2 border-gray-500 group-hover:border-blue-600 flex items-center justify-center text-gray-500 group-hover:text-blue-600 mb-1">
                                <Plus className="w-4 h-4" />
                              </div>
                              <span className="text-[11px] text-gray-500 text-center leading-tight">
                                Add a Servant
                              </span>
                            </div>
                          </button>
                        )}

                        {/* Quadradinho da Fixed CE Principal */}
                        <button
                          onClick={() => setActiveModal('fix-ce')}
                          className="w-full py-2 px-1.5 rounded-xl border-2 border-gray-800 flex flex-col items-center justify-center hover:bg-gray-50 transition-colors cursor-pointer group"
                        >
                          <div className="w-full rounded-lg border-2 border-dashed border-gray-400 group-hover:border-blue-500 flex flex-col items-center justify-center py-1.5 px-1">
                            <div className="w-6 h-6 rounded-full border-2 border-gray-500 group-hover:border-blue-600 flex items-center justify-center text-gray-500 group-hover:text-blue-600 mb-1">
                              <Plus className="w-3.5 h-3.5" />
                            </div>
                            <span className="text-[10px] text-gray-500 text-center leading-tight">
                              Add fixed CE
                            </span>
                          </div>
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Linha Extra no Grand Duel: Segundo Quadradinho de Fixed CE */}
                {activeTab === 'grand-duel' && (
                  <div className="grid grid-cols-3 md:grid-cols-6 gap-3 mt-2">
                    {SLOT_KEYS.map((slotKey, slotIndex) => {
                      const isSupport = slotKey === 'sSlot3';
                      const isGrandSlot = grandSlotIndex === slotIndex;

                      if (!isGrandSlot) {
                        return (
                          <div
                            key={slotKey}
                            className={isSupport ? 'md:pr-3' : ''}
                          />
                        );
                      }

                      return (
                        <button
                          key={slotKey}
                          onClick={() => setActiveModal('fix-ce')}
                          className="w-full py-2 px-1.5 rounded-xl border-2 border-gray-800 flex flex-col items-center justify-center hover:bg-gray-50 transition-colors cursor-pointer group"
                        >
                          <div className="w-full rounded-lg border-2 border-dashed border-gray-400 group-hover:border-blue-500 flex flex-col items-center justify-center py-1.5 px-1">
                            <div className="w-6 h-6 rounded-full border-2 border-gray-500 group-hover:border-blue-600 flex items-center justify-center text-gray-500 group-hover:text-blue-600 mb-1">
                              <Plus className="w-3.5 h-3.5" />
                            </div>
                            <span className="text-[10px] text-gray-500 text-center leading-tight">
                              Add fixed CE
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Rodapé do Quadro do Time: Total Cost */}
                <div className="mt-4 text-right">
                  <span className="text-sm font-semibold text-gray-800">
                    Total Cost: {totalCost}/118
                  </span>
                </div>
              </div>

              {/* Cards Inferiores: Edit Servant Pool e Edit CE Pool */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                
                <div className="border-2 border-gray-800 rounded-2xl p-4 flex flex-col justify-between">
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900">
                      Edit Servant Pool
                    </h2>
                    <p className="text-xs text-gray-600 mt-1">
                      Choose who can fill empty slots.
                      <br />
                      Default all Servants.
                    </p>
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-gray-400">
                    <button
                      onClick={() => setActiveModal('servant-pool')}
                      className="flex items-center gap-2 text-sm font-semibold text-gray-900 hover:text-blue-600 transition-colors cursor-pointer"
                    >
                      <Plus className="w-5 h-5 stroke-[2.5]" />
                      Manage Pool
                    </button>
                  </div>
                </div>

                <div className="border-2 border-gray-800 rounded-2xl p-4 flex flex-col justify-between">
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900">
                      Edit CE Pool
                    </h2>
                    <p className="text-xs text-gray-600 mt-1">
                      Choose who can fill empty slots.
                      <br />
                      Default all CEs.
                    </p>
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-gray-400">
                    <button
                      onClick={() => setActiveModal('ce-pool')}
                      className="flex items-center gap-2 text-sm font-semibold text-gray-900 hover:text-blue-600 transition-colors cursor-pointer"
                    >
                      <Plus className="w-5 h-5 stroke-[2.5]" />
                      Manage Pool
                    </button>
                  </div>
                </div>

              </div>

              {/* Botão Principal: Calculate */}
              <button
                onClick={() => alert('Aqui rodará o cálculo de otimização!')}
                className="w-full md:w-72 py-3 px-6 bg-blue-700 hover:bg-blue-800 text-white font-semibold text-lg rounded-xl shadow-sm transition-colors cursor-pointer"
              >
                Calculate
              </button>

            </div>
          </div>

          {/* Coluna Direita: Box "How it Work" */}
          <aside className="w-full lg:w-64 bg-white border-2 border-gray-800 rounded-2xl p-5 lg:mt-11 shrink-0">
            <h2 className="text-xl font-semibold text-gray-900 mb-3">
              How it Work
            </h2>
            <p className="text-xs text-gray-600 leading-relaxed">
              Texto longo pra cacete que eu vou escrever apenas lá no final do projeto que vai explicar tintim por tintim exatamente o que cada espaço na página funciona para que e como mexer e blablablabla.
            </p>
          </aside>

        </div>
      </div>

      {/* Renderização dos 6 Modais */}
      <MasterConfigModal
        isOpen={activeModal === 'master-config'}
        onClose={() => setActiveModal(null)}
      />
      <AddServantModal
        isOpen={activeModal === 'add-servant'}
        onClose={() => setActiveModal(null)}
        characters={characters}
        isLoading={isLoadingCharacters}
        usedCharacterIds={usedCharacterIds}
        targetSlotKey={targetSlotKey}
        onSelectCharacter={handleSelectCharacter}
      />
      <FixCEModal
        isOpen={activeModal === 'fix-ce'}
        onClose={() => setActiveModal(null)}
      />
      <ServantPoolModal
        isOpen={activeModal === 'servant-pool'}
        onClose={() => setActiveModal(null)}
      />
      <CEPoolModal
        isOpen={activeModal === 'ce-pool'}
        onClose={() => setActiveModal(null)}
      />
      <ChangeOrderModal
        isOpen={activeModal === 'change-order'}
        onClose={() => setActiveModal(null)}
      />
    </div>
  );
}

export default App;
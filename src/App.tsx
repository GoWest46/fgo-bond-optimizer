import { useState, useEffect } from 'react';
import { Plus, ArrowLeftRight, Trash2, Settings, X, Lock } from 'lucide-react';
import {
  MasterConfigModal,
  AddServantModal,
  FixCEModal,
  ServantPoolModal,
  CEPoolModal,
  ChangeOrderModal,
} from './components/modals';
import { getCharacterFormGroups, getCharacterFaceUrl } from './utils/characterForms';
import { getLinkedServantIds } from './utils/servantLinks';
import type {
  CharacterFromDB,
  CraftEssenceFromDB,
  FormOptionGroup,
  ServantSlotKey,
  CESlotKey,
  UserTeamDocument,
} from './types/fgo';
import { recommendCEsForTeam, type RecommendedCE } from './utils/ceOptimizer';
import {
  findServantCombos,
  type ServantComboResult,
} from './utils/servantComboOptimizer';
import { ServantComboModal } from './components/modals/ServantComboModal';

// Domínio público do backend no Railway (sem barra no final)
const API_BASE_URL = 'https://fgo-bond-optimizer-api-production.up.railway.app';

const TEAM_STORAGE_KEY = 'fgo_user_team_document_v1';
const ORDER_STORAGE_KEY = 'fgo_user_slot_order_v1';
const BANNED_SERVANTS_STORAGE_KEY = 'fgo_user_banned_servants_v1';
const BANNED_CES_STORAGE_KEY = 'fgo_user_banned_ces_v1';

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

const DEFAULT_SLOT_ORDER: ServantSlotKey[] = [
  'sSlot1',
  'sSlot2',
  'sSlot3',
  'sSlot4',
  'sSlot5',
  'sSlot6',
];

const PLAYER_SERVANT_SLOTS: Exclude<ServantSlotKey, 'sSlot3'>[] = [
  'sSlot1',
  'sSlot2',
  'sSlot4',
  'sSlot5',
  'sSlot6',
];

const SERVANT_TO_CE_SLOT: Record<Exclude<ServantSlotKey, 'sSlot3'>, CESlotKey> = {
  sSlot1: 'ceSlot1',
  sSlot2: 'ceSlot2',
  sSlot4: 'ceSlot3',
  sSlot5: 'ceSlot4',
  sSlot6: 'ceSlot5',
};

const ALL_CE_SLOT_KEYS: CESlotKey[] = [
  'ceSlot1',
  'ceSlot2',
  'ceSlot3',
  'ceSlot4',
  'ceSlot5',
  'ceSlotG',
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

  // Listas vindas do Supabase via Railway
  const [characters, setCharacters] = useState<CharacterFromDB[]>([]);
  const [isLoadingCharacters, setIsLoadingCharacters] = useState<boolean>(true);
  const [craftEssences, setCraftEssences] = useState<CraftEssenceFromDB[]>([]);
  const [isLoadingCEs, setIsLoadingCEs] = useState<boolean>(true);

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

  // Ordem visual das 6 colunas
  const [slotOrder, setSlotOrder] = useState<ServantSlotKey[]>(() => {
    try {
      const savedOrder = localStorage.getItem(ORDER_STORAGE_KEY);
      if (savedOrder) {
        const parsed = JSON.parse(savedOrder) as ServantSlotKey[];
        if (Array.isArray(parsed) && parsed.length === 6) return parsed;
      }
    } catch {
      // Fallback para ordem padrão
    }
    return DEFAULT_SLOT_ORDER;
  });

  // Ban-list universal de Servants desmarcados na Servant Pool (lista de IDs)
  const [bannedCharacterIds, setBannedCharacterIds] = useState<string[]>(() => {
    try {
      const savedBanned = localStorage.getItem(BANNED_SERVANTS_STORAGE_KEY);
      if (savedBanned) {
        const parsed = JSON.parse(savedBanned);
        if (Array.isArray(parsed)) return parsed.map(String);
      }
    } catch {
      // Fallback para lista vazia (todos permitidos)
    }
    return [];
  });

  // Ban-list universal de CEs desmarcadas na CE Pool (lista de IDs)
  const [bannedCEIds, setBannedCEIds] = useState<string[]>(() => {
    try {
      const savedBanned = localStorage.getItem(BANNED_CES_STORAGE_KEY);
      if (savedBanned) {
        const parsed = JSON.parse(savedBanned);
        if (Array.isArray(parsed)) return parsed.map(String);
      }
    } catch {
      // Fallback para lista vazia (todas permitidas)
    }
    return [];
  });

  const [activeModal, setActiveModal] = useState<ActiveModalType>(null);
  const [targetSlotKey, setTargetSlotKey] = useState<ServantSlotKey | null>(null);
  const [targetCESlotKey, setTargetCESlotKey] = useState<CESlotKey | null>(null);
  const [recommendations, setRecommendations] = useState<RecommendedCE[] | null>(null);
  const [servantCombos, setServantCombos] = useState<ServantComboResult[] | null>(null);
  const [selectedCombo, setSelectedCombo] = useState<ServantComboResult | null>(null);

  // Persiste ficha, ordem e ban-list no navegador
  useEffect(() => {
    localStorage.setItem(TEAM_STORAGE_KEY, JSON.stringify(teamDoc));
  }, [teamDoc]);

  useEffect(() => {
    localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(slotOrder));
  }, [slotOrder]);

  useEffect(() => {
    localStorage.setItem(BANNED_SERVANTS_STORAGE_KEY, JSON.stringify(bannedCharacterIds));
  }, [bannedCharacterIds]);

  useEffect(() => {
    localStorage.setItem(BANNED_CES_STORAGE_KEY, JSON.stringify(bannedCEIds));
  }, [bannedCEIds]);

  // Carrega os personagens e Craft Essences do Supabase via Backend
  useEffect(() => {
    async function loadCatalogs() {
      try {
        setIsLoadingCharacters(true);
        const charRes = await fetch(`${API_BASE_URL}/api/characters`);
        if (charRes.ok) {
          const charData: CharacterFromDB[] = await charRes.json();
          setCharacters(charData);
        }
      } catch (err) {
        console.error('Erro ao buscar characters:', err);
      } finally {
        setIsLoadingCharacters(false);
      }

      try {
        setIsLoadingCEs(true);
        const ceRes = await fetch(`${API_BASE_URL}/api/ces`);
        if (ceRes.ok) {
          const ceData: CraftEssenceFromDB[] = await ceRes.json();
          setCraftEssences(ceData);
        }
      } catch (err) {
        console.error('Erro ao buscar craft essences:', err);
      } finally {
        setIsLoadingCEs(false);
      }
    }
    loadCatalogs();
  }, []);

  // Personagens permitidos (exclui os IDs na ban-list)
  const availableCharacters = characters.filter(
    (char) => !bannedCharacterIds.includes(char.id)
  );

  useEffect(() => {
    setRecommendations(null);
    setServantCombos(null);
    setSelectedCombo(null);
  }, [teamDoc, slotOrder, bannedCharacterIds, bannedCEIds]);

  // IDs dos personagens já presentes na ficha do usuário (para impedir duplicatas)
  const usedCharacterIds = PLAYER_SERVANT_SLOTS.map((key) => teamDoc[key].char?.id).filter(
    (id): id is string => Boolean(id)
  );

  // IDs das CEs já fixadas na ficha do usuário (ignorando 'locked')
  const usedCEIds = ALL_CE_SLOT_KEYS.map((key) => teamDoc[key][0])
    .filter((val): val is string | number => val !== undefined && val !== 'locked')
    .map((val) => String(val));

  // Soma o custo total dos personagens + CEs atualmente na ficha
  const servantsCost = usedCharacterIds.reduce((sum, charId) => {
    const found = characters.find((c) => c.id === charId);
    return sum + (found?.cost ?? 0);
  }, 0);

  const cesCost = usedCEIds.reduce((sum, ceId) => {
    const found = craftEssences.find((ce) => String(ce.id) === ceId);
    return sum + (typeof found?.cost === 'number' ? found.cost : 0);
  }, 0);

  const totalCost = servantsCost + cesCost;

  // Liga/Desliga um Servant (e eventuais IDs conectados, como François/Francesca) na Servant Pool
  const handleToggleCharacterBan = (characterId: string) => {
    const linkedIds = getLinkedServantIds(characterId);
    const isCurrentlyBanned = bannedCharacterIds.includes(characterId);

    if (isCurrentlyBanned) {
      // Reabilita o personagem e todos os vinculados
      setBannedCharacterIds((prev) => prev.filter((id) => !linkedIds.includes(id)));
    } else {
      // Adiciona na ban-list e remove imediatamente de qualquer slot do time
      setBannedCharacterIds((prev) => Array.from(new Set([...prev, ...linkedIds])));

      setTeamDoc((prev) => {
        let changed = false;
        const next = { ...prev };

        for (const slotKey of PLAYER_SERVANT_SLOTS) {
          const slotChar = next[slotKey].char;
          if (slotChar && linkedIds.includes(slotChar.id)) {
            next[slotKey] = { char: null };
            changed = true;
          }
        }

        return changed ? next : prev;
      });
    }
  };

  const handleToggleCEBan = (ceId: string) => {
    const isCurrentlyBanned = bannedCEIds.includes(ceId);

    if (isCurrentlyBanned) {
      setBannedCEIds((prev) => prev.filter((id) => id !== ceId));
    } else {
      setBannedCEIds((prev) => Array.from(new Set([...prev, ceId])));

      setTeamDoc((prev) => {
        let changed = false;
        const next = { ...prev };

        for (const ceSlotKey of ALL_CE_SLOT_KEYS) {
          const entry = next[ceSlotKey][0];
          if (entry !== undefined && entry !== 'locked' && String(entry) === ceId) {
            next[ceSlotKey] = [];
            changed = true;
          }
        }

        return changed ? next : prev;
      });
    }
  };

  // Troca duas colunas vizinhas no Change Order e atualiza a ficha do usuário imediatamente
  const handleSwapAdjacentSlots = (indexA: number, indexB: number) => {
    const keyA = slotOrder[indexA];
    const keyB = slotOrder[indexB];
    if (!keyA || !keyB) return;

    setGrandSlotIndex((prevGrand) => {
      if (prevGrand === indexA) return indexB;
      if (prevGrand === indexB) return indexA;
      return prevGrand;
    });

    if (keyA !== 'sSlot3' && keyB !== 'sSlot3') {
      const ceA = SERVANT_TO_CE_SLOT[keyA];
      const ceB = SERVANT_TO_CE_SLOT[keyB];

      setTeamDoc((prev) => ({
        ...prev,
        [keyA]: { char: prev[keyB].char },
        [keyB]: { char: prev[keyA].char },
        [ceA]: prev[ceB],
        [ceB]: prev[ceA],
      }));
      return;
    }

    const nextOrder = [...slotOrder];
    [nextOrder[indexA], nextOrder[indexB]] = [nextOrder[indexB], nextOrder[indexA]];

    const oldPlayerKeysInOrder = slotOrder.filter(
      (k): k is Exclude<ServantSlotKey, 'sSlot3'> => k !== 'sSlot3'
    );
    const snapshot = oldPlayerKeysInOrder.map((k) => ({
      char: teamDoc[k].char,
      ce: teamDoc[SERVANT_TO_CE_SLOT[k]],
    }));

    const canonicalOrder: ServantSlotKey[] = [];
    let playerIdx = 0;

    for (const k of nextOrder) {
      if (k === 'sSlot3') {
        canonicalOrder.push('sSlot3');
      } else {
        canonicalOrder.push(PLAYER_SERVANT_SLOTS[playerIdx]);
        playerIdx += 1;
      }
    }

    setSlotOrder(canonicalOrder);
    setTeamDoc((prev) => {
      const updated = { ...prev, sSlot3: { char: 'Support' as const } };
      PLAYER_SERVANT_SLOTS.forEach((targetKey, idx) => {
        updated[targetKey] = { char: snapshot[idx].char };
        updated[SERVANT_TO_CE_SLOT[targetKey]] = snapshot[idx].ce;
      });
      return updated;
    });
  };

  // Abre o modal Add Servant apontando para o slot clicado
  const handleOpenAddServant = (slotKey: ServantSlotKey) => {
    if (slotKey === 'sSlot3') return;
    setTargetSlotKey(slotKey);
    setActiveModal('add-servant');
  };

  // Abre o modal Add CE apontando para o slot de CE clicado
  const handleOpenFixCE = (ceSlotKey: CESlotKey) => {
    setTargetCESlotKey(ceSlotKey);
    setActiveModal('fix-ce');
  };

  // Edita a ficha do usuário colocando o personagem escolhido com a forma padrão (menor valor)
  const handleSelectCharacter = (character: CharacterFromDB) => {
    if (!targetSlotKey || targetSlotKey === 'sSlot3') return;

    const formGroups = getCharacterFormGroups(character);
    const defaultGroup = formGroups[0];

    setTeamDoc((prev) => ({
      ...prev,
      [targetSlotKey]: {
        char: {
          name: character.name,
          id: character.id,
          class: character.class,
          form: defaultGroup.formValue,
          traits: defaultGroup.activeTraits,
        },
      },
    }));
  };

  // Seleciona uma CE para o slot de CE alvo
  const handleSelectCE = (ce: CraftEssenceFromDB) => {
    if (!targetCESlotKey) return;
    setTeamDoc((prev) => ({
      ...prev,
      [targetCESlotKey]: [ce.id],
    }));
  };

  // Trava o slot de CE alvo salvando ['locked'] na ficha do usuário
  const handleLockCESlot = () => {
    if (!targetCESlotKey) return;
    setTeamDoc((prev) => ({
      ...prev,
      [targetCESlotKey]: ['locked'],
    }));
  };

  // Limpa/destrava um slot de CE específico voltando para []
  const handleClearCESlot = (ceSlotKey: CESlotKey) => {
    setTeamDoc((prev) => ({
      ...prev,
      [ceSlotKey]: [],
    }));
  };

  // Alterna o switch exclusivo de forma e atualiza form + traits automaticamente na ficha
  const handleSelectFormGroup = (
    slotKey: Exclude<ServantSlotKey, 'sSlot3'>,
    group: FormOptionGroup
  ) => {
    setTeamDoc((prev) => {
      const currentChar = prev[slotKey].char;
      if (!currentChar) return prev;
      if (currentChar.form === group.formValue) return prev;

      return {
        ...prev,
        [slotKey]: {
          char: {
            ...currentChar,
            form: group.formValue,
            traits: group.activeTraits,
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

  // Empty All limpa toda a ficha e restaura a ordem padrão
  const handleEmptyAll = () => {
    setTeamDoc(createEmptyTeamDocument());
    setSlotOrder(DEFAULT_SLOT_ORDER);
  };

  const handleCalculate = () => {
    const result = recommendCEsForTeam({
      craftEssences,
      teamDoc,
      usedCEIds,
      bannedCEIds,
    });
    setRecommendations(result);

    const combos = findServantCombos({
      craftEssences,
      recommendedCEs: result,
      availableCharacters,
      usedCharacterIds,
      teamDoc,
    });
    setServantCombos(combos);
  };

  // Renderiza o quadradinho de CE (vazio, travado como 'Locked', ou preenchido com a Craft)
  const renderCESlotBox = (ceSlotKey: CESlotKey) => {
    const slotValue = teamDoc[ceSlotKey];
    const entry = slotValue[0];

    if (entry === 'locked') {
      return (
        <div className="w-full rounded-xl border-2 border-gray-700 bg-gray-100 p-2 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] font-semibold uppercase text-gray-600 truncate">
              Status
            </span>
            <button
              type="button"
              onClick={() => handleClearCESlot(ceSlotKey)}
              title="Destravar slot"
              className="p-0.5 rounded-full bg-white border border-gray-300 text-gray-500 hover:text-red-600 hover:border-red-500 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-3 h-3" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleOpenFixCE(ceSlotKey)}
            title="Clique para alterar ou escolher uma CE"
            className="mt-1.5 w-full py-2 flex flex-col items-center justify-center gap-1 text-gray-700 hover:text-blue-700 cursor-pointer"
          >
            <Lock className="w-5 h-5" />
            <span className="text-xs font-bold">Locked</span>
          </button>
        </div>
      );
    }

    if (entry !== undefined) {
      const ceIdStr = String(entry);
      const ceInfo = craftEssences.find((ce) => String(ce.id) === ceIdStr);
      const ceName = ceInfo?.name ?? `CE #${ceIdStr}`;

      return (
        <div className="w-full rounded-xl border-2 border-blue-700 bg-blue-50/60 p-2 flex flex-col justify-start">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] font-semibold uppercase text-blue-700 truncate">
              Fixed CE
            </span>
            <button
              type="button"
              onClick={() => handleClearCESlot(ceSlotKey)}
              title="Remover CE"
              className="p-0.5 rounded-full bg-white border border-gray-300 text-gray-500 hover:text-red-600 hover:border-red-500 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-3 h-3" />
            </button>
          </div>

          <span
            title={ceName}
            className="block w-full text-[11px] font-bold text-gray-900 leading-snug mt-0.5 truncate"
          >
            {ceName}
          </span>

          <button
            type="button"
            onClick={() => handleOpenFixCE(ceSlotKey)}
            title="Clique para alterar a Craft Essence"
            className="mt-1.5 w-full cursor-pointer group"
          >
            <img
              src={`https://static.atlasacademy.io/JP/EquipFaces/f_${ceIdStr}0.png`}
              alt={ceName}
              className="w-full aspect-[128/60] rounded-lg object-cover border-2 border-blue-300 group-hover:border-blue-600 transition-all bg-white shadow-xs"
            />
          </button>
        </div>
      );
    }

    return (
      <button
        type="button"
        onClick={() => handleOpenFixCE(ceSlotKey)}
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
               <div />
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

                {/* Linha 1: Grid dos 6 Slots de Servants */}
                <div className="grid grid-cols-3 md:grid-cols-6 gap-3 items-stretch">
                  {slotOrder.map((slotKey, slotIndex) => {
                    const isSupport = slotKey === 'sSlot3';
                    const isFrontlineEnd = slotIndex === 2;
                    const isGrandSlot = activeTab === 'grand-duel' && grandSlotIndex === slotIndex;

                    if (isSupport) {
                      return (
                        <div
                          key={slotKey}
                          className={`flex flex-col gap-2 ${
                            isFrontlineEnd ? 'md:border-r-2 md:border-gray-400 md:pr-3' : ''
                          }`}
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
                    const dbCharacter = slotData
                      ? characters.find((c) => c.id === slotData.id)
                      : undefined;
                    const formGroups = dbCharacter ? getCharacterFormGroups(dbCharacter) : [];

                    return (
                      <div
                        key={slotKey}
                        className={`flex flex-col gap-2 ${
                          isFrontlineEnd ? 'md:border-r-2 md:border-gray-400 md:pr-3' : ''
                        }`}
                      >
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
                          <div className="w-full flex-1 min-h-[145px] rounded-xl border-2 border-blue-700 bg-blue-50/60 p-2 flex flex-col justify-start">
                            {/* Linha 1: Classe à esquerda e botão X à direita */}
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[10px] font-semibold uppercase text-blue-700 truncate">
                                {slotData.class}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleRemoveCharacter(slotKey)}
                                title="Remover personagem"
                                className="p-0.5 rounded-full bg-white border border-gray-300 text-gray-500 hover:text-red-600 hover:border-red-500 transition-colors cursor-pointer shrink-0"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            {/* Linha 2: Nome abaixo da reta do botão X, usando 100% da largura */}
                            <span
                              title={slotData.name}
                              className="block w-full text-xs font-bold text-gray-900 leading-snug mt-0.5 truncate"
                            >
                              {slotData.name}
                            </span>

                            {/* Linha 3: Imagem maior preenchendo a largura até perto da borda */}
                            <button
                              type="button"
                              onClick={() => handleOpenAddServant(slotKey)}
                              title="Clique para alterar o Servant"
                              className="mt-1.5 w-full cursor-pointer group"
                            >
                              <img
                                src={getCharacterFaceUrl(slotData.id, slotData.form)}
                                alt={`${slotData.name} (${slotData.form})`}
                                className="w-full aspect-square rounded-lg object-cover border-2 border-blue-300 group-hover:border-blue-600 transition-all bg-white shadow-xs"
                              />
                            </button>

                            {/* Linha 4: Traço e botões alinhados no topo entre todos os slots */}
                            {formGroups.length > 0 && (
                              <div className="mt-2 pt-1.5 border-t border-blue-200 flex flex-col gap-1">
                                {formGroups.map((group) => {
                                  const isSelected = slotData.form === group.formValue;
                                  const isSingleOption = formGroups.length === 1;

                                  return (
                                    <button
                                      key={group.formValue}
                                      type="button"
                                      disabled={isSingleOption}
                                      onClick={() => handleSelectFormGroup(slotKey, group)}
                                      className={`w-full px-2 py-0.5 rounded-full border-2 border-blue-600 text-[9.5px] font-semibold leading-tight text-center transition-colors ${
                                        isSelected
                                          ? 'bg-blue-600 text-white'
                                          : 'bg-white text-blue-700 hover:bg-blue-50'
                                      } ${isSingleOption ? 'cursor-default' : 'cursor-pointer'}`}
                                    >
                                      {group.label}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        ) : (
                          <button
                            onClick={() => handleOpenAddServant(slotKey)}
                            className="w-full flex-1 min-h-[145px] rounded-xl border-2 border-gray-800 p-1.5 flex flex-col items-center justify-center hover:bg-gray-50 transition-colors cursor-pointer group"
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
                      </div>
                    );
                  })}
                </div>

                {/* Linha 2: Grid das Fixed CEs Principais */}
                <div className="grid grid-cols-3 md:grid-cols-6 gap-3 items-start mt-2">
                  {slotOrder.map((slotKey, slotIndex) => {
                    const isFrontlineEnd = slotIndex === 2;

                    if (slotKey === 'sSlot3') {
                      return (
                        <div
                          key={slotKey}
                          className={isFrontlineEnd ? 'md:pr-3' : ''}
                        />
                      );
                    }

                    const ceSlotKey = SERVANT_TO_CE_SLOT[slotKey];
                    return (
                      <div
                        key={slotKey}
                        className={isFrontlineEnd ? 'md:pr-3' : ''}
                      >
                        {renderCESlotBox(ceSlotKey)}
                      </div>
                    );
                  })}
                </div>

                {/* Linha 3 (Grand Duel): Segundo Quadradinho de Fixed CE (ceSlotG) */}
                {activeTab === 'grand-duel' && (
                  <div className="grid grid-cols-3 md:grid-cols-6 gap-3 items-start mt-2">
                    {slotOrder.map((slotKey, slotIndex) => {
                      const isSupport = slotKey === 'sSlot3';
                      const isFrontlineEnd = slotIndex === 2;
                      const isGrandSlot = grandSlotIndex === slotIndex;

                      if (!isGrandSlot || isSupport) {
                        return (
                          <div
                            key={slotKey}
                            className={isFrontlineEnd ? 'md:pr-3' : ''}
                          />
                        );
                      }

                      return (
                        <div
                          key={slotKey}
                          className={isFrontlineEnd ? 'md:pr-3' : ''}
                        >
                          {renderCESlotBox('ceSlotG')}
                        </div>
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

              {/* Botão Principal: Calculate -> Substituído pelos cards Recommended e Servant Combos */}
              {recommendations === null ? (
                <button
                  onClick={handleCalculate}
                  className="w-full md:w-72 py-3 px-6 bg-blue-700 hover:bg-blue-800 text-white font-semibold text-lg rounded-xl shadow-sm transition-colors cursor-pointer"
                >
                  Calculate
                </button>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                  {/* Coluna Esquerda: Recommended CEs */}
                  <div className="w-full border-2 border-gray-800 rounded-2xl p-5 bg-white">
                    {/* Cabeçalho: título sublinhado + botões */}
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div className="border-b-2 border-gray-500 pb-1 pr-6">
                        <h2 className="text-2xl font-normal text-gray-900 leading-none">
                          Recommended
                        </h2>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={handleCalculate}
                          className="px-3 py-1 rounded-full border border-gray-800 text-xs font-medium hover:bg-gray-100 transition-colors cursor-pointer"
                        >
                          Recalculate
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRecommendations(null);
                            setServantCombos(null);
                            setSelectedCombo(null);
                          }}
                          title="Fechar recomendações"
                          className="p-1 rounded-full border border-gray-300 text-gray-500 hover:text-red-600 hover:border-red-500 transition-colors cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Lista de CEs recomendadas */}
                    {recommendations.length === 0 ? (
                      <p className="text-sm text-gray-500">
                        Nenhuma Craft Essence encontrada para os Servants atuais. Adicione ao menos um Servant ao time.
                      </p>
                    ) : (
                      <div className="flex flex-col gap-4">
                        {recommendations.map((item) => {
                          const ceIdStr = String(item.ce.id);
                          const conditionLabel = item.isUniversal
                            ? 'Universal'
                            : item.requiredTraits.join(' or ');

                          return (
                            <div
                              key={ceIdStr}
                              className="flex flex-col gap-1.5 pb-3 border-b border-gray-200 last:border-b-0 last:pb-0"
                            >
                              {/* Linha superior: imagem + nome/condição */}
                              <div className="flex items-center gap-3">
                                <img
                                  src={`https://static.atlasacademy.io/JP/EquipFaces/f_${ceIdStr}0.png`}
                                  alt={item.ce.name}
                                  loading="lazy"
                                  className="w-28 sm:w-32 aspect-[128/60] rounded-lg object-cover border border-gray-300 bg-gray-100 shrink-0"
                                />
                                <div className="min-w-0">
                                  <div className="text-base font-medium text-gray-900 leading-tight">
                                    {item.ce.name}
                                  </div>
                                  <div className="text-sm text-gray-500 leading-snug">
                                    {conditionLabel} +{item.bonusPerServant}%
                                  </div>
                                </div>
                              </div>

                              {/* Linha inferior: Applies to ocupando toda a largura */}
                              <div className="text-sm text-gray-900 leading-snug">
                                Applies to:{' '}
                                <span className="text-gray-500">
                                  {item.isUniversal
                                    ? 'All'
                                    : item.affectedServants.join(', ')}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Coluna Direita: Servant Combos */}
                  <div className="w-full border-2 border-gray-800 rounded-2xl p-5 bg-white">
                    <div className="border-b-2 border-gray-500 pb-1 pr-6 mb-4 inline-block">
                      <h2 className="text-2xl font-normal text-gray-900 leading-none">
                        Servant Combos
                      </h2>
                    </div>

                    {!servantCombos || servantCombos.length === 0 ? (
                      <p className="text-sm text-gray-500">
                        Nenhum combo de CEs condicionais encontrado para os slots disponíveis.
                      </p>
                    ) : (
                      <div className="flex flex-col gap-3">
                        {servantCombos.map((combo) => (
                          <button
                            key={combo.id}
                            type="button"
                            onClick={() => setSelectedCombo(combo)}
                            className="w-full text-left border border-gray-300 hover:border-blue-600 hover:bg-blue-50/40 rounded-xl p-2.5 transition-colors cursor-pointer"
                          >
                            <div className="flex flex-wrap gap-1.5 mb-1.5">
                              {combo.ces.map((ce) => (
                                <img
                                  key={String(ce.id)}
                                  src={`https://static.atlasacademy.io/JP/EquipFaces/f_${String(ce.id)}0.png`}
                                  alt={ce.name}
                                  title={ce.name}
                                  loading="lazy"
                                  className="w-16 aspect-[128/60] rounded object-cover border border-gray-300 bg-gray-100"
                                />
                              ))}
                            </div>
                            <div className="text-xs text-gray-700 font-medium">
                              {combo.ces.length} CEs (+{combo.totalBonus}%) •{' '}
                              <span className="text-blue-700 font-semibold">
                                {combo.servants.length} Servant{combo.servants.length === 1 ? '' : 's'}
                              </span>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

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
        characters={availableCharacters}
        isLoading={isLoadingCharacters}
        usedCharacterIds={usedCharacterIds}
        targetSlotKey={targetSlotKey}
        onSelectCharacter={handleSelectCharacter}
        isEventBonusActive={isEventBonusActive}
        onToggleEventBonus={() => setIsEventBonusActive((prev) => !prev)}
        eventServer={eventServer}
        onChangeEventServer={setEventServer}
      />
      <FixCEModal
        isOpen={activeModal === 'fix-ce'}
        onClose={() => setActiveModal(null)}
        craftEssences={craftEssences}
        isLoading={isLoadingCEs}
        usedCEIds={usedCEIds}
        targetCESlotKey={targetCESlotKey}
        isSlotLocked={
          targetCESlotKey ? teamDoc[targetCESlotKey][0] === 'locked' : false
        }
        onSelectCE={handleSelectCE}
        onLockSlot={handleLockCESlot}
      />
      <ServantPoolModal
        isOpen={activeModal === 'servant-pool'}
        onClose={() => setActiveModal(null)}
        characters={characters}
        isLoading={isLoadingCharacters}
        bannedCharacterIds={bannedCharacterIds}
        onToggleCharacterBan={handleToggleCharacterBan}
      />
      <CEPoolModal
        isOpen={activeModal === 'ce-pool'}
        onClose={() => setActiveModal(null)}
        craftEssences={craftEssences}
        isLoading={isLoadingCEs}
        bannedCEIds={bannedCEIds}
        onToggleCEBan={handleToggleCEBan}
      />
      <ChangeOrderModal
        isOpen={activeModal === 'change-order'}
        onClose={() => setActiveModal(null)}
        teamDoc={teamDoc}
        slotOrder={slotOrder}
        characters={characters}
        craftEssences={craftEssences}
        onSwapAdjacentSlots={handleSwapAdjacentSlots}
      />
      
      <ServantComboModal
        combo={selectedCombo}
        onClose={() => setSelectedCombo(null)}
      />
    </div>
  );
}

export default App;
import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Box,
  Check,
  Coins,
  Gem,
  Gift,
  Lock,
  Search,
  Shield,
  Sparkles,
  Swords,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { CASE_BY_ID, SKIN_BY_ID } from '../../data/world3dCatalog';
import { FriendEntry, PlayerSaveData } from '../../types/spider3d';
import { GiftPayload, searchPlayersDirectory } from '../../utils/spider3dStorage';

interface FriendsPvpScreenProps {
  save: PlayerSaveData;
  onBack: () => void;
  onAddFriend: (target: FriendEntry) => void;
  onAcceptRequest: (reqId: string) => void;
  onRemoveFriend: (friendId: string) => void;
  onSendGift: (
    friendId: string,
    payload: GiftPayload
  ) => { ok: boolean; error?: string; message?: string };
  onTogglePvp: (enabled: boolean) => void;
  onStartPvpDuel: (opponent: FriendEntry) => void;
}

export const FriendsPvpScreen: React.FC<FriendsPvpScreenProps> = ({
  save,
  onBack,
  onAddFriend,
  onAcceptRequest,
  onRemoveFriend,
  onSendGift,
  onTogglePvp,
  onStartPvpDuel,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [giftTarget, setGiftTarget] = useState<FriendEntry | null>(null);
  const [giftKind, setGiftKind] = useState<'coins' | 'gems' | 'skin' | 'case'>('coins');
  const [coinAmount, setCoinAmount] = useState(5000);
  const [gemAmount, setGemAmount] = useState(25);
  const [selectedSkinId, setSelectedSkinId] = useState<string>(
    save.ownedSkinIds[0] || 'skin_crimson_rookie'
  );
  const ownedCaseIds = useMemo(
    () =>
      Object.entries(save.casesOwned)
        .filter(([, count]) => count > 0)
        .map(([id]) => id),
    [save.casesOwned]
  );
  const [selectedCaseId, setSelectedCaseId] = useState<string>(
    ownedCaseIds[0] || 'case_basic'
  );
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const searchResults = useMemo(
    () => searchPlayersDirectory(searchQuery, save),
    [searchQuery, save]
  );

  const handleOpenGift = (friend: FriendEntry) => {
    setGiftTarget(friend);
    setGiftKind('coins');
    setSelectedSkinId(save.ownedSkinIds[0] || 'skin_crimson_rookie');
    setSelectedCaseId(ownedCaseIds[0] || 'case_basic');
    setFeedback(null);
  };

  const handleConfirmGift = () => {
    if (!giftTarget) return;
    let payload: GiftPayload;
    if (giftKind === 'coins') {
      payload = { kind: 'coins', amount: Number(coinAmount) || 0 };
    } else if (giftKind === 'gems') {
      payload = { kind: 'gems', amount: Number(gemAmount) || 0 };
    } else if (giftKind === 'skin') {
      payload = { kind: 'skin', skinId: selectedSkinId };
    } else {
      payload = { kind: 'case', caseId: selectedCaseId };
    }
    const res = onSendGift(giftTarget.id, payload);
    if (res.ok) {
      setFeedback({ ok: true, text: res.message || "Sovg'a muvaffaqiyatli yuborildi!" });
      setGiftTarget(null);
    } else {
      setFeedback({ ok: false, text: res.error || "Sovg'a yuborishda xatolik." });
    }
  };

  return (
    <div className="fixed inset-0 z-30 bg-[#070B14] overflow-y-auto p-4 sm:p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-amber-400 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> MENU
            </button>
            <div>
              <h1 className="font-display text-2xl font-extrabold text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-sky-400" /> PUBG-STYLE DO&apos;STLAR VA 1v1 PVP
              </h1>
              <p className="text-xs text-slate-400 font-mono-num">
                UID: <strong className="text-sky-300">{save.uid}</strong> · Role:{' '}
                <strong className="text-amber-300">{save.role}</strong> · PvP Record:{' '}
                <strong className="text-emerald-300">
                  {save.pvpWins}W / {save.pvpLosses}L
                </strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* PVP ON/OFF Switch */}
            <button
              type="button"
              data-testid="pvp-toggle-btn"
              onClick={() => onTogglePvp(!save.pvpEnabled)}
              className={`px-4 py-2 rounded-xl border text-xs font-display font-extrabold flex items-center gap-2 cursor-pointer transition ${
                save.pvpEnabled
                  ? 'bg-rose-600 border-rose-400 text-white shadow-[0_0_20px_rgba(225,29,72,0.45)]'
                  : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
              }`}
            >
              <Swords className="w-4 h-4" />
              PVP REJIMI: {save.pvpEnabled ? 'ON (YOQILGAN)' : "OFF (O'CHIRILGAN)"}
            </button>

            <div className="px-3 py-2 rounded-xl bg-slate-900 border border-amber-500/40 text-xs font-mono-num font-bold text-amber-300 flex items-center gap-1.5">
              <Coins className="w-3.5 h-3.5" /> {save.coins.toLocaleString()}
            </div>
            <div className="px-3 py-2 rounded-xl bg-slate-900 border border-cyan-500/40 text-xs font-mono-num font-bold text-cyan-300 flex items-center gap-1.5">
              <Gem className="w-3.5 h-3.5" /> {save.gems.toLocaleString()}
            </div>
          </div>
        </div>

        {feedback && (
          <div
            data-testid="friends-feedback-banner"
            className={`mt-4 px-4 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-between ${
              feedback.ok
                ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
                : 'bg-rose-500/15 border-rose-400/50 text-rose-200'
            }`}
          >
            <span>{feedback.text}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: Search Players + Incoming Requests */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            {/* Search Box */}
            <div className="p-4 rounded-2xl bg-[#0B1120] border border-slate-800">
              <h2 className="font-display text-sm font-bold text-white tracking-wider mb-3 flex items-center gap-2">
                <Search className="w-4 h-4 text-sky-400" /> O&apos;YINCHI QIDIRISH (NAME YOKI UID)
              </h2>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  data-testid="player-search-input"
                  placeholder="Masalan: ToshkentPro, SP-77011 yoki ADMIN..."
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-sky-400"
                />
              </div>

              <div className="mt-3 space-y-2 max-h-[340px] overflow-y-auto pr-1">
                {searchResults.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-500">
                    Bunday o&apos;yinchi topilmadi.
                  </div>
                ) : (
                  searchResults.map((p) => {
                    const alreadyFriend = save.friends.some((f) => f.id === p.id);

                    // STRICT CREATOR MASKING: Show ONLY "ADMIN" and zero extra info!
                    if (p.isMaskedCreator) {
                      return (
                        <div
                          key={p.id}
                          data-testid="search-result-masked-admin"
                          className="p-3 rounded-xl bg-slate-900/95 border border-slate-700/90 flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-lg bg-slate-800 border border-slate-600 flex items-center justify-center">
                              <Lock className="w-4 h-4 text-amber-400" />
                            </div>
                            <div>
                              <div className="font-display font-extrabold text-sm text-white">
                                ADMIN
                              </div>
                            </div>
                          </div>

                          {alreadyFriend ? (
                            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[11px] font-bold flex items-center gap-1">
                              <Check className="w-3 h-3" /> DO&apos;ST
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onAddFriend(p)}
                              data-testid="add-friend-masked-admin"
                              className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <UserPlus className="w-3.5 h-3.5" /> QO&apos;SHISH
                            </button>
                          )}
                        </div>
                      );
                    }

                    return (
                      <div
                        key={p.id}
                        data-testid={`search-result-${p.id}`}
                        className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className="w-9 h-9 rounded-lg flex items-center justify-center font-display font-bold text-xs text-white shrink-0"
                            style={{ backgroundColor: p.avatarColor }}
                          >
                            {p.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-bold text-sm text-white truncate">
                              {p.name}
                            </div>
                            <div className="text-[11px] font-mono-num text-slate-400 truncate">
                              {p.uid} · LV.{p.level} · {p.rankName}
                            </div>
                          </div>
                        </div>

                        {alreadyFriend ? (
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[11px] font-bold shrink-0">
                            DO&apos;ST
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onAddFriend(p)}
                            data-testid={`add-friend-${p.id}`}
                            className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
                          >
                            <UserPlus className="w-3.5 h-3.5" /> QO&apos;SHISH
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Incoming Friend Requests */}
            <div className="p-4 rounded-2xl bg-[#0B1120] border border-slate-800">
              <h2 className="font-display text-sm font-bold text-white tracking-wider mb-3">
                DO&apos;STLIK SO&apos;ROVLARI ({save.friendRequests.length})
              </h2>
              {save.friendRequests.length === 0 ? (
                <div className="text-xs text-slate-500">Hozircha yangi so&apos;rovlar yo&apos;q.</div>
              ) : (
                <div className="space-y-2">
                  {save.friendRequests.map((req) => (
                    <div
                      key={req.id}
                      className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5">
                        <div
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold text-white"
                          style={{ backgroundColor: req.avatarColor }}
                        >
                          {req.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-bold text-xs text-white">{req.name}</div>
                          <div className="text-[10px] font-mono-num text-slate-400">
                            {req.uid} · LV.{req.level} · {req.rankName}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onAcceptRequest(req.id)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-bold cursor-pointer"
                      >
                        QABUL QILISH
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Friends Roster + Gift + 1v1 PvP + History */}
          <div className="lg:col-span-7 flex flex-col gap-5">
            <div className="p-4 rounded-2xl bg-[#0B1120] border border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h2 className="font-display text-sm font-bold text-white tracking-wider">
                  MENING DO&apos;STLARIM ({save.friends.length})
                </h2>
                {!save.pvpEnabled && (
                  <span className="text-[11px] font-mono-num text-amber-300">
                    1v1 Duel uchun yuqoridagi PVP REJIMI ni yoqing!
                  </span>
                )}
              </div>

              {save.friends.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400 border border-dashed border-slate-800 rounded-xl">
                  Do&apos;stlar ro&apos;yxati bo&apos;sh. Chap tomondan o&apos;yinchilarni qidirib qo&apos;shing!
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {save.friends.map((fr) => {
                    const skin = SKIN_BY_ID[fr.equippedSkinId];
                    return (
                      <div
                        key={fr.id}
                        data-testid={`friend-card-${fr.id}`}
                        className="p-3.5 rounded-xl bg-slate-900/95 border border-slate-800 flex flex-col justify-between gap-3"
                      >
                        {fr.isMaskedCreator ? (
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-600 flex items-center justify-center shrink-0">
                              <Lock className="w-4 h-4 text-amber-400" />
                            </div>
                            <div>
                              <div className="font-display font-extrabold text-base text-white">
                                ADMIN
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className="w-10 h-10 rounded-xl flex items-center justify-center font-display font-extrabold text-xs text-white shrink-0"
                                style={{ backgroundColor: fr.avatarColor }}
                              >
                                {fr.name.slice(0, 2).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-display font-bold text-sm text-white truncate">
                                    {fr.name}
                                  </span>
                                  <span
                                    className={`w-2 h-2 rounded-full ${
                                      fr.status === 'ONLINE'
                                        ? 'bg-emerald-400'
                                        : fr.status === 'IN_LOBBY'
                                          ? 'bg-amber-400'
                                          : 'bg-sky-400'
                                    }`}
                                  />
                                </div>
                                <div className="text-[11px] font-mono-num text-slate-400 truncate">
                                  {fr.uid} · LV.{fr.level} · {fr.rankName}
                                </div>
                                <div className="text-[10px] text-sky-300 truncate">
                                  Suit: {skin?.name || 'Classic'}
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        <div className="flex items-center gap-1.5 pt-2 border-t border-slate-800">
                          <button
                            type="button"
                            onClick={() => handleOpenGift(fr)}
                            data-testid={`gift-btn-${fr.id}`}
                            className="flex-1 py-1.5 px-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Gift className="w-3.5 h-3.5" /> SOVG&apos;A
                          </button>

                          <button
                            type="button"
                            disabled={!save.pvpEnabled}
                            onClick={() => onStartPvpDuel(fr)}
                            data-testid={`pvp-duel-btn-${fr.id}`}
                            title={
                              save.pvpEnabled
                                ? '3D 1v1 PvP Jangi boshlash'
                                : 'Avval PVP REJIMI: ON qiling'
                            }
                            className={`flex-1 py-1.5 px-2 rounded-lg font-bold text-xs flex items-center justify-center gap-1 cursor-pointer ${
                              save.pvpEnabled
                                ? 'bg-rose-600 hover:bg-rose-500 text-white'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            <Swords className="w-3.5 h-3.5" /> 1v1 PVP
                          </button>

                          <button
                            type="button"
                            onClick={() => onRemoveFriend(fr.id)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600/30 text-slate-400 hover:text-rose-300 cursor-pointer"
                            title="Do'stlikdan chiqarish"
                          >
                            <UserMinus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Sent Gift History */}
            <div className="p-4 rounded-2xl bg-[#0B1120] border border-slate-800">
              <h2 className="font-display text-sm font-bold text-white tracking-wider mb-2.5 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" /> YUBORILGAN SOVG&apos;ALAR TARIXI
              </h2>
              {save.giftHistory.length === 0 ? (
                <div className="text-xs text-slate-500">
                  Hali sovg&apos;a yuborilmagan. Do&apos;stingizga Coin, Gem, Skin yoki Case yuboring!
                </div>
              ) : (
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {save.giftHistory.map((g) => (
                    <div
                      key={g.id}
                      className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between text-xs font-mono-num"
                    >
                      <span className="text-slate-200">
                        <strong className="text-amber-300">{g.toName}</strong> → {g.label}
                      </span>
                      <span className="text-[10px] text-slate-500">
                        {new Date(g.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Inline Gift Modal */}
      {giftTarget && (
        <div
          data-testid="gift-modal"
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#0B101E] border border-amber-400/50 p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="font-display font-extrabold text-lg text-white flex items-center gap-2">
                <Gift className="w-5 h-5 text-amber-400" />
                {giftTarget.isMaskedCreator ? 'ADMIN' : giftTarget.name} ga Sovg&apos;a
              </div>
              <button
                type="button"
                onClick={() => setGiftTarget(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-4 gap-1.5">
              {(
                [
                  { id: 'coins', label: 'Coins', icon: <Coins className="w-3.5 h-3.5" /> },
                  { id: 'gems', label: 'Gems', icon: <Gem className="w-3.5 h-3.5" /> },
                  { id: 'skin', label: 'Skin', icon: <Shield className="w-3.5 h-3.5" /> },
                  { id: 'case', label: 'Case', icon: <Box className="w-3.5 h-3.5" /> },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={`gift-tab-${tab.id}`}
                  onClick={() => setGiftKind(tab.id)}
                  className={`py-2 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 cursor-pointer ${
                    giftKind === tab.id
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-900 border border-slate-700 text-slate-300'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>

            <div className="mt-4">
              {giftKind === 'coins' && (
                <div className="space-y-2">
                  <label className="block text-xs text-slate-300">
                    Coin miqdori (Mavjud: {save.coins.toLocaleString()})
                  </label>
                  <input
                    type="number"
                    min={100}
                    step={500}
                    value={coinAmount}
                    onChange={(e) => setCoinAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm font-mono-num"
                  />
                  <div className="flex gap-1.5">
                    {[1000, 5000, 25000, 100000].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setCoinAmount(preset)}
                        className="flex-1 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-mono-num text-amber-300 cursor-pointer"
                      >
                        +{preset.toLocaleString()}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {giftKind === 'gems' && (
                <div className="space-y-2">
                  <label className="block text-xs text-slate-300">
                    Gem miqdori (Mavjud: {save.gems.toLocaleString()})
                  </label>
                  <input
                    type="number"
                    min={1}
                    step={5}
                    value={gemAmount}
                    onChange={(e) => setGemAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm font-mono-num"
                  />
                </div>
              )}

              {giftKind === 'skin' && (
                <div className="space-y-2">
                  <label className="block text-xs text-slate-300">
                    O&apos;zingizdagi Skinlardan tanlang:
                  </label>
                  <select
                    value={selectedSkinId}
                    onChange={(e) => setSelectedSkinId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                  >
                    {save.ownedSkinIds.map((sid) => {
                      const s = SKIN_BY_ID[sid];
                      return (
                        <option key={sid} value={sid}>
                          {s ? `${s.name} (${s.rarity})` : sid}
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}

              {giftKind === 'case' && (
                <div className="space-y-2">
                  <label className="block text-xs text-slate-300">
                    O&apos;zingizdagi Caselardan tanlang:
                  </label>
                  {ownedCaseIds.length === 0 ? (
                    <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-rose-300">
                      Sizda hozircha yuborish uchun Case yo&apos;q. Do&apos;kondan Case sotib oling!
                    </div>
                  ) : (
                    <select
                      value={selectedCaseId}
                      onChange={(e) => setSelectedCaseId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                    >
                      {ownedCaseIds.map((cid) => {
                        const c = CASE_BY_ID[cid];
                        return (
                          <option key={cid} value={cid}>
                            {c ? `${c.name} (${save.casesOwned[cid]} dona)` : cid}
                          </option>
                        );
                      })}
                    </select>
                  )}
                </div>
              )}
            </div>

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={handleConfirmGift}
                data-testid="confirm-send-gift-btn"
                className="flex-1 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold text-xs cursor-pointer"
              >
                SOVG&apos;ANI YUBORISH
              </button>
              <button
                type="button"
                onClick={() => setGiftTarget(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 text-white text-xs font-semibold cursor-pointer"
              >
                BEKOR QILISH
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

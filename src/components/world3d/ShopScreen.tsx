import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Car,
  CheckCircle2,
  Coins,
  Clock,
  Crosshair,
  Flame,
  Gem,
  Lock,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import {
  AURA_CATALOG,
  CAR_CATALOG,
  CASE_CATALOG,
  RARITY_CONFIG,
  SKIN_BY_ID,
  SKIN_CATALOG,
  WEAPON_CATALOG,
  WEB_BY_ID,
  WEB_CATALOG,
} from '../../data/world3dCatalog';
import {
  computeWeaponDamage,
  computeWeaponUpgradeCost,
  getMonthly8thHeroInfo,
} from '../../game3d/worldRules';
import { PlayerSaveData } from '../../types/spider3d';
import { canAccessSkin, getRotatingShopOfferIds } from '../../utils/spider3dStorage';

interface ShopScreenProps {
  save: PlayerSaveData;
  onBack: () => void;
  onBuySkin: (id: string) => void;
  onBuyAura: (id: string) => void;
  onBuyWeb: (id: string) => void;
  onBuyCase: (id: string) => void;
  onBuyWeapon: (id: string) => { ok: boolean; error?: string; name?: string };
  onUpgradeWeapon: (id: string) => { ok: boolean; error?: string; newLevel?: number };
  onEquipWeapon: (id: string) => void;
  onBuyCar: (id: string) => { ok: boolean; error?: string; name?: string };
  onEquipCar: (id: string) => void;
  onClaimMonthly8th: () => { ok: boolean; error?: string; skinName?: string };
  onUnlockPremiumPass: () => void;
  onGoSkills: () => void;
  onGoCases: () => void;
}

type ShopCategory =
  | 'FEATURED'
  | 'WEAPONS'
  | 'CARS'
  | 'SKINS'
  | 'AURAS'
  | 'WEBS'
  | 'CASES'
  | 'SEASONAL'
  | 'EXCLUSIVE';

export const ShopScreen: React.FC<ShopScreenProps> = ({
  save,
  onBack,
  onBuySkin,
  onBuyAura,
  onBuyWeb,
  onBuyCase,
  onBuyWeapon,
  onUpgradeWeapon,
  onEquipWeapon,
  onBuyCar,
  onEquipCar,
  onClaimMonthly8th,
  onUnlockPremiumPass,
  onGoSkills,
  onGoCases,
}) => {
  const [cat, setCat] = useState<ShopCategory>('FEATURED');
  const [notice, setNotice] = useState<string | null>(null);

  const rotating = useMemo(() => getRotatingShopOfferIds(), []);
  const monthly8th = useMemo(() => getMonthly8thHeroInfo(), []);
  const monthly8thSkin = SKIN_BY_ID[monthly8th.heroSkinId];
  const monthlyAlreadyClaimed =
    save.claimedMonthly8thMonths.includes(monthly8th.monthKey) &&
    save.ownedSkinIds.includes(monthly8th.heroSkinId);
  const dailySkin = SKIN_BY_ID[rotating.dailySkinId];
  const weeklyWeb = WEB_BY_ID[rotating.weeklyWebId];

  const triggerNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2600);
  };

  return (
    <div className="fixed inset-0 z-30 bg-[#070B14] overflow-y-auto p-4 sm:p-6">
      <div className="max-w-7xl mx-auto">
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
                <ShoppingBag className="w-5 h-5 text-amber-400" /> MARVEL LEGACY MARKETPLACE
              </h1>
              <p className="text-xs text-slate-400">
                High-value Mythic, Secret &amp; Exclusive suits, elemental webs, and supply vaults.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 font-mono-num text-sm font-bold">
            <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-amber-500/40 text-amber-300 flex items-center gap-1.5">
              <Coins className="w-4 h-4" /> {save.coins.toLocaleString()}
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-cyan-500/40 text-cyan-300 flex items-center gap-1.5">
              <Gem className="w-4 h-4" /> {save.gems.toLocaleString()}
            </span>
          </div>
        </div>

        {notice && (
          <div className="mt-4 px-4 py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-sm font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> {notice}
          </div>
        )}

        {/* Category Tabs */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {(
            [
              'FEATURED',
              'WEAPONS',
              'CARS',
              'SKINS',
              'AURAS',
              'WEBS',
              'CASES',
              'SEASONAL',
              'EXCLUSIVE',
            ] as ShopCategory[]
          ).map((c) => (
              <button
                key={c}
                type="button"
                data-testid={`shop-tab-${c.toLowerCase()}`}
                onClick={() => setCat(c)}
                className={`px-4 py-2 rounded-xl text-xs font-display font-bold cursor-pointer ${
                  cat === c
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-slate-900 border border-slate-700 text-slate-300 hover:text-white'
                }`}
              >
                {c}
              </button>
            )
          )}
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={onGoCases}
              className="px-4 py-2 rounded-xl bg-pink-500/20 border border-pink-400/40 text-pink-200 text-xs font-bold cursor-pointer"
            >
              OPEN CASES VAULT →
            </button>
            <button
              type="button"
              onClick={onGoSkills}
              className="px-4 py-2 rounded-xl bg-sky-500/20 border border-sky-400/40 text-sky-300 text-xs font-bold cursor-pointer"
            >
              UPGRADE SKILLS →
            </button>
          </div>
        </div>

        {/* Rotating Daily, Weekly & Monthly 8th Avengers Offers */}
        {cat === 'FEATURED' && (
          <>
            <div
              data-testid="monthly-8th-hero-card"
              className="mt-5 p-4 rounded-2xl bg-gradient-to-r from-rose-600/20 via-purple-600/15 to-amber-500/20 border border-amber-400/55 flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2 text-xs font-mono-num text-amber-300 font-bold">
                  <Calendar className="w-4 h-4" />
                  <span>HAR OYNING 8-SANASI — MASHXUR QASOSKOR QAHRAMONI (LV.50+)</span>
                </div>
                <h2 className="mt-1 font-display text-xl font-extrabold text-white">
                  {monthly8thSkin?.name || 'Avengers Hero'}
                </h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  {monthly8th.is8thDay
                    ? 'Bugun 8-sana! 50+ Level o‘yinchilar bepul olishlari mumkin.'
                    : `Keyingi 8-sana kelishiga ${monthly8th.daysUntil8th} kun qoldi (Owner/Creator har doim ochadi).`}
                </p>
              </div>

              <button
                type="button"
                data-testid="claim-monthly-8th-btn"
                disabled={monthlyAlreadyClaimed}
                onClick={() => {
                  const res = onClaimMonthly8th();
                  triggerNotice(
                    res.ok
                      ? `${res.skinName} Qasoskorlar skini ochildi!`
                      : res.error || 'Level 50+ yoki 8-sana kerak!'
                  );
                }}
                className={`px-5 py-2.5 rounded-xl text-xs font-display font-extrabold cursor-pointer ${
                  monthlyAlreadyClaimed
                    ? 'bg-emerald-500/20 border border-emerald-400 text-emerald-300'
                    : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                }`}
              >
                {monthlyAlreadyClaimed ? 'BU OYDA OLINGAN' : 'QAHRAMONNI OLISH'}
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-gradient-to-br from-amber-500/15 to-slate-900 border border-amber-400/50 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-mono-num text-amber-300">
                  <Clock className="w-3.5 h-3.5" /> DAILY ROTATING OFFER
                </div>
                <h2 className="mt-2 font-display text-xl font-extrabold text-white">
                  {dailySkin?.name}
                </h2>
                <p className="mt-1 text-xs text-slate-300">{dailySkin?.description}</p>
              </div>
              <button
                type="button"
                disabled={!dailySkin || save.ownedSkinIds.includes(dailySkin.id)}
                onClick={() => {
                  if (dailySkin) {
                    onBuySkin(dailySkin.id);
                    triggerNotice(`Purchased ${dailySkin.name}!`);
                  }
                }}
                className="mt-4 w-full py-2.5 rounded-xl bg-amber-400 disabled:bg-slate-800 disabled:text-slate-400 text-slate-950 font-bold text-xs cursor-pointer"
              >
                {dailySkin && save.ownedSkinIds.includes(dailySkin.id)
                  ? 'OWNED'
                  : `BUY · ${dailySkin?.coinPrice.toLocaleString()} COINS`}
              </button>
            </div>

            <div className="p-5 rounded-2xl bg-gradient-to-br from-cyan-500/15 to-slate-900 border border-cyan-400/50 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-mono-num text-cyan-300">
                  <Clock className="w-3.5 h-3.5" /> WEEKLY WEB OFFER
                </div>
                <h2 className="mt-2 font-display text-xl font-extrabold text-white">
                  {weeklyWeb?.name}
                </h2>
                <p className="mt-1 text-xs text-slate-300">{weeklyWeb?.description}</p>
              </div>
              <button
                type="button"
                disabled={!weeklyWeb || save.ownedWebIds.includes(weeklyWeb.id)}
                onClick={() => {
                  if (weeklyWeb) {
                    onBuyWeb(weeklyWeb.id);
                    triggerNotice(`Purchased ${weeklyWeb.name}!`);
                  }
                }}
                className="mt-4 w-full py-2.5 rounded-xl bg-cyan-400 disabled:bg-slate-800 disabled:text-slate-400 text-slate-950 font-bold text-xs cursor-pointer"
              >
                {weeklyWeb && save.ownedWebIds.includes(weeklyWeb.id)
                  ? 'OWNED'
                  : `BUY · ${weeklyWeb?.coinPrice.toLocaleString()} COINS`}
              </button>
            </div>

            <div className="p-5 rounded-2xl bg-gradient-to-br from-purple-500/15 to-slate-900 border border-purple-400/50 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-mono-num text-purple-300">
                  <Sparkles className="w-3.5 h-3.5" /> SEASON PASS PREMIUM
                </div>
                <h2 className="mt-2 font-display text-xl font-extrabold text-white">
                  100-TIER PREMIUM TRACK
                </h2>
                <p className="mt-1 text-xs text-slate-300">
                  Unlock Frost Sentinel, Cosmic Web, Secret Case, and Ultimate Spider Omega.
                </p>
              </div>
              <button
                type="button"
                disabled={save.seasonPremiumUnlocked || save.gems < 180}
                onClick={() => {
                  onUnlockPremiumPass();
                  triggerNotice('Season Pass Premium Unlocked!');
                }}
                className="mt-4 w-full py-2.5 rounded-xl bg-purple-500 disabled:bg-slate-800 disabled:text-slate-400 text-white font-bold text-xs cursor-pointer"
              >
                {save.seasonPremiumUnlocked ? 'PREMIUM ACTIVE' : 'UNLOCK · 180 GEMS'}
              </button>
            </div>
          </div>
          </>
        )}

        {/* Catalog Listings */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(cat === 'WEAPONS' || cat === 'EXCLUSIVE') &&
            WEAPON_CATALOG.filter((w) => {
              if (cat === 'EXCLUSIVE')
                return w.rarity === 'MYTHIC' || w.rarity === 'SECRET' || w.rarity === 'EXCLUSIVE';
              return true;
            }).map((w) => {
              const owned = save.ownedWeaponIds.includes(w.id);
              const equipped = save.equippedWeaponId === w.id;
              const wLvl = save.weaponLevels?.[w.id] || 1;
              const dmg = computeWeaponDamage(w.baseDamage, wLvl, save.level);
              const upgCost = computeWeaponUpgradeCost(w.coinPrice, wLvl);
              const canAffordBuy = save.coins >= w.coinPrice && save.gems >= w.gemPrice;
              const canAffordUpg =
                wLvl < 20 && save.coins >= upgCost.coins && save.gems >= upgCost.gems;
              return (
                <div
                  key={w.id}
                  data-testid={`shop-weapon-${w.id}`}
                  className="p-4 rounded-2xl bg-[#0B1120] border border-slate-800 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="px-2 py-0.5 rounded text-[10px] font-mono-num font-bold border flex items-center gap-1"
                        style={{
                          color: RARITY_CONFIG[w.rarity].color,
                          borderColor: RARITY_CONFIG[w.rarity].border,
                        }}
                      >
                        <Crosshair className="w-3 h-3" /> WEAPON · {w.rarity}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-sky-500/15 border border-sky-500/35 text-sky-300 text-[10px] font-mono-num font-bold">
                        LV.{w.minPlayerLevel}+ TIER
                      </span>
                    </div>
                    <h3 className="mt-2 font-display text-lg font-bold text-white">{w.name}</h3>
                    <p className="mt-1 text-xs text-slate-400">{w.description}</p>
                    <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-[11px] font-mono-num">
                      <div className="px-2 py-1 rounded bg-slate-900 border border-slate-800 text-rose-300 font-bold">
                        {dmg} DMG
                      </div>
                      <div className="px-2 py-1 rounded bg-slate-900 border border-slate-800 text-amber-300">
                        {owned ? `LV.${wLvl}/20` : `${w.fireRate}/s`}
                      </div>
                      <div className="px-2 py-1 rounded bg-slate-900 border border-slate-800 text-cyan-300">
                        {w.range}m RNG
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-col gap-2">
                    {!owned ? (
                      <button
                        type="button"
                        disabled={!canAffordBuy}
                        data-testid={`buy-weapon-${w.id}`}
                        onClick={() => {
                          const res = onBuyWeapon(w.id);
                          triggerNotice(
                            res.ok
                              ? `${w.name} sotib olindi va qo‘lga olindi!`
                              : res.error || 'Yetarli Coin/Gem yo‘q'
                          );
                        }}
                        className={`w-full py-2 rounded-xl text-xs font-mono-num font-bold cursor-pointer ${
                          canAffordBuy
                            ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {w.coinPrice.toLocaleString()} COINS
                        {w.gemPrice > 0 ? ` + ${w.gemPrice} GEMS` : ''}
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            onEquipWeapon(w.id);
                            triggerNotice(`${w.name} qo‘lga olindi!`);
                          }}
                          data-testid={`equip-weapon-${w.id}`}
                          className={`w-full py-2 rounded-xl text-xs font-display font-extrabold cursor-pointer ${
                            equipped
                              ? 'bg-emerald-500/20 border border-emerald-400 text-emerald-300'
                              : 'bg-sky-400 hover:bg-sky-300 text-slate-950'
                          }`}
                        >
                          {equipped ? 'EQUIPPED IN HAND' : 'EQUIP WEAPON'}
                        </button>
                        <button
                          type="button"
                          disabled={!canAffordUpg || wLvl >= 20}
                          data-testid={`upgrade-weapon-${w.id}`}
                          onClick={() => {
                            const res = onUpgradeWeapon(w.id);
                            triggerNotice(
                              res.ok
                                ? `${w.name} Level ${res.newLevel} ga ko‘tarildi!`
                                : res.error || 'Upgrade uchun mablag‘ yetarli emas'
                            );
                          }}
                          className={`w-full py-1.5 rounded-xl text-[11px] font-mono-num font-bold cursor-pointer ${
                            wLvl >= 20
                              ? 'bg-slate-900 border border-slate-800 text-amber-300'
                              : canAffordUpg
                                ? 'bg-amber-400/20 border border-amber-400/60 text-amber-200 hover:bg-amber-400/30'
                                : 'bg-slate-900 border border-slate-800 text-slate-500'
                          }`}
                        >
                          {wLvl >= 20
                            ? 'MAX LEVEL 20'
                            : `UPGRADE LV.${wLvl + 1} · ${upgCost.coins.toLocaleString()}C${
                                upgCost.gems > 0 ? ` + ${upgCost.gems}G` : ''
                              }`}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}

          {(cat === 'CARS' || cat === 'FEATURED') &&
            CAR_CATALOG.map((car) => {
              const owned = save.ownedCarIds.includes(car.id);
              const equipped = save.equippedCarId === car.id;
              const lockedVip = Boolean(car.vipExclusive && !save.isVip);
              const afford = !lockedVip && save.coins >= car.coinPrice && save.gems >= car.gemPrice;
              return (
                <div
                  key={car.id}
                  data-testid={`shop-car-${car.id}`}
                  className="p-4 rounded-2xl bg-[#0B1120] border border-slate-800 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="px-2 py-0.5 rounded text-[10px] font-mono-num font-bold border flex items-center gap-1"
                        style={{
                          color: RARITY_CONFIG[car.rarity].color,
                          borderColor: RARITY_CONFIG[car.rarity].border,
                        }}
                      >
                        <Car className="w-3 h-3" /> CAR · {car.rarity}
                      </span>
                      {car.vipExclusive && (
                        <span className="px-2 py-0.5 rounded bg-amber-400/20 border border-amber-400/50 text-amber-300 text-[10px] font-mono-num font-bold">
                          VIP EXCLUSIVE
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 font-display text-lg font-bold text-white">{car.name}</h3>
                    <p className="mt-1 text-xs text-slate-400">{car.description}</p>
                    <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-[11px] font-mono-num">
                      <div className="px-2 py-1 rounded bg-slate-900 border border-slate-800 text-sky-300 font-bold">
                        {Math.round(car.maxSpeed * 3)} km/h
                      </div>
                      <div className="px-2 py-1 rounded bg-slate-900 border border-slate-800 text-emerald-300">
                        ACC {car.acceleration}
                      </div>
                      <div className="px-2 py-1 rounded bg-slate-900 border border-slate-800 text-amber-300">
                        TRN {car.turnRate.toFixed(1)}
                      </div>
                    </div>
                  </div>
                  <div className="mt-4">
                    {owned ? (
                      <button
                        type="button"
                        data-testid={`equip-car-${car.id}`}
                        onClick={() => {
                          onEquipCar(car.id);
                          triggerNotice(`${car.name} faol mashina qilindi! (O‘yinda B bosing)`);
                        }}
                        className={`w-full py-2 rounded-xl text-xs font-display font-extrabold cursor-pointer ${
                          equipped
                            ? 'bg-emerald-500/20 border border-emerald-400 text-emerald-300'
                            : 'bg-sky-400 hover:bg-sky-300 text-slate-950'
                        }`}
                      >
                        {equipped ? 'ACTIVE CAR (PRESS B)' : 'SELECT CAR'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!afford}
                        data-testid={`buy-car-${car.id}`}
                        onClick={() => {
                          const res = onBuyCar(car.id);
                          triggerNotice(
                            res.ok
                              ? `${car.name} sotib olindi va tanlandi!`
                              : res.error || 'Yetarli Coin/Gem yo‘q'
                          );
                        }}
                        className={`w-full py-2 rounded-xl text-xs font-mono-num font-bold cursor-pointer ${
                          lockedVip
                            ? 'bg-rose-500/15 border border-rose-500/40 text-rose-300'
                            : afford
                              ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                              : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {lockedVip
                          ? 'VIP REQUIRED'
                          : `${car.coinPrice.toLocaleString()} COINS${
                              car.gemPrice > 0 ? ` + ${car.gemPrice} GEMS` : ''
                            }`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

          {(cat === 'CASES' || cat === 'FEATURED') &&
            CASE_CATALOG.map((c) => {
              const isFreeVip = Boolean(c.vipFree && save.isVip);
              const effCoins = isFreeVip ? 0 : c.coinPrice;
              const effGems = isFreeVip ? 0 : c.gemPrice;
              const afford = save.coins >= effCoins && save.gems >= effGems;
              const ownedCount = save.casesOwned[c.id] || 0;
              return (
                <div
                  key={c.id}
                  className="p-4 rounded-2xl bg-[#0B1120] border border-slate-800 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1.5">
                      <span
                        className="px-2 py-0.5 rounded text-[10px] font-mono-num font-bold border"
                        style={{
                          color: RARITY_CONFIG[c.rarity].color,
                          borderColor: RARITY_CONFIG[c.rarity].border,
                        }}
                      >
                        {c.itemCategory === 'weapon' ? 'WEAPON CASE' : 'CASE'} · {c.rarity}
                      </span>
                      <span className="text-[11px] font-mono-num text-amber-300 font-bold">
                        OWNED: {ownedCount}
                      </span>
                    </div>
                    <h3 className="mt-2 font-display text-lg font-bold text-white">{c.name}</h3>
                    <p className="mt-1 text-xs text-slate-400">{c.description}</p>
                    {c.vipFree && (
                      <div className="mt-2 inline-block px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[10px] font-mono-num font-bold">
                        {save.isVip ? 'VIP BENEFIT: FREE (0 GEM)' : '500 GEMS · VIP = FREE'}
                      </div>
                    )}
                  </div>
                  <div className="mt-4 flex flex-col gap-2">
                    <button
                      type="button"
                      disabled={!afford}
                      data-testid={`shop-buy-case-${c.id}`}
                      onClick={() => {
                        onBuyCase(c.id);
                        triggerNotice(`Added ${c.name} to Cases inventory.`);
                      }}
                      className={`w-full py-2 rounded-xl text-xs font-mono-num font-bold flex items-center justify-center gap-2 cursor-pointer ${
                        isFreeVip
                          ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'
                          : afford
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {isFreeVip ? (
                        <span>CLAIM FREE (VIP)</span>
                      ) : (
                        <>
                          {effCoins > 0 && (
                            <span className="flex items-center gap-1">
                              <Coins className="w-3.5 h-3.5" /> {effCoins.toLocaleString()}
                            </span>
                          )}
                          {effGems > 0 && (
                            <span className="flex items-center gap-1">
                              <Gem className="w-3.5 h-3.5" /> {effGems} GEMS
                            </span>
                          )}
                        </>
                      )}
                    </button>
                    {ownedCount > 0 && (
                      <button
                        type="button"
                        onClick={onGoCases}
                        className="w-full py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-display font-extrabold text-xs cursor-pointer"
                      >
                        OPEN IN CASES ({ownedCount})
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

          {(cat === 'SKINS' || cat === 'SEASONAL' || cat === 'EXCLUSIVE') &&
            SKIN_CATALOG.filter((s) => {
              if (s.coinPrice === 0) return false;
              if (cat === 'SEASONAL') return s.category === 'Seasonal';
              if (cat === 'EXCLUSIVE')
                return s.rarity === 'MYTHIC' || s.rarity === 'SECRET' || s.rarity === 'EXCLUSIVE';
              return true;
            }).map((sk) => {
              const owned = save.ownedSkinIds.includes(sk.id);
              const access = canAccessSkin(save, sk);
              const afford = save.coins >= sk.coinPrice && save.gems >= sk.gemPrice;
              return (
                <div
                  key={sk.id}
                  className="p-4 rounded-2xl bg-[#0B1120] border border-slate-800 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span
                        className="px-2 py-0.5 rounded text-[10px] font-mono-num font-bold border"
                        style={{
                          color: RARITY_CONFIG[sk.rarity].color,
                          borderColor: RARITY_CONFIG[sk.rarity].border,
                        }}
                      >
                        SUIT · {sk.rarity}
                      </span>
                      {sk.minPlayerLevel && (
                        <span className="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[10px] font-mono-num font-bold">
                          AVENGERS LV.{sk.minPlayerLevel}+
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 font-display text-lg font-bold text-white">{sk.name}</h3>
                    <p className="mt-1 text-xs text-slate-400">{sk.description}</p>
                  </div>
                  <button
                    type="button"
                    disabled={owned || !afford || !access.ok}
                    onClick={() => {
                      onBuySkin(sk.id);
                      triggerNotice(`Purchased ${sk.name}!`);
                    }}
                    className={`mt-4 w-full py-2 rounded-xl text-xs font-mono-num font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      owned
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : !access.ok
                          ? 'bg-rose-500/15 text-rose-300 border border-rose-500/35'
                          : afford
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {owned ? (
                      'OWNED'
                    ) : !access.ok ? (
                      <>
                        <Lock className="w-3.5 h-3.5" /> REQUIRES LEVEL {sk.minPlayerLevel}+
                      </>
                    ) : (
                      `${sk.coinPrice.toLocaleString()} COINS${
                        sk.gemPrice > 0 ? ` + ${sk.gemPrice} GEMS` : ''
                      }`
                    )}
                  </button>
                </div>
              );
            })}

          {(cat === 'AURAS' || cat === 'FEATURED') &&
            AURA_CATALOG.filter((a) => a.coinPrice > 0).map((au) => {
              const owned = save.ownedAuraIds.includes(au.id);
              const afford = save.coins >= au.coinPrice && save.gems >= au.gemPrice;
              return (
                <div
                  key={au.id}
                  className="p-4 rounded-2xl bg-[#0B1120] border border-amber-500/25 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span
                        className="px-2 py-0.5 rounded text-[10px] font-mono-num font-bold border flex items-center gap-1"
                        style={{
                          color: RARITY_CONFIG[au.rarity].color,
                          borderColor: RARITY_CONFIG[au.rarity].border,
                        }}
                      >
                        <Flame className="w-3 h-3" /> AURA · {au.rarity}
                      </span>
                      <span
                        className="w-4 h-4 rounded-full border border-white/30"
                        style={{ backgroundColor: au.primaryColor }}
                      />
                    </div>
                    <h3 className="mt-2 font-display text-lg font-bold text-white">{au.name}</h3>
                    <p className="mt-1 text-xs text-slate-400">{au.description}</p>
                    <div className="mt-2 text-[11px] font-mono-num text-amber-300">
                      +{Math.round(au.speedBonus * 100)}% SPD · +{au.powerBonus}% PWR
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={owned || !afford}
                    onClick={() => {
                      onBuyAura(au.id);
                      triggerNotice(`Purchased & equipped ${au.name}!`);
                    }}
                    className={`mt-4 w-full py-2 rounded-xl text-xs font-mono-num font-bold cursor-pointer ${
                      owned
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : afford
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {owned
                      ? 'OWNED'
                      : `${au.coinPrice.toLocaleString()} COINS${
                          au.gemPrice > 0 ? ` + ${au.gemPrice} GEMS` : ''
                        }`}
                  </button>
                </div>
              );
            })}

          {(cat === 'WEBS' || cat === 'EXCLUSIVE') &&
            WEB_CATALOG.filter((w) => {
              if (w.coinPrice === 0) return false;
              if (cat === 'EXCLUSIVE')
                return w.rarity === 'MYTHIC' || w.rarity === 'SECRET' || w.rarity === 'EXCLUSIVE';
              return true;
            }).map((wb) => {
              const owned = save.ownedWebIds.includes(wb.id);
              const afford = save.coins >= wb.coinPrice && save.gems >= wb.gemPrice;
              return (
                <div
                  key={wb.id}
                  className="p-4 rounded-2xl bg-[#0B1120] border border-slate-800 flex flex-col justify-between"
                >
                  <div>
                    <span
                      className="px-2 py-0.5 rounded text-[10px] font-mono-num font-bold border"
                      style={{
                        color: RARITY_CONFIG[wb.rarity].color,
                        borderColor: RARITY_CONFIG[wb.rarity].border,
                      }}
                    >
                      WEB · {wb.rarity}
                    </span>
                    <h3 className="mt-2 font-display text-lg font-bold text-white">{wb.name}</h3>
                    <p className="mt-1 text-xs text-slate-400">{wb.description}</p>
                  </div>
                  <button
                    type="button"
                    disabled={owned || !afford}
                    onClick={() => {
                      onBuyWeb(wb.id);
                      triggerNotice(`Purchased ${wb.name}!`);
                    }}
                    className={`mt-4 w-full py-2 rounded-xl text-xs font-mono-num font-bold cursor-pointer ${
                      owned
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : afford
                        ? 'bg-cyan-400 text-slate-950'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {owned
                      ? 'OWNED'
                      : `${wb.coinPrice.toLocaleString()} COINS${
                          wb.gemPrice > 0 ? ` + ${wb.gemPrice} GEMS` : ''
                        }`}
                  </button>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
};

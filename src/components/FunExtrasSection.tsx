'use client';

import { useState } from 'react';
import { Utensils, ShieldAlert, Shuffle, Copy, Check, Download } from 'lucide-react';
import type { PlateConfig } from '@/lib/types';

interface FunExtrasSectionProps {
  defaultName: string;
  onGeneratePlateCard: (plate: PlateConfig, name: string) => void;
}

const EXCUSES = [
  'Ammu, ami bashay-i achi—just laptop-er screen-e chhader BBQ party dekhtesi. Dhua nai, noise nai!',
  'Sir-er 31st night special group project meeting chalteche Zoom-e, chicken na khaile mark katbe!',
  'Outer world-e traffic jam & smog, tai virtual Dhaka rooftop-e safe ৳0 BBQ join korsi.',
  'Dost der sathe online fireworks dekhtesi—zero bKash chanda, 100% pure friendship!',
  'Basha theke ber hoite mana koreso tai ami phone-ei koylay batash dicchi. Happy 2027!',
  'Ami actually nutrition research kortesi: BBQ chicken + green chutney vitamin count!',
];

export function FunExtrasSection({
  defaultName,
  onGeneratePlateCard,
}: FunExtrasSectionProps) {
  const [tab, setTab] = useState<'plate' | 'excuse'>('plate');
  const [plate, setPlate] = useState<PlateConfig>({
    glaze: 'Naga Fire',
    parathaCount: 2,
    chutney: true,
    salad: true,
    lime: true,
    coldDrink: true,
    spiceLevel: 4,
  });
  const [plateName, setPlateName] = useState('');
  const [excuseIdx, setExcuseIdx] = useState(0);
  const [copiedExcuse, setCopiedExcuse] = useState(false);

  const shuffleExcuse = () => {
    setExcuseIdx((prev) => (prev + 1 + Math.floor(Math.random() * (EXCUSES.length - 1))) % EXCUSES.length);
  };

  const copyExcuse = async () => {
    try {
      await navigator.clipboard.writeText(EXCUSES[excuseIdx]);
      setCopiedExcuse(true);
      setTimeout(() => setCopiedExcuse(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <section id="extras" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="rounded-3xl border border-white/10 bg-charcoal/90 p-5 shadow-2xl sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-gold">
              Bonus Rooftop Fun
            </span>
            <h2 className="mt-1 font-display text-3xl font-extrabold uppercase tracking-wide text-cream sm:text-4xl">
              BBQ Plate &amp; Excuse Generator
            </h2>
          </div>

          <div className="inline-flex rounded-full border border-white/15 bg-night p-1">
            <button
              type="button"
              onClick={() => setTab('plate')}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
                tab === 'plate' ? 'bg-ember text-[#180A04]' : 'text-cream/80 hover:text-cream'
              }`}
            >
              <Utensils className="h-3.5 w-3.5" />
              Build BBQ Plate
            </button>
            <button
              type="button"
              onClick={() => setTab('excuse')}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
                tab === 'excuse' ? 'bg-gold text-[#140E02]' : 'text-cream/80 hover:text-cream'
              }`}
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              Excuse Generator
            </button>
          </div>
        </div>

        {tab === 'plate' ? (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-night lg:col-span-5">
              <img
                src="/images/stage-served.png"
                alt="Dhaka BBQ chicken leg quarter with flaky parathas, green chutney, salad, and chilled cola"
                className="aspect-[4/3] w-full object-cover"
              />
              <div className="flex items-center justify-between border-t border-white/10 px-4 py-3 text-xs font-bold">
                <span className="text-cream/85">{plate.glaze} • {plate.parathaCount}× Paratha</span>
                <span className="font-mono text-emerald-400">BILL: ৳0</span>
              </div>
            </div>

            <div className="space-y-4 lg:col-span-7">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="plate-name"
                    className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-cream/80"
                  >
                    Name on Plate Receipt
                  </label>
                  <input
                    id="plate-name"
                    type="text"
                    value={plateName}
                    onChange={(e) => setPlateName(e.target.value)}
                    placeholder={defaultName || 'e.g., Foodie Bhai'}
                    maxLength={28}
                    className="w-full rounded-xl border border-white/15 bg-night px-3.5 py-2.5 text-sm text-cream placeholder:text-cream/35 focus:border-ember focus:outline-none"
                  />
                </div>

                <div>
                  <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-cream/80">
                    Paratha Count
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {([1, 2, 3] as const).map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setPlate((p) => ({ ...p, parathaCount: cnt }))}
                        className={`rounded-xl border py-2.5 text-xs font-extrabold transition ${
                          plate.parathaCount === cnt
                            ? 'border-gold bg-gold text-[#140E02]'
                            : 'border-white/15 bg-night text-cream'
                        }`}
                      >
                        {cnt}× Paratha
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-cream/80">
                  Chicken Glaze
                </span>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {(['Tandoori Classic', 'Naga Fire', 'Honey Garlic Butter'] as const).map((gl) => (
                    <button
                      key={gl}
                      type="button"
                      onClick={() => setPlate((p) => ({ ...p, glaze: gl }))}
                      className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                        plate.glaze === gl
                          ? 'border-ember bg-ember/20 text-cream'
                          : 'border-white/10 bg-night text-cream/75 hover:border-white/30'
                      }`}
                    >
                      {gl}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-cream/80">
                  Add Sides
                </span>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ['chutney', 'Green Chutney'],
                      ['salad', 'Onion & Cucumber Salad'],
                      ['lime', 'Charred Lime'],
                      ['coldDrink', 'Chilled Cold Drink'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setPlate((p) => ({ ...p, [key]: !p[key] }))}
                      className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                        plate[key]
                          ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                          : 'border-white/15 bg-night text-cream/60'
                      }`}
                    >
                      {plate[key] ? '✓ ' : '+ '}
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-cream/80">
                  <span>Dhaka Spice Level</span>
                  <span className="text-ember">{'🔥'.repeat(plate.spiceLevel)}</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={plate.spiceLevel}
                  onChange={(e) =>
                    setPlate((p) => ({
                      ...p,
                      spiceLevel: Number(e.target.value) as PlateConfig['spiceLevel'],
                    }))
                  }
                  className="w-full accent-[#FF6428]"
                />
              </div>

              <button
                type="button"
                onClick={() => onGeneratePlateCard(plate, plateName || defaultName || 'Dhaka Foodie')}
                className="btn-3d-ember inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ember px-5 py-3.5 text-sm font-extrabold uppercase tracking-wide text-[#180A04]"
              >
                <Download className="h-4 w-4" />
                Download My Virtual BBQ Plate Card
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-gold/35 bg-night/85 p-6 text-center sm:p-8">
            <span className="text-xs font-bold uppercase tracking-widest text-gold">
              When Parents Say &ldquo;31st Night-e Ber Hoba Na&rdquo;
            </span>
            <p className="mx-auto mt-4 max-w-2xl font-bangla text-lg font-semibold leading-relaxed text-cream sm:text-2xl">
              &ldquo;{EXCUSES[excuseIdx]}&rdquo;
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={shuffleExcuse}
                className="btn-3d-gold inline-flex items-center gap-2 rounded-xl px-5 py-3 text-xs font-extrabold uppercase tracking-wide"
              >
                <Shuffle className="h-4 w-4" />
                Next Excuse
              </button>
              <button
                type="button"
                onClick={copyExcuse}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-charcoal px-5 py-3 text-xs font-bold text-cream transition hover:border-gold"
              >
                {copiedExcuse ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-400" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 text-gold" />
                    Copy Excuse
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

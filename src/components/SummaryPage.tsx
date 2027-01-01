import type { RawRecord } from '@/types';
import { getAgentStats } from '@/lib/correctness';

/** Integer axis ticks with at most about seven gridlines. */
function buildTicks(maximum: number): number[] {
  if (maximum <= 0) return [0];
  const step = Math.max(1, Math.ceil(maximum / 6));
  const ticks: number[] = [];
  for (let tick = 0; tick < maximum; tick += step) ticks.push(tick);
  ticks.push(maximum);
  return ticks;
}

/**
 * Summary statistics page: one column per agent, with the bar height showing
 * how many of the questions that agent answered correctly.
 */
export function SummaryPage({ records }: { records: RawRecord[] }) {
  const total = records.length;
  const stats = getAgentStats(records);

  if (total === 0) {
    return (
      <section className='rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-7'>
        <h2 className='font-serif text-xl font-semibold leading-tight text-ink'>
          Correct answers by agent
        </h2>
        <p className='mt-2 text-sm text-ink-soft'>No questions are available to summarise.</p>
      </section>
    );
  }

  const ticks = buildTicks(total);
  const chartDescription = `Correct answers by agent: ${stats
    .map((stat) => `${stat.agent.name} ${stat.correct} of ${total}`)
    .join('; ')}.`;

  return (
    <section aria-label='Summary statistics'>
      <div className='rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-7'>
        <div className='flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1'>
          <h2 className='font-serif text-xl font-semibold leading-tight text-ink'>
            Correct answers by agent
          </h2>
          <p className='text-xs text-ink-faint'>
            {total} {total === 1 ? 'question' : 'questions'}
          </p>
        </div>

        <p className='mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft'>
          An answer counts as correct when it matches the ground truth, ignoring case and
          surrounding whitespace. Explanations are ignored.
        </p>

        <figure className='mt-8' aria-label={chartDescription}>
          <div className='flex gap-2'>
            {/* Y-axis labels, positioned to match the gridlines. */}
            <div className='relative mt-7 h-72 w-7 shrink-0' aria-hidden='true'>
              {ticks.map((tick) => (
                <span
                  key={tick}
                  className='absolute right-0 translate-y-1/2 text-[11px] leading-none tabular-nums text-ink-faint'
                  style={{ bottom: `${(tick / total) * 100}%` }}
                >
                  {tick}
                </span>
              ))}
            </div>

            <div className='min-w-0 flex-1'>
              <div className='relative mt-7 h-72'>
                {/* Horizontal guides sit behind the bars. */}
                {ticks.map((tick) => (
                  <div
                    key={tick}
                    aria-hidden='true'
                    className='absolute inset-x-0 h-px bg-line'
                    style={{ bottom: `${(tick / total) * 100}%` }}
                  />
                ))}

                <div className='absolute inset-0 flex items-end justify-around gap-3 px-1 sm:gap-8'>
                  {stats.map((stat) => (
                    <div
                      key={stat.agent.key}
                      className='flex h-full min-w-0 flex-1 items-end justify-center'
                    >
                      <div
                        className='relative w-full max-w-[4rem]'
                        style={{ height: `${(stat.correct / total) * 100}%` }}
                      >
                        {/* Direct label in the space reserved by the top margin. */}
                        <span className='absolute inset-x-0 -top-6 text-center text-sm font-semibold tabular-nums leading-5 text-ink'>
                          {stat.correct}
                        </span>
                        <div className='h-full w-full rounded-t-lg bg-chart-fill transition-[height] duration-500 ease-out motion-reduce:transition-none' />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className='mt-3 flex justify-around gap-3 px-1 text-center sm:gap-8'>
                {stats.map((stat) => (
                  <div key={stat.agent.key} className='min-w-0 flex-1'>
                    <p className='text-xs font-semibold leading-tight text-ink sm:text-sm'>
                      {stat.agent.name}
                    </p>
                    <p className='mt-0.5 text-[11px] leading-tight text-ink-faint sm:text-xs'>
                      {stat.correct} of {total}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </figure>

        <p className='mt-6 text-xs leading-relaxed text-ink-faint'>
          Questions with a missing agent answer or a missing ground truth answer cannot be
          correct and do not contribute to the bars.
        </p>
      </div>
    </section>
  );
}

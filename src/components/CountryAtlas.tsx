import { useEffect, useMemo, useState } from "react";
import type { CountryNews, CountryNewsFile } from "../data/deep/display.ts";
import { Globe, type GlobeArc, type GlobeMark } from "./Globe.tsx";
import { Her } from "./Her.tsx";
import { living, type LivingKey } from "../data/living.ts";

export type AtlasCountry = {
  iso3: string;
  numeric: string;
  name: string;
  point: [number, number];
  population: number;
  /** Her life today, Jev's likeliest grade. */
  today: LivingKey | null;
  /** Over the dealt futures: the share of futures in each grade in 2100, and how it was hit. */
  grades: number[] | null;
  hits: { ruined: number; war: number; touched: number } | null;
  /** The countries whose wars, breakdowns, cuts and catastrophes reached it most often, and in how many futures. */
  from: { iso3: string; count: number }[];
  neighbours: { iso3: string; km: number }[];
  alliances: string[];
  exportTo: string[];
  importFrom: string[];
  research: number | null;
  warheads: number | null;
  /** The Wikipedia rows these ties are read from. */
  quotes: { text: string; article: string; url: string }[];
};
const toneColor = { good: "#1f9d6b", bad: "#c2462e", neutral: "#8a8a8a" };

const percent = (share: number): string => `${Math.round(share * 100)}%`;
/** The grade a country gets most often over the futures. */
const mostOften = ({
  shares,
  grades,
}: {
  shares: number[] | null;
  grades: LivingKey[];
}): LivingKey | null =>
  shares === null
    ? null
    : grades[
        shares.reduce(
          (top, share, index) => (share > shares[top] ? index : top),
          0,
        )
      ];
const people = (count: number): string =>
  count >= 1e9
    ? `${(count / 1e9).toFixed(1)} billion`
    : count >= 1e6
      ? `${(count / 1e6).toFixed(count >= 1e8 ? 0 : 1)} million`
      : count.toLocaleString("en-US");

/**
 * Every country on a globe, coloured by how a woman of the low or middle class most often lives there in 2100 across
 * the dealt futures. A click shows the country's ties (borders, alliances, trade partners) and draws arcs from the
 * countries whose wars and catastrophes reached it most often.
 */
export function CountryAtlas({
  countries,
  grades,
  futures,
}: {
  countries: AtlasCountry[];
  grades: LivingKey[];
  futures: number;
}) {
  const [picked, setPicked] = useState<{ id: string; name: string } | null>(
    null,
  );
  const byNumeric = useMemo(
    () => new Map(countries.map((country) => [country.numeric, country])),
    [countries],
  );
  const byIso3 = useMemo(
    () => new Map(countries.map((country) => [country.iso3, country])),
    [countries],
  );
  const nameOf = (iso3: string): string => byIso3.get(iso3)?.name ?? iso3;
  const fills = useMemo(() => {
    const colours: Record<string, string> = {};
    for (const country of countries) {
      const grade = mostOften({ shares: country.grades, grades: grades });
      if (grade !== null) colours[country.numeric] = living[grade].color;
    }
    return colours;
  }, [countries, grades]);
  const todayFills = useMemo(
    () =>
      Object.fromEntries(
        countries.flatMap((country) =>
          country.today === null
            ? []
            : [[country.numeric, living[country.today].color]],
        ),
      ),
    [countries],
  );
  // How many people live in each grade, today and in 2100 (over the futures), counted with today's populations.
  const byGrade = useMemo(() => {
    const today = grades.map((grade) =>
      countries.reduce(
        (sum, country) =>
          sum + (country.today === grade ? country.population : 0),
        0,
      ),
    );
    const later = grades.map((_, index) =>
      countries.reduce(
        (sum, country) =>
          sum + (country.grades?.[index] ?? 0) * country.population,
        0,
      ),
    );
    const share = (counts: number[]): number[] => {
      const total = counts.reduce((sum, count) => sum + count, 0);
      return counts.map((count) => (total === 0 ? 0 : count / total));
    };
    return { today: share(today), later: share(later) };
  }, [countries, grades]);
  const card = picked === null ? undefined : byNumeric.get(picked.id);
  const sources = (card?.from ?? []).flatMap((entry) => {
    const country = byIso3.get(entry.iso3);
    return country === undefined
      ? []
      : [{ country: country, count: entry.count }];
  });
  const marks: GlobeMark[] =
    card === undefined
      ? []
      : [
          {
            place: card.numeric,
            point: card.point,
            share: null,
            label: card.name,
          },
          ...sources
            .slice(0, 6)
            .map(({ country, count }) => ({
              place: country.numeric,
              point: country.point,
              share: count / futures,
              label: country.name,
            })),
        ];
  const arcs: GlobeArc[] =
    card === undefined
      ? []
      : sources
          .slice(0, 8)
          .map(({ country }) => ({ from: country.point, to: card.point }));
  const ranked = [...countries]
    .filter((country) => country.grades !== null)
    .sort((a, b) => b.population - a.population);

  const own: GlobeMark[] =
    card === undefined
      ? []
      : [
          {
            place: card.numeric,
            point: card.point,
            share: null,
            label: card.name,
          },
        ];
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 md:grid-cols-2">
        <figure className="flex flex-col items-center gap-1">
          <figcaption className="text-sm font-semibold">Today</figcaption>
          <div className="w-full max-w-[480px]">
            <Globe
              marks={own}
              arcs={[]}
              color="#c2410c"
              focus={card?.point ?? null}
              spin={picked === null}
              onPick={setPicked}
              fills={todayFills}
              picked={picked?.id ?? null}
              dots={1}
            />
          </div>
        </figure>
        <figure className="flex flex-col items-center gap-1">
          <figcaption className="text-sm font-semibold">
            2100{" "}
            <span className="font-normal muted">
              · most often over {futures.toLocaleString("en-US")} futures
            </span>
          </figcaption>
          <div className="w-full max-w-[480px]">
            <Globe
              marks={marks}
              arcs={arcs}
              color="#c2410c"
              focus={card?.point ?? null}
              spin={picked === null}
              onPick={setPicked}
              fills={fills}
              picked={picked?.id ?? null}
              dots={1}
            />
          </div>
        </figure>
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs muted">
          {grades.map((key) => (
            <span key={key} title={living[key].text} className="cursor-help">
              <span
                className="square mr-1"
                style={{ background: living[key].color }}
              />
              {living[key].name}
            </span>
          ))}
        </div>
        <p className="text-xs muted">
          People by how <Her>she</Her> lives, today and in 2100 (today's
          populations)
        </p>
        {[
          { name: "Today", shares: byGrade.today },
          { name: "2100", shares: byGrade.later },
        ].map((row) => (
          <div
            key={row.name}
            className="grid grid-cols-[3rem_minmax(0,1fr)] items-center gap-2 text-xs"
          >
            <span className="font-semibold">{row.name}</span>
            <span className="flex h-5 overflow-hidden rounded">
              {row.shares.map((share, index) =>
                share <= 0 ? null : (
                  <span
                    key={grades[index]}
                    className="flex items-center overflow-hidden whitespace-nowrap px-1 tabular"
                    title={`${living[grades[index]].name}: ${percent(share)}`}
                    style={{
                      width: `${share * 100}%`,
                      background: living[grades[index]].color,
                      color: living[grades[index]].ink,
                    }}
                  >
                    {share >= 0.06 ? percent(share) : ""}
                  </span>
                ),
              )}
            </span>
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="mx-auto flex w-full max-w-[560px] flex-col gap-2">
          <Card
            card={card}
            picked={picked}
            grades={grades}
            futures={futures}
            nameOf={nameOf}
            sources={sources.map(({ country, count }) => ({
              name: country.name,
              count: count,
            }))}
          />
        </div>
        <div className="flex min-w-0 flex-col">
          <div className="grid grid-cols-[minmax(0,1fr)_5rem_minmax(5rem,10rem)_3rem] items-center gap-x-3 pb-1 text-xs muted">
            <span>Country</span>
            <span>Today</span>
            <span>2100, share of futures</span>
            <span className="text-right">Struck</span>
          </div>
          <ol className="flex max-h-[44rem] flex-col overflow-y-auto">
            {ranked.map((country) => (
              <li key={country.iso3}>
                <button
                  type="button"
                  className="grid w-full grid-cols-[minmax(0,1fr)_5rem_minmax(5rem,10rem)_3rem] items-center gap-x-3 border-b py-1 text-left text-sm hover:bg-[var(--surface-2)]"
                  style={{ borderColor: "var(--line)" }}
                  onClick={() =>
                    setPicked({ id: country.numeric, name: country.name })
                  }
                >
                  <span className="truncate">
                    {country.name}{" "}
                    <span className="tabular text-xs muted">
                      {people(country.population)}
                    </span>
                  </span>
                  <span>
                    {country.today === null ? (
                      ""
                    ) : (
                      <span
                        className="rounded px-1.5 py-0.5 text-xs"
                        style={{
                          background: living[country.today].color,
                          color: living[country.today].ink,
                        }}
                      >
                        {living[country.today].name}
                      </span>
                    )}
                  </span>
                  <span
                    className="flex h-3 overflow-hidden rounded"
                    title="Her life in 2100, share of the dealt futures"
                  >
                    {(country.grades ?? []).map((share, index) => (
                      <span
                        key={grades[index]}
                        style={{
                          width: `${share * 100}%`,
                          background: living[grades[index]].color,
                        }}
                      />
                    ))}
                  </span>
                  <span className="tabular text-right text-xs">
                    {country.hits === null ? "" : percent(country.hits.ruined)}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}

/** A country's local news, fetched when it is opened. */
function useNews({ iso3 }: { iso3: string | null }): CountryNewsFile | null {
  const [file, setFile] = useState<CountryNewsFile | null>(null);
  useEffect(() => {
    if (iso3 === null) return;
    let live = true;
    void fetch(`/deep/countries/${iso3}.json`)
      .then((response) =>
        response.ok ? (response.json() as Promise<CountryNewsFile>) : null,
      )
      .then((loaded) => {
        if (live) setFile(loaded);
      });
    return () => {
      live = false;
    };
  }, [iso3]);
  return file !== null && file.iso3 === iso3 ? file : null;
}

function NewsRow({ entry }: { entry: CountryNews }) {
  return (
    <div className="contents">
      <dt>
        <details>
          <summary className="cursor-pointer">
            <span
              className="square mr-1"
              style={{
                background: toneColor[entry.tone],
                width: "0.45rem",
                height: "0.45rem",
              }}
            />
            {entry.name}
          </summary>
          {entry.quotes.map((quote) => (
            <span key={quote.text} className="mt-0.5 block muted">
              {quote.row ? quote.text : `“${quote.text}”`}{" "}
              <a className="underline" href={quote.url}>
                {quote.article}
              </a>
            </span>
          ))}
        </details>
      </dt>
      <dd className="tabular text-right">
        {percent(entry.with)} · {percent(entry.without)}
      </dd>
    </div>
  );
}

function Card({
  card,
  picked,
  grades,
  futures,
  nameOf,
  sources,
}: {
  card: AtlasCountry | undefined;
  picked: { id: string; name: string } | null;
  grades: LivingKey[];
  futures: number;
  nameOf: (iso3: string) => string;
  sources: { name: string; count: number }[];
}) {
  const news = useNews({ iso3: card?.iso3 ?? null });
  if (card === undefined)
    return (
      <div
        className="min-h-20 rounded-md p-3 text-sm"
        style={{ background: "var(--surface-2)" }}
      >
        <p className="muted">
          {picked !== null
            ? `${picked.name}: not asked, fewer than a million people`
            : "Pick a country on the globe or in the list"}
        </p>
      </div>
    );
  return (
    <div
      className="rounded-md p-3 text-sm"
      style={{ background: "var(--surface-2)" }}
    >
      <p className="font-semibold">{card.name}</p>
      <p className="tabular text-xs muted">{people(card.population)} people</p>
      {news !== null && news.news.length > 0 && (
        <div className="mt-2 text-xs">
          <p className="font-semibold">
            What it is going through · Jev's chance by 2100, with
            superintelligence and without
          </p>
          <dl className="mt-1 grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1">
            {news.news
              .filter((entry) => entry.own)
              .map((entry) => (
                <NewsRow key={entry.name} entry={entry} />
              ))}
          </dl>
          {news.news.some((entry) => !entry.own) && (
            <details className="mt-1">
              <summary className="cursor-pointer muted">
                Asked of every country: debt, prices, health, food, power,
                school, rule
              </summary>
              <dl className="mt-1 grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1">
                {news.news
                  .filter((entry) => !entry.own)
                  .map((entry) => (
                    <NewsRow key={entry.name} entry={entry} />
                  ))}
              </dl>
            </details>
          )}
        </div>
      )}
      {card.today !== null && (
        <p className="mt-2 text-xs">
          <span className="font-semibold">
            <Her>Her</Her> life today:
          </span>{" "}
          <span
            className="rounded px-1.5 py-0.5"
            style={{
              background: living[card.today].color,
              color: living[card.today].ink,
            }}
          >
            {living[card.today].name}
          </span>
        </p>
      )}
      {card.grades !== null && (
        <div className="mt-2 text-xs">
          <p className="font-semibold">
            <Her>Her</Her> life in 2100, over {futures.toLocaleString("en-US")}{" "}
            futures
          </p>
          <div className="mt-1 flex h-3 w-full overflow-hidden rounded">
            {card.grades.map((share, index) => (
              <div
                key={grades[index]}
                style={{
                  width: `${share * 100}%`,
                  background: living[grades[index]].color,
                }}
              />
            ))}
          </div>
          <p className="mt-0.5 muted">
            {card.grades
              .map((share, index) => ({ share: share, grade: grades[index] }))
              .filter((entry) => entry.share > 0)
              .map(
                (entry) =>
                  `${living[entry.grade].name} ${percent(entry.share)}`,
              )
              .join(" · ")}
          </p>
        </div>
      )}
      {card.hits !== null && (
        <p className="mt-2 text-xs">
          Struck among the hardest by a catastrophe in{" "}
          {percent(card.hits.ruined)} of futures; at war or broken down in{" "}
          {percent(card.hits.war)}; suffering what happens elsewhere in{" "}
          {percent(card.hits.touched)}.
        </p>
      )}
      {sources.length > 0 && (
        <p className="mt-1 text-xs">
          <span className="font-semibold">
            Reached most often by events in:
          </span>{" "}
          {sources
            .slice(0, 8)
            .map(
              (source) => `${source.name} (${percent(source.count / futures)})`,
            )
            .join(", ")}
        </p>
      )}
      <div className="mt-2 flex flex-col gap-0.5 text-xs">
        {card.neighbours.length > 0 && (
          <p>
            <span className="muted">Land borders:</span>{" "}
            {card.neighbours
              .map(
                (entry) =>
                  `${nameOf(entry.iso3)} ${entry.km.toLocaleString("en-US")} km`,
              )
              .join(", ")}
          </p>
        )}
        {card.alliances.length > 0 && (
          <p>
            <span className="muted">Alliances:</span>{" "}
            {card.alliances.join(", ")}
          </p>
        )}
        {card.exportTo.length > 0 && (
          <p>
            <span className="muted">Leading export market:</span>{" "}
            {card.exportTo.map(nameOf).join(", ")} ·{" "}
            <span className="muted">leading import source:</span>{" "}
            {card.importFrom.map(nameOf).join(", ")}
          </p>
        )}
        {card.research !== null && (
          <p>
            <span className="muted">Research and development:</span> $
            {card.research.toLocaleString("en-US")} billion a year
          </p>
        )}
        {card.warheads !== null && card.warheads > 0 && (
          <p>
            <span className="muted">Nuclear warheads:</span>{" "}
            {card.warheads.toLocaleString("en-US")}
          </p>
        )}
      </div>
      {card.quotes.length > 0 && (
        <details className="mt-2 text-xs">
          <summary className="cursor-pointer muted">The Wikipedia rows</summary>
          {card.quotes.map((quote) => (
            <p key={quote.text} className="mt-1">
              “{quote.text}”{" "}
              <a className="muted underline" href={quote.url}>
                {quote.article}
              </a>
            </p>
          ))}
        </details>
      )}
    </div>
  );
}

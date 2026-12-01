"use client";
// The Entourage, laid out like the printed programme: paired roles face each other across the centre
// (left side right-aligned, right side left-aligned), the sponsor and bearer trios sit side by side,
// and singles are centred. Only Approved people are shown.
import { siteEntourage, customGroups, honorTitleOf, titleFor, type Group as GroupKey } from "@/lib/entourage";
import { useWedding } from "./WeddingProvider";
import Photo from "./Photo";

type Col = { title?: string; names: string[] };

const Names = ({ names }: { names: string[] }) => (
  <ul className="ent-names">{names.map((n, i) => <li key={n + i} style={{ ["--i" as string]: i }}>{n}</li>)}</ul>
);

/** Two roles facing each other; one alone is centred. */
function Pair({ left, right }: { left?: Col; right?: Col }) {
  const cols = [left, right].filter((c): c is Col => !!c?.names.length);
  if (!cols.length) return null;
  if (cols.length === 1) return <Single col={cols[0]} />;
  return (
    <div className="ent-row ent-pair reveal">
      {cols.map((c, i) => (
        <div key={i} className={`ent-col ${i === 0 ? "is-left" : "is-right"}`}>
          {c.title && <h3 className="ent-role">{c.title}</h3>}
          <Names names={c.names} />
        </div>
      ))}
    </div>
  );
}

/** One heading over two mirrored name columns (Principal Sponsors: ninongs | ninangs). */
function Split({ title, left, right }: { title: string; left: string[]; right: string[] }) {
  if (!left.length && !right.length) return null;
  // only one side filled in (e.g. everyone entered as "Principal Sponsor"): still two columns, split evenly
  if (!left.length || !right.length) {
    const all = left.length ? left : right;
    const half = Math.ceil(all.length / 2);
    if (all.length > 1) [left, right] = [all.slice(0, half), all.slice(half)];
  }
  if (!right.length) return <Single col={{ title, names: left }} />;
  return (
    <div className="ent-row ent-split reveal">
      <h3 className="ent-role">{title}</h3>
      <div className="ent-split-cols">
        <div className="ent-col is-left"><Names names={left} /></div>
        <div className="ent-col is-right"><Names names={right} /></div>
      </div>
    </div>
  );
}

/** Up to three roles side by side, each centred (two per row on phones). */
function Trio({ cols }: { cols: Col[] }) {
  const shown = cols.filter((c) => c.names.length);
  if (!shown.length) return null;
  if (shown.length === 1) return <Single col={shown[0]} />;
  return (
    <div className={`ent-row ent-trio ent-n${shown.length} reveal`}>
      {shown.map((c) => (
        <div key={c.title} className="ent-col">
          <h3 className="ent-role">{c.title}</h3>
          <Names names={c.names} />
        </div>
      ))}
    </div>
  );
}

function Single({ col }: { col: Col }) {
  return (
    <div className="ent-row ent-single reveal">
      <div className="ent-col">
        {col.title && <h3 className="ent-role">{col.title}</h3>}
        <Names names={col.names} />
      </div>
    </div>
  );
}

const BEARER_ORDER = ["Bible Bearer", "Ring Bearer", "Coin Bearer"];

export default function Entourage() {
  const wedding = useWedding();
  // only people who said yes (Approved in the Invites sheet) are shown
  const g = siteEntourage(wedding.invites, wedding.customRoles);
  if (!Object.values(g).some((l) => l.length)) return null;
  const names = (k: GroupKey) => g[k].map((m) => m.invite.name);
  // a heading in the singular for one person, plural for more: "Maid of Honor" / "Maids of Honor"
  const col = (singular: string, k: GroupKey): Col => ({ title: titleFor(singular, g[k].length), names: names(k) });

  // bearers: Bible, Ring, Coin first (in that order), then any other bearer title
  const bearerTitles = [...new Set([...BEARER_ORDER, ...g.bearers.map((m) => m.sub ?? "Bearer")])];
  const bearers: Col[] = bearerTitles.map((t) => ({ title: titleFor(t, g.bearers.filter((m) => (m.sub ?? "Bearer") === t).length), names: g.bearers.filter((m) => (m.sub ?? "Bearer") === t).map((m) => m.invite.name) }));
  const extra = customGroups(g.custom, wedding.customRoles).map((c) => ({ title: c.label, names: c.members.map((m) => m.invite.name) }));
  const chunks = <T,>(a: T[], n: number) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

  return (
    <section id="entourage" className="sec-dark">
      <div className="ent-hero">
        <div className="bg-photo kenburns"><Photo name="entourage" alt="" /></div>
        <div className="shade" />
      </div>
      <div className="section entourage">
        <div className="container ent-wrap">
          <header className="ent-head reveal">
            <h2 className="ent-heading">The Entourage</h2>
            {wedding.entourageFamilies && <p className="ent-families">{wedding.entourageFamilies}</p>}
          </header>

          <Pair left={{ title: "Parents of the Groom", names: names("parentsGroom") }} right={{ title: "Parents of the Bride", names: names("parentsBride") }} />
          <Split title="Principal Sponsors" left={names("ninongs")} right={names("ninangs")} />
          <Trio cols={[col("Candle Sponsor", "candleSponsors"), col("Veil Sponsor", "veilSponsors"), col("Cord Sponsor", "cordSponsors")]} />
          <Pair left={col("Best Man", "bestMan")} right={col(honorTitleOf(wedding), "maidOfHonor")} />
          <Pair left={col("Groomsman", "groomSquad")} right={col("Bridesmaid", "brideSquad")} />
          <Pair left={col("Junior Groomsman", "juniorGroomsmen")} right={col("Junior Bridesmaid", "juniorBridesmaids")} />
          {chunks(bearers.filter((b) => b.names.length), 3).map((row, i) => <Trio key={`b${i}`} cols={row} />)}
          {g.flowerGirls.length > 0 && <Single col={col("Flower Girl", "flowerGirls")} />}
          {chunks(extra, 3).map((row, i) => <Trio key={`x${i}`} cols={row} />)}
        </div>
      </div>
    </section>
  );
}

"use client";

import { useMemo, useState } from "react";
import Dialog from "@/components/ui/Dialog";
import { ui } from "@/components/ui/classes";
import type { OfferOutcome } from "@/engine/peaceOffers";
import type { GameState, MapIndex, ShownEnd } from "@/engine/types";
import { otherSide } from "@/engine/warEnd";
import { answering, castOf, clashes, settlementOf, settlesWar, shownOf, type OrderedEnd } from "@/engine/warWord";
import { together } from "@/engine/withdrawal";
import { useI18n } from "@/i18n/useI18n";
import { NAMED_FOR_GOOD, usePeaceLand } from "./PeaceLand";

interface EndWarDialogProps {
  state: GameState;
  index: MapIndex | null;
  /** What the turn's orders were read to do: each act that ends a war or hands land over (engine/warWord.ts orderedEnds). */
  ends: OrderedEnd[];
  /** The acts the player said yes to, by id: none is a no to all. The turn goes out with the answer. */
  onAnswer: (yes: ReadonlySet<string>) => void;
  /** Back to the orders: nothing answered and nothing sent. */
  onClose: () => void;
}

const TITLES = { surrender: "endWar.titleSurrender", truce: "endWar.titleTruce", withdraw: "endWar.titleWithdraw", ask: "endWar.titleAsk", cede: "endWar.titleCede", terms: "endWar.title", peace: "endWar.title", passage: "endWar.title" } as const;
const YES = { surrender: "endWar.yesSurrender", truce: "endWar.yesTruce", withdraw: "endWar.yesWithdraw", ask: "endWar.yesAsk", cede: "endWar.yesCede", terms: "endWar.yes", peace: "endWar.yes", passage: "endWar.yes" } as const;

/**
 * Asked before a turn whose orders read as a surrender, the enemy's terms accepted, its offer taken, a peace asked for that
 * costs more than its order says, troops out of land they hold, or land of the player's own given up: none of it can be taken
 * back, and the words may have meant something else ("Surrender, Germany, or we will burn Berlin"). A line an act, with its own
 * yes or no: how the order was read, the order itself, and what it costs in land, read from the settlement the engine would
 * make. A yes does what its line shows and nothing beside it, so what a withdrawal makes of a war is told with the others as
 * they are answered: what stands here when the turn goes out is what the engine does. One act has two buttons. Of several each
 * is answered by the player itself, none beforehand, and the turn goes out once every line has its yes or no; a yes sets a line
 * that cannot be done beside it to no, where the player sees it (engine/warWord.ts clashes).
 *
 * It mostly opens because an order was misread (PM, 22 December 2026). So the button that cannot be undone is never the one
 * that stands out: where a surrender or the player's own land is asked about, "no" does, and elsewhere neither. No key means
 * yes either: Escape goes back to the orders, and Enter does nothing until the player has moved to a button itself
 * (ui/Dialog.tsx has the focus).
 */
export default function EndWarDialog({ state, index, ends, onAnswer, onClose }: EndWarDialogProps) {
  const { t, text } = useI18n();
  const { landLines, landList } = usePeaceLand(state, index);
  const several = ends.length > 1;
  const act = several ? undefined : ends[0]?.how;
  const grave = ends.some((e) => e.how === "surrender" || e.how === "cede");
  const [answers, setAnswers] = useState<ReadonlyMap<string, boolean>>(() => new Map());
  /** The acts done as the answers stand; the one act of a window with its two buttons is told as its yes would do it. */
  const meant = (e: OrderedEnd) => !several || answers.get(e.id) === true;
  const open = several ? ends.filter((e) => !answers.has(e.id)).length : 0;
  const regions = index?.regions ?? null;

  /** What each act costs in land, and which of them cannot both be done. */
  const { costs, against, settled } = useMemo(() => {
    const cost = (e: OrderedEnd): OfferOutcome | null => {
      const { withdrawal, cession } = e;
      if (withdrawal) return { ceded: [], back: withdrawal.land.map((id) => ({ id, from: state.player, to: state.regions[id].owner })), left: [] };
      if (cession) return { ceded: cession.regions.map((id) => ({ id, from: state.player, to: cession.to })), back: [], left: [] };
      return settlementOf(state, e, regions);
    };
    const shown = new Map<string, ShownEnd>(ends.map((e) => [e.id, shownOf(state, e, regions)]));
    return {
      costs: new Map(ends.map((e) => [e.id, cost(e)])),
      against: new Map(ends.map((e) => [e.id, ends.filter((x) => clashes(state, e, x, (y) => shown.get(y.id)!)).map((x) => x.id)])),
      /** The acts that stop their war: a ceasefire, or a peace that ends it for the player. */
      settled: ends.filter((e) => e.war && (e.how === "truce" || settlesWar(state, e.how, shown.get(e.id)!))),
    };
  }, [state, regions, ends]);

  const name = (tag: string) => text(state.countries[tag]?.name ?? tag);
  /** What a withdrawal makes of a war, together with the others meant: several may leave all the land none leaves alone. */
  const leaving = (e: OrderedEnd) => {
    const beside = settled.filter(meant);
    // A war that another act stops, or ends, is not stopped by this one; a peace that may be refused leaves it to do so.
    const wars = (shownOf(state, e, regions, castOf(ends.filter(meant))).wars ?? []).filter((w) => !beside.some((x) => x.war?.id === w.war && x.how !== "ask" && (x.how !== "truce" || w.act !== "leave")));
    if (wars.some((w) => w.act === "leave")) return t("endWar.how.withdraw.leave");
    if (wars.length) return t("endWar.how.withdraw");
    const quiet = beside.some((x) => x.war?.id === e.war?.id && (x.how !== "ask" || x.ask?.beaten));
    return t(e.war && !quiet && !(e.war.truce && e.war.truce.until > state.date) ? "endWar.how.withdraw.on" : "endWar.how.withdraw.off");
  };
  const said = (e: OrderedEnd) => {
    if (e.withdrawal) return leaving(e);
    if (e.cession) return t(e.cession.forPeace ? "endWar.how.cede.peace" : "endWar.how.cede", { country: name(e.with) });
    if (e.how !== "surrender" || !e.war) return t(`endWar.how.${e.how}`, { country: name(e.with) });
    // One surrenders to the enemy's whole side, and takes the offer of one of them.
    const enemies = otherSide(e.war, state.player).filter((tag) => state.countries[tag] && !state.countries[tag].dormant);
    return t(enemies.length > 1 ? "endWar.how.surrender.several" : "endWar.how.surrender", { country: enemies.map(name).join(", ") });
  };
  /** Whether a peace gives back all the player holds there, and keeps or hands on none: what its army takes there this turn goes back too (engine/warWord.ts asShown). */
  const givesBack = (e: OrderedEnd) => {
    const cost = e.withdrawal || e.cession || e.government ? null : costs.get(e.id);
    return Boolean(cost?.back.some((m) => m.from === state.player)) && !cost?.ceded.some((m) => m.to === state.player);
  };
  /** The line under an act: whether it can be undone, or that it is not done. Withdrawals meant together may leave the whole of a country's land, and what the army takes there this turn goes back too. */
  const last = (e: OrderedEnd) => {
    if (answers.get(e.id) === false) return t("endWar.notDone");
    if (e.how === "truce") return t("terms.hint.accept.truce");
    if (givesBack(e)) return t("endWar.final.withdraw");
    const all = e.withdrawal ? together(state, castOf(ends.filter((x) => x.id === e.id || meant(x)))) : [];
    return t(all.some((w) => w.whole && e.withdrawal!.cast.some((x) => x.order === w.order && x.from === w.from)) ? "endWar.final.withdraw" : "endWar.final");
  };
  const send = () => onAnswer(new Set(ends.filter(meant).map((e) => e.id)));

  return (
    <Dialog
      open
      onClose={onClose}
      title={t(act ? TITLES[act] : "endWar.titles")}
      footer={
        <div className="grid gap-2">
          {several ? (
            <>
              <p aria-live="polite" className="text-center text-xs font-medium text-muted">
                {open > 0 ? t("endWar.left", { n: open }) : t("endWar.leftNone")}
              </p>
              {/* What a yes costs is read on the map: none goes out before it is there. */}
              <button type="button" disabled={open > 0 || (!index && ends.some(meant))} onClick={send} className={`${ui.secondary} w-full py-3 text-sm`}>
                {t("endWar.send")}
              </button>
            </>
          ) : (
            // Each as wide as its words and an equal share of the room left; side by side where both fit, else one under the other.
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => onAnswer(new Set())} className={`${grave ? ui.primary : ui.secondary} flex-auto px-4 py-3 text-sm`}>
                {t("endWar.no")}
              </button>
              <button type="button" disabled={!index} onClick={send} className={`${ui.secondary} flex-auto px-4 py-3 text-sm`}>
                {t(act ? YES[act] : "endWar.yes")}
              </button>
            </div>
          )}
          <button type="button" onClick={onClose} className="py-1.5 text-xs font-bold text-muted hover:text-ink">
            {t("endWar.back")}
          </button>
        </div>
      }
    >
      <p className="text-sm font-medium leading-relaxed text-ink">{t(several ? "endWar.intros" : "endWar.intro")}</p>
      {[...against.values()].some((ids) => ids.length > 0) && <p className="mt-1 text-xs font-medium leading-snug text-muted">{t("endWar.either")}</p>}
      <ul className="mt-3 grid gap-3">
        {ends.map((e) => {
          const cost = costs.get(e.id);
          const how = said(e);
          const refused = answers.get(e.id) === false;
          return (
            <li key={e.id} className="grid gap-1.5 border-t border-divider pt-3">
              <div className={ui.label}>{e.war ? text(e.war.name) : name(e.with)}</div>
              <p className={`text-sm font-bold leading-snug ${refused ? "text-muted line-through" : "text-ink"}`}>{how}</p>
              {e.orders.map((order) => (
                <p key={order} className="line-clamp-4 text-xs font-medium leading-snug text-muted">
                  {t("endWar.order", { order })}
                </p>
              ))}
              {cost && <div className={refused ? "opacity-50" : undefined}>{landList(landLines(cost, true, NAMED_FOR_GOOD))}</div>}
              {!refused && cost?.falls && <p className="text-sm font-medium leading-snug text-ink">{t("endWar.falls", { country: name(e.with) })}</p>}
              {!refused && e.government && <p className="text-xs font-medium leading-snug text-muted">{t("terms.hint.government")}</p>}
              {!refused && e.ask?.beaten && !e.back && !e.government && !cost?.falls && cost && cost.back.length > 0 && <p className="text-xs font-medium leading-snug text-muted">{t(e.terms ? "endWar.ask.terms" : "endWar.ask.keep")}</p>}
              <p className="text-xs font-bold leading-snug text-ink">{last(e)}</p>
              {several && (
                <div role="group" aria-label={how} className="grid grid-cols-2 gap-0.5 rounded-lg bg-page p-0.5">
                  {([true, false] as const).map((yes) => (
                    <button
                      key={String(yes)}
                      type="button"
                      aria-pressed={answers.get(e.id) === yes}
                      onClick={() => setAnswers((was) => answering(was, e.id, yes, against.get(e.id) ?? []))}
                      className={`${ui.segment} ${answers.get(e.id) === yes ? ui.segmentOn : ui.segmentOff}`}
                    >
                      {t(yes ? "endWar.lineYes" : "endWar.lineNo")}
                    </button>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </Dialog>
  );
}

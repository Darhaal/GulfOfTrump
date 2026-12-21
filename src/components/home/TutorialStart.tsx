"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { GraduationCap } from "lucide-react";
import { useEffect, useState } from "react";
import LoadingScreen from "@/components/game/LoadingScreen";
import { ui } from "@/components/ui/classes";
import { dateCard, TUTORIAL_START } from "@/engine/scenarios";
import { useLocalePath } from "@/i18n/routeLocale";
import { useI18n } from "@/i18n/useI18n";
import { gaEvent } from "@/lib/analytics";
import { startTutorial } from "@/lib/tutorial";

/** The tutorial's setting up takes seconds (its date read, the save written): the time left the screen counts down. */
const TUTORIAL_MS = 8000;

/**
 * The whole window while the tutorial game is being set up: the loading screen on the tutorial's date
 * (docs/game-loading-screen.md), which the game's page goes on with; or, if it could not be set up, what went wrong.
 */
export function TutorialPreparing({ failed = false }: { failed?: boolean }) {
  const { t } = useI18n();
  const localized = useLocalePath();
  const [since] = useState(() => Date.now());
  if (!failed) return <LoadingScreen date={dateCard(TUTORIAL_START.scenario, TUTORIAL_START.variant).startDate} step="world" since={since} timeLeft={(now) => since + TUTORIAL_MS - now} />;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-page px-4" role="status" aria-live="polite">
      <div className="flex max-w-sm flex-col items-center gap-3 text-center">
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-accent/10 text-accent">
          <GraduationCap className="h-7 w-7" />
        </span>
        <div className="text-lg font-black tracking-tight text-ink">{t("tutorial.failed")}</div>
        <Link href={localized("/")} className={`${ui.primary} px-5 py-2.5 text-sm`}>
          {t("nav.home")}
        </Link>
      </div>
    </div>
  );
}

/** `/new/2022/tutorial`: a new tutorial game at once, played as Ukraine, no country to pick. */
export default function TutorialStart() {
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    startTutorial().then(
      (id) => {
        gaEvent("tutorial_start", { via: "link" });
        if (alive) router.replace(`/play/${id}`);
      },
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
    };
  }, [router]);
  return <TutorialPreparing failed={failed} />;
}

import type { Lang, PortId } from "@/lib/types";
import { BOGDY_BENCHMARKS_URL, PORT_FACTS, PORTWATCH_URL } from "@/lib/portFacts";

export function PortBenchmark({
  id,
  lang,
  t,
  onOpenUrl,
}: {
  id: PortId;
  lang: Lang;
  t: (key: string) => string;
  onOpenUrl: (url: string) => void;
}) {
  const { gpu, lab, fg } = PORT_FACTS[id];
  const format = new Intl.NumberFormat(lang, { maximumFractionDigits: 1 });

  return (
    <div className="space-y-1 text-xs text-muted-foreground">
      <p className="font-medium text-foreground">{t(gpu)}</p>
      <p>
        {t("fpsWithoutFg")}{" "}
        {lab ? (
          <>
            <strong className="text-foreground">{format.format(lab.fps)} FPS</strong>
            {" · "}{format.format(lab.score)}%{" · "}
            <button type="button" className="underline" onClick={() => onOpenUrl(PORTWATCH_URL)}>
              PortWatch Lab
            </button>
            {" · "}{t("portwatchSnapshot")}
          </>
        ) : t("fpsUnavailable")}
      </p>
      <p>
        {t("fpsWithFg")}{" "}
        {fg ? (
          <>
            <strong className="text-foreground">{format.format(fg.displayed)} FPS</strong>
            {" · "}{format.format(fg.rendered)} {t("fpsRendered")}{" · "}{fg.setup}{" · "}
            <button type="button" className="underline" onClick={() => onOpenUrl(BOGDY_BENCHMARKS_URL)}>
              {t("fgTestSource")}
            </button>
          </>
        ) : t("fpsUnavailable")}
      </p>
    </div>
  );
}

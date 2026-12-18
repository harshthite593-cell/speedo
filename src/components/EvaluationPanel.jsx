import { useEffect, useState } from "react";
import { useLanguage } from "../LanguageContext";
import { createT } from "../i18n";

export default function EvaluationPanel() {
  const { language } = useLanguage();
  const t = createT(language);
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/ai/evaluation", { signal: controller.signal }).then(r => { if (!r.ok) throw new Error(); return r.json(); }).then(setData).catch(e => { if (e.name !== "AbortError") setError(true); });
    return () => controller.abort();
  }, []);
  return <section className="ai-panel">
    <h2 className="ai-panel-title">{t("eval_title")}</h2>
    <p>{t("eval_note")}</p>
    <p><strong>{t("eval_real")}</strong></p>
    {data && <p>{t("eval_example", { count: data.metrics.count, mae: data.metrics.mae, bias: data.metrics.bias })}</p>}
    {error && <p role="alert">{t("eval_error")}</p>}
  </section>;
}

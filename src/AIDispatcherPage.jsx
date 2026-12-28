import { useCallback, useEffect, useMemo, useState } from "react";
import { useLanguage } from "./LanguageContext";
import { useToast } from "./ToastContext";
import { createT } from "./i18n";
import TripInsights from "./components/TripInsights";
import EvaluationPanel from "./components/EvaluationPanel";
import "./aiDispatcher.css";

function percent(value) {
  return `${Math.round(Number(value || 0) * 100)}%`;
}

function heatColor(gap) {
  const intensity = Math.min(1, Number(gap || 0) / 8);
  const alpha = 0.1 + intensity * 0.75;
  return {
    backgroundColor: `rgba(37, 99, 235, ${alpha.toFixed(2)})`,
    color: alpha > 0.55 ? "#ffffff" : "var(--ui-text, #0f172a)",
  };
}

export default function AIDispatcherPage() {
  const { language } = useLanguage();
  const { showToast } = useToast();
  const t = createT(language);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [simulating, setSimulating] = useState(false);
  const [selectedCell, setSelectedCell] = useState(null);
  const [ranked, setRanked] = useState([]);
  const [rankedLoading, setRankedLoading] = useState(false);
  const [safetyText, setSafetyText] = useState("");
  const [safetyResult, setSafetyResult] = useState(null);
  const [safetyBusy, setSafetyBusy] = useState(false);

  const selectCell = useCallback(async (insight) => {
    if (!insight) return;
    setSelectedCell(insight);
    setRankedLoading(true);
    try {
      const params = new URLSearchParams({
        hotspot: insight.hotspot,
        timeBucket: insight.timeBucket,
        startArea: insight.hotspot,
      });
      const response = await fetch(`/api/ai/match?${params.toString()}`);
      if (!response.ok) throw new Error("AI match failed");
      const payload = await response.json();
      setRanked(payload.ranked || []);
    } catch {
      setRanked([]);
    } finally {
      setRankedLoading(false);
    }
  }, []);

  const loadInsights = useCallback(
    async ({ force = false, simulation = false } = {}) => {
      setLoading(true);
      setError("");
      try {
        const url = simulation
          ? "/api/ai/simulate?scenario=rush"
          : `/api/ai/demand${force ? "?refresh=1" : ""}`;
        const response = await fetch(url);
        if (!response.ok) throw new Error("AI request failed");
        const payload = await response.json();
        setData(payload);
        setSimulating(simulation);
        const first = payload.insights?.[0] || null;
        setSelectedCell(first);
        setRanked([]);
        if (first) await selectCell(first);
      } catch {
        setError(t("ai_error"));
        showToast(t("ai_error"), "error");
      } finally {
        setLoading(false);
      }
    },
    [selectCell, showToast, t]
  );

  useEffect(() => {
    const timer = setTimeout(() => loadInsights(), 0);
    return () => clearTimeout(timer);
  }, [loadInsights]);

  const checkSafety = useCallback(async () => {
    if (!safetyText.trim()) return;
    setSafetyBusy(true);
    try {
      const response = await fetch("/api/ai/safety", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: safetyText.trim() }),
      });
      if (!response.ok) throw new Error("Safety check failed");
      setSafetyResult(await response.json());
    } catch {
      setSafetyResult({ error: true });
    } finally {
      setSafetyBusy(false);
    }
  }, [safetyText]);

  const insightMap = useMemo(() => {
    const map = new Map();
    for (const insight of data?.insights || []) {
      map.set(`${insight.hotspot}_${insight.timeBucket}`, insight);
    }
    return map;
  }, [data]);

  const topInsights = data?.insights?.slice(0, 6) || [];
  const sourceLabel =
    data?.source === "live"
      ? t("ai_source_live")
      : data?.source === "simulation"
        ? t("ai_source_simulation")
        : t("ai_source_demo");

  return (
    <div className="ai-page animate-fade-in">
      <header className="ai-header">
        <div>
          <p className="ai-kicker">Speedo AI · Solapur</p>
          <h1 className="ai-title">{t("ai_title")}</h1>
          <p className="ai-subtitle">{t("ai_subtitle")}</p>
        </div>
        <div className="ai-actions">
          <button
            type="button"
            className="ai-button"
            onClick={() => loadInsights({ force: true })}
            disabled={loading}
          >
            <i className="ri-refresh-line" aria-hidden="true" />
            {t("ai_refresh")}
          </button>
          <button
            type="button"
            className="ai-button ai-button--primary"
            onClick={() =>
              simulating
                ? loadInsights({ force: true })
                : loadInsights({ simulation: true })
            }
            disabled={loading}
          >
            <i className={simulating ? "ri-live-line" : "ri-flashlight-line"} aria-hidden="true" />
            {simulating ? t("ai_stop_simulation") : t("ai_simulate")}
          </button>
        </div>
      </header>

      <div className="ai-meta">
        <span className="ai-source">{sourceLabel}</span>
        <span>{t("ai_generated_at")}: {data?.generatedAt || "—"}</span>
        <span>{t("ai_model")}: {data?.modelVersion || "—"}</span>
        {simulating && <span className="ai-source ai-source--sim">{t("ai_simulator_note")}</span>}
      </div>

      {error && <p className="ai-error" role="alert">{error}</p>}
      {loading && <p className="ai-loading">{t("ai_loading")}</p>}

      <div className="ai-grid ai-extras"><TripInsights /><EvaluationPanel /></div>

      {data && (
        <>
          <section className="ai-kpis" aria-label={t("ai_title")}>
            <div className="ai-kpi-card">
              <span>{t("ai_kpi_hotspots")}</span>
              <strong>{data.kpis?.hotspots || 0}</strong>
            </div>
            <div className="ai-kpi-card">
              <span>{t("ai_kpi_demand")}</span>
              <strong>{data.kpis?.predictedDemand || 0}</strong>
            </div>
            <div className="ai-kpi-card ai-kpi-card--alert">
              <span>{t("ai_kpi_gap")}</span>
              <strong>{data.kpis?.supplyGap || 0}</strong>
            </div>
            <div className="ai-kpi-card">
              <span>{t("ai_kpi_confidence")}</span>
              <strong>{percent(data.kpis?.averageConfidence)}</strong>
            </div>
          </section>

          <div className="ai-grid">
            <section className="ai-panel ai-panel--wide">
              <div className="ai-panel-heading">
                <h2 className="ai-panel-title">{t("ai_heatmap_title")}</h2>
                <p className="ai-panel-hint">{t("ai_heatmap_hint")}</p>
              </div>
              <div className="ai-heatmap-scroll">
                <div
                  className="ai-heatmap"
                  role="grid"
                  style={{ "--ai-bucket-count": data.buckets.length }}
                >
                  <div className="ai-heatmap-row ai-heatmap-row--head" role="row">
                    <span className="ai-heatmap-corner">{t("ai_bucket")}</span>
                    {data.buckets.map((bucket) => (
                      <span key={bucket.key} className="ai-heatmap-bucket" role="columnheader">
                        {bucket.label}
                      </span>
                    ))}
                  </div>
                  {data.hotspots.map((hotspot) => (
                    <div className="ai-heatmap-row" role="row" key={hotspot}>
                      <span className="ai-heatmap-label" role="rowheader">{hotspot}</span>
                      {data.buckets.map((bucket) => {
                        const insight = insightMap.get(`${hotspot}_${bucket.key}`);
                        const active = selectedCell?.hotspot === hotspot && selectedCell?.timeBucket === bucket.key;
                        return (
                          <button
                            type="button"
                            key={bucket.key}
                            className={`ai-heatmap-cell${active ? " is-selected" : ""}`}
                            style={heatColor(insight?.gap)}
                            onClick={() => selectCell(insight)}
                            disabled={!insight}
                            role="gridcell"
                            aria-label={`${hotspot} ${bucket.label}: ${t("ai_gap")} ${insight?.gap || 0}`}
                          >
                            <strong>{insight?.gap ?? 0}</strong>
                            <small>{insight?.demandScore ?? 0}/{insight?.supplyScore ?? 0}</small>
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
              <div className="ai-heatmap-legend">
                <span className="ai-legend-dot ai-legend-dot--low" /> Low gap
                <span className="ai-legend-dot ai-legend-dot--high" /> High gap
              </div>
            </section>

            <section className="ai-panel">
              <h2 className="ai-panel-title">{t("ai_insights_title")}</h2>
              {topInsights.length === 0 ? (
                <p className="ai-empty">{t("ai_no_insights")}</p>
              ) : (
                <div className="ai-insights-list">
                  {topInsights.map((insight) => (
                    <button
                      type="button"
                      key={`${insight.hotspot}_${insight.timeBucket}`}
                      className={`ai-insight-card${selectedCell?.timeBucket === insight.timeBucket && selectedCell?.hotspot === insight.hotspot ? " is-selected" : ""}`}
                      onClick={() => selectCell(insight)}
                    >
                      <div className="ai-insight-top">
                        <strong>{insight.hotspot}</strong>
                        <span>{insight.bucketLabel}</span>
                      </div>
                      <div className="ai-insight-meta">
                        <span>{t("ai_demand")}: {insight.demandScore}</span>
                        <span>{t("ai_supply")}: {insight.supplyScore}</span>
                        <span>{t("ai_gap")}: <b>{insight.gap}</b></span>
                        <span>{t("ai_confidence")}: {percent(insight.confidence)}</span>
                      </div>
                      <p className="ai-recommended"><b>{t("ai_recommended")}:</b> {insight.recommendedAction}</p>
                      <p className="ai-reasons"><b>{t("ai_reasons")}:</b> {insight.reasons.join(" · ")}</p>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </div>

          <div className="ai-grid ai-grid--lower">
            <section className="ai-panel ai-panel--wide">
              <div className="ai-panel-heading">
                <h2 className="ai-panel-title">{t("ai_ranking_title")}</h2>
                <p className="ai-panel-hint">{t("ai_ranking_hint")}</p>
              </div>
              {!selectedCell ? (
                <p className="ai-empty">{t("ai_select_insight")}</p>
              ) : rankedLoading ? (
                <p className="ai-loading">{t("ai_loading")}</p>
              ) : ranked.length === 0 ? (
                <p className="ai-empty">{t("ai_no_routes")}</p>
              ) : (
                <div className="ai-ranking-list">
                  {ranked.slice(0, 5).map((route) => (
                    <article className="ai-route-card" key={route.id}>
                      <div className="ai-route-main">
                        <p className="ai-route-path">{route.startArea} → {route.endArea}</p>
                        <p className="ai-route-meta">
                          {t("ai_rider")}: {route.riderName} · {t("ai_fare")}: ₹{Number(route.charge || 0).toFixed(0)} · {t("ai_seats")}: {route.seatsAvailable}
                        </p>
                        <div className="ai-reason-chips">
                          {route.aiReasons.map((reason) => (
                            <span className="ai-chip" key={reason}>{reason}</span>
                          ))}
                        </div>
                      </div>
                      <div className="ai-route-score">
                        <strong>{route.aiScore}</strong>
                        <span>{t("ai_score")}</span>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <div className="ai-stack">
              <section className="ai-panel">
                <h2 className="ai-panel-title">{t("ai_traffic_title")}</h2>
                <p className="ai-copilot-digest">{data.trafficSummary?.digest}</p>
                <p className="ai-copilot-line"><b>{t("ai_traffic_active")}:</b> {data.trafficSummary?.activeCount || 0}</p>
                <p className="ai-copilot-line"><b>{t("ai_traffic_top")}:</b> {data.trafficSummary?.topHotspots?.map((item) => `${item.place} (${item.count})`).join(", ") || "—"}</p>
                <p className="ai-copilot-line"><b>{t("ai_traffic_diversion")}:</b> {data.trafficSummary?.suggestedDiversion}</p>
              </section>

              <section className="ai-panel">
                <h2 className="ai-panel-title">{t("ai_crowd_title")}</h2>
                <p className="ai-copilot-digest">{data.crowdSummary?.digest}</p>
                <p className="ai-copilot-line"><b>{t("ai_crowd_verified")}:</b> {data.crowdSummary?.verifiedCount || 0}</p>
                <p className="ai-copilot-line"><b>{t("ai_crowd_pending")}:</b> {data.crowdSummary?.pendingCount || 0}</p>
                <p className="ai-copilot-line"><b>{t("ai_crowd_kinds")}:</b> {data.crowdSummary?.topKinds?.map((item) => `${item.kind} (${item.count})`).join(", ") || "—"}</p>
              </section>

              <section className="ai-panel">
                <h2 className="ai-panel-title">{t("ai_parking_title")}</h2>
                <div className="ai-table-wrapper">
                  <table className="ai-table">
                    <thead>
                      <tr>
                        <th>{t("ai_parking_place")}</th>
                        <th>{t("ai_parking_occupancy")}</th>
                        <th>{t("ai_parking_trend")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.parkingForecast.map((item) => (
                        <tr key={item.place}>
                          <td>{item.place}</td>
                          <td>{item.occupancyPct}%</td>
                          <td>{item.trend}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          </div>

          <section className="ai-panel ai-safety-panel">
            <h2 className="ai-panel-title">{t("ai_safety_title")}</h2>
            <div className="ai-safety-form">
              <input
                value={safetyText}
                onChange={(event) => setSafetyText(event.target.value)}
                placeholder={t("ai_safety_placeholder")}
                aria-label={t("ai_safety_placeholder")}
              />
              <button type="button" className="ai-button ai-button--primary" onClick={checkSafety} disabled={safetyBusy || !safetyText.trim()}>
                <i className="ri-shield-check-line" aria-hidden="true" />
                {t("ai_safety_check")}
              </button>
            </div>
            {safetyResult && (
              <p className={`ai-safety-result${safetyResult.triggered ? " is-triggered" : ""}`} role="status">
                {safetyResult.error ? t("safety_check_failed") : safetyResult.triggered ? t("ai_safety_triggered") : t("ai_safety_safe")}
              </p>
            )}
            <p className="ai-safety-note">{t("ai_safety_note")}</p>
          </section>
        </>
      )}
    </div>
  );
}

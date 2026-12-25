"use client";

import { CheckCircle2, ExternalLink, KeyRound, Loader2, PlugZap, Trash2 } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import Dialog from "@/components/ui/Dialog";
import { ui } from "@/components/ui/classes";
import { KEY_PROVIDERS, LOCAL_PRESETS, memoryVerdict, PROVIDERS, type KeyProvider, type KeysView, type LocalMemory } from "@/constants/aiProviders";
import { errorKey, useI18n } from "@/i18n/useI18n";
import { ApiError, checkKey, chooseKeyProvider, forgetKey, getKeys, saveKey } from "@/lib/api";

type Result = { kind: "ok"; count: number; model: string; memory?: LocalMemory } | { kind: "mock" } | { kind: "error"; text: string; memory?: LocalMemory } | null;

/**
 * Settings → the game master: play on the player's own API key instead of the ChatGPT plan – Gemini (free tier),
 * Claude, OpenAI, OpenRouter, xAI, DeepSeek, Mistral, Groq, or a model on this computer (Ollama, LM Studio). The key
 * goes to the game server once and stays there, encrypted (server/providers/keys.ts): the panel is told only that one
 * is saved, never the key, so its field is always empty and a new key replaces the old.
 */
export default function ApiKeySection({ onChange }: { onChange?: () => void }) {
  const { t, num } = useI18n();
  const ids = useId();
  const [keys, setKeys] = useState<KeysView | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [provider, setProvider] = useState<KeyProvider | null>(null);
  const [key, setKey] = useState("");
  // null = the player has not touched the field: it shows the saved value or the service's default.
  const [model, setModel] = useState<string | null>(null);
  const [baseUrl, setBaseUrl] = useState<string | null>(null);
  const [listed, setListed] = useState<string[] | null>(null);
  const [busy, setBusy] = useState<"check" | "save" | "use" | "forget" | null>(null);
  const [result, setResult] = useState<Result>(null);
  const [forgetting, setForgetting] = useState(false);
  // Counts what the player has changed since a check was asked: its answer is about the fields as they were.
  const changes = useRef(0);
  const changed = () => {
    changes.current++;
    setResult(null);
  };

  useEffect(() => {
    let alive = true;
    getKeys().then(
      (view) => alive && setKeys(view),
      () => alive && setLoadFailed(true),
    );
    return () => {
      alive = false;
    };
  }, []);

  // Gemini first: its free tier is the cheapest way in. The service in use, when there is one.
  const id: KeyProvider = provider ?? keys?.active ?? "gemini";
  const info = PROVIDERS[id];
  const saved = keys?.providers.find((p) => p.id === id);
  const inUse = keys?.active === id;
  const shownModel = model ?? (saved?.model || info.defaultModel);
  const shownBase = baseUrl ?? (saved?.baseUrl || info.baseUrl);

  const pickProvider = (next: KeyProvider) => {
    setProvider(next);
    setKey("");
    setModel(null);
    setBaseUrl(null);
    setListed(null);
    changed();
  };

  const errorText = (error: unknown) => {
    if (!(error instanceof ApiError)) return t("error.generic");
    const k = errorKey(error.code);
    return k ? t(k, { name: info.name }) : error.message;
  };

  const editBase = (address: string) => {
    setBaseUrl(address);
    changed();
  };

  const fields = () => ({
    provider: id,
    ...(key.trim() ? { key: key.trim() } : {}),
    ...(model?.trim() ? { model: model.trim() } : {}),
    ...(id === "local" && baseUrl?.trim() ? { baseUrl: baseUrl.trim() } : {}),
  });

  const check = async () => {
    setBusy("check");
    changed();
    const asked = changes.current;
    try {
      const answer = await checkKey(fields());
      if (changes.current !== asked) return;
      setListed(answer.models);
      if (!model?.trim()) setModel(answer.model);
      setResult(answer.mock ? { kind: "mock" } : { kind: "ok", count: answer.models.length, model: answer.model, memory: answer.memory });
    } catch (error) {
      if (changes.current === asked) setResult({ kind: "error", text: errorText(error), memory: error instanceof ApiError ? error.memory : undefined });
    } finally {
      setBusy(null);
    }
  };

  const save = async () => {
    setBusy("save");
    try {
      const view = await saveKey({
        ...fields(),
        ...(model?.trim() ? {} : { model: shownModel.trim() || undefined }),
        use: true,
      });
      setKeys(view);
      // The key is on the server now: the field forgets it, and the others show what was saved.
      setKey("");
      setModel(null);
      setBaseUrl(null);
      onChange?.();
    } catch (error) {
      setResult({ kind: "error", text: errorText(error) });
    } finally {
      setBusy(null);
    }
  };

  const use = async (next: KeyProvider | null) => {
    setBusy("use");
    try {
      // Back to ChatGPT: the panel stays on the service that was playing, not the first in the list.
      if (next === null && !provider && keys?.active) setProvider(keys.active);
      setKeys(await chooseKeyProvider(next));
      onChange?.();
    } catch (error) {
      setResult({ kind: "error", text: errorText(error) });
    } finally {
      setBusy(null);
    }
  };

  const forget = async () => {
    setForgetting(false);
    setBusy("forget");
    try {
      setKeys(await forgetKey(id));
      setKey("");
      setModel(null);
      setBaseUrl(null);
      setListed(null);
      setResult(null);
      onChange?.();
    } catch (error) {
      setResult({ kind: "error", text: errorText(error) });
    } finally {
      setBusy(null);
    }
  };

  if (loadFailed) return <p className="text-xs font-medium text-red-600">{t("keys.loadFailed")}</p>;
  if (!keys) return <Loader2 className="h-4 w-4 animate-spin text-muted" />;

  const canSave = Boolean(info.needsKey ? key.trim() || saved?.saved : shownBase.trim()) && Boolean(shownModel.trim());
  const suggestions = listed ?? [...info.models];
  // A model on this computer has an address and a model, no key: forgetting it forgets the server.
  const forgetLabel = t(info.needsKey ? "keys.forget" : "keys.forgetLocal");

  return (
    <div className="flex flex-col gap-4">
      <p className="text-xs font-medium leading-relaxed text-muted">{t("keys.intro")}</p>

      {keys.active && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-page p-3">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          <div className="min-w-48 flex-1 text-sm font-black text-ink">
            {t("keys.inUse", { name: PROVIDERS[keys.active].name })}
            <div className="truncate text-xs font-medium text-muted">{keys.providers.find((p) => p.id === keys.active)?.model}</div>
          </div>
          <button type="button" onClick={() => void use(null)} disabled={busy !== null} className={`${ui.secondary} px-4 py-2.5 text-xs`}>
            {t("keys.backToChatgpt")}
          </button>
        </div>
      )}

      <label className="block">
        <span className={`${ui.label} mb-1.5 block`}>{t("keys.service")}</span>
        <select value={id} onChange={(e) => pickProvider(e.target.value as KeyProvider)} className={`${ui.input} appearance-none py-2.5`}>
          {KEY_PROVIDERS.map((p) => (
            <option key={p} value={p}>
              {PROVIDERS[p].name}
              {keys.providers.find((v) => v.id === p)?.saved ? ` – ${t(PROVIDERS[p].needsKey ? "keys.savedMark" : "keys.setUpMark")}` : ""}
            </option>
          ))}
        </select>
        <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-muted">
          {id === "local" ? t("keys.localNote") : info.free ? t("keys.freeNote") : t("keys.paidNote")}
          {info.keyUrl && (
            <a
              href={info.keyUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-bold text-ink underline-offset-2 hover:underline"
            >
              {t("keys.getKey")}
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </span>
      </label>

      {id === "local" && (
        <label className="block">
          <span className={`${ui.label} mb-1.5 block`}>{t("keys.address")}</span>
          <input value={shownBase} onChange={(e) => editBase(e.target.value)} spellCheck={false} autoComplete="off" className={`${ui.input} py-2.5`} />
          <span className="mt-1.5 flex gap-1">
            {LOCAL_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => editBase(preset.baseUrl)}
                aria-pressed={shownBase === preset.baseUrl}
                className={`${ui.segment} border ${shownBase === preset.baseUrl ? "border-ink bg-ink text-on-ink" : "border-line text-muted hover:text-ink"}`}
              >
                {preset.name}
              </button>
            ))}
          </span>
        </label>
      )}

      {(info.needsKey || id === "local") && (
        <label className="block">
          <span className={`${ui.label} mb-1.5 block`}>{info.needsKey ? t("keys.key") : t("keys.keyOptional")}</span>
          <input
            type="password"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder={saved?.saved && info.needsKey ? t("keys.keySaved") : t("keys.keyPlaceholder")}
            autoComplete="off"
            spellCheck={false}
            className={`${ui.input} py-2.5 font-mono`}
          />
          <span className="mt-1.5 block text-xs font-medium text-muted">{t("keys.keyNote")}</span>
        </label>
      )}

      <label className="block">
        <span className={`${ui.label} mb-1.5 block`}>{t("ai.model")}</span>
        <input
          value={shownModel}
          onChange={(e) => {
            setModel(e.target.value);
            changed();
          }}
          list={`${ids}-models`}
          placeholder={t("keys.modelPlaceholder")}
          spellCheck={false}
          autoComplete="off"
          className={`${ui.input} py-2.5`}
        />
        <datalist id={`${ids}-models`}>
          {suggestions.map((m) => (
            <option key={m} value={m} />
          ))}
        </datalist>
        <span className="mt-1.5 block text-xs font-medium text-muted">
          {listed ? t("keys.modelsListed", { count: listed.length }) : info.defaultModel ? t("keys.modelNote") : t("keys.localModelNote")}
        </span>
      </label>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void check()}
          disabled={busy !== null || (info.needsKey && !key.trim() && !saved?.saved)}
          className={`${ui.secondary} px-4 py-2.5 text-xs`}
        >
          {busy === "check" ? <Loader2 className="h-4 w-4 animate-spin" /> : <PlugZap className="h-4 w-4" />}
          {t("keys.check")}
        </button>
        {inUse && !key.trim() && model === null && baseUrl === null ? null : (
          <button type="button" onClick={() => void save()} disabled={busy !== null || !canSave} className={`${ui.primary} px-4 py-2.5 text-xs`}>
            {busy === "save" ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
            {saved?.saved && !key.trim() && !inUse ? t("keys.use") : t("keys.save")}
          </button>
        )}
        {saved?.saved && (
          <button type="button" onClick={() => setForgetting(true)} disabled={busy !== null} className={`${ui.destructive} px-4 py-2.5 text-xs font-bold`}>
            <Trash2 className="h-4 w-4" />
            {forgetLabel}
          </button>
        )}
      </div>

      {result?.kind === "ok" && (
        <p className={`${ui.done} gap-2 rounded-xl p-3 text-xs`}>
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {t("keys.checked", { model: result.model })}
        </p>
      )}
      {result?.kind === "mock" && <p className="rounded-xl bg-amber-50 p-3 text-xs font-bold text-amber-700">{t("keys.mockChecked")}</p>}
      {result?.kind === "error" && <p className="rounded-xl bg-red-50 p-3 text-xs font-bold text-red-700">{result.text}</p>}
      {(result?.kind === "ok" || result?.kind === "error") && result.memory && <MemoryLine memory={result.memory} gb={(bytes) => num(bytes / 1024 ** 3)} />}

      <Dialog
        open={forgetting}
        onClose={() => setForgetting(false)}
        title={t(info.needsKey ? "keys.forgetTitle" : "keys.forgetLocalTitle", { name: info.name })}
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setForgetting(false)} className={`${ui.secondary} px-4 py-2.5 text-xs`}>
              {t("keys.cancel")}
            </button>
            <button type="button" onClick={() => void forget()} className={`${ui.destructive} px-4 py-2.5 text-xs font-bold`}>
              <Trash2 className="h-4 w-4" />
              {forgetLabel}
            </button>
          </div>
        }
      >
        <p className="text-sm font-medium leading-relaxed text-ink">{t(info.needsKey ? "keys.forgetBody" : "keys.forgetLocalBody")}</p>
      </Dialog>
    </div>
  );
}

/** What a turn takes of this computer's memory on the model just checked: the check itself is a short answer, a turn a long one. */
function MemoryLine({ memory, gb }: { memory: LocalMemory; gb: (bytes: number) => string }) {
  const { t } = useI18n();
  const verdict = memoryVerdict(memory);
  const lacks = verdict === "short" || verdict === "tooBig" || verdict === "tooShort";
  return (
    <p className={lacks ? "rounded-xl bg-amber-50 p-3 text-xs font-bold text-amber-700" : "text-xs font-medium leading-relaxed text-muted"}>
      {t(verdict === "tooShort" ? "error.context_too_long" : `keys.memory.${verdict}`, { needs: gb(memory.needs), free: gb(memory.free ?? 0), total: gb(memory.total ?? 0) })}
    </p>
  );
}

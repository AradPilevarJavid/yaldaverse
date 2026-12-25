import { useCallback, useEffect, useRef, useState } from "react";
import type { ShareCardProps, ShareFormat } from "@yaldaverse/shared";
import { useLocale } from "../locale";
import { gameModeFor, trackAnalyticsEvent } from "../lib/analytics";
import { copyText } from "../lib/clipboard";
import { Icon } from "./Icon";
import { canvasToBlob, renderShareCard } from "../lib/shareCard";

type Props = {
  open: boolean;
  onClose: () => void;
  card: ShareCardProps;
  shareUrl: string;
  challengeUrl?: string;
  challengeLabel?: string;
  anonymize?: { enabled: boolean; onToggle: () => void };
};

export function ShareCardModal({
  open,
  onClose,
  card,
  shareUrl,
  challengeUrl,
  challengeLabel,
  anonymize,
}: Props) {
  const { t } = useLocale();
  const [format, setFormat] = useState<ShareFormat>("portrait");
  const [preview, setPreview] = useState<{ image: string; card: ShareCardProps; format: ShareFormat } | null>(null);
  const [status, setStatus] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    const trigger = document.activeElement;
    dialog?.showModal();
    closeRef.current?.focus();
    return () => {
      dialog?.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setPreview(null);
    setStatus(t.share.rendering);
    renderShareCard(card, format)
      .then((canvas) => {
        if (cancelled) return;
        setPreview({ image: canvas.toDataURL("image/png"), card, format });
        setStatus("");
      })
      .catch(() => {
        if (cancelled) return;
        setStatus(t.share.downloadFailed);
      });
    return () => {
      cancelled = true;
    };
  }, [open, card, format, t.share.rendering, t.share.downloadFailed]);

  const handleDownload = useCallback(async () => {
    trackAnalyticsEvent({
      event: "share_clicked",
      game_id: card.activity,
      game_mode: gameModeFor(card.activity),
      share_method: "download",
      language: card.locale,
    });
    setBusy(true);
    let objectUrl: string | null = null;
    try {
      const canvas = await renderShareCard(card, format);
      const blob = await canvasToBlob(canvas);
      objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = `yaldaverse-${card.activity}-${format}.png`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
    } catch {
      setStatus(t.share.downloadFailed);
    } finally {
      if (objectUrl) {
        setTimeout(() => URL.revokeObjectURL(objectUrl as string), 2000);
      }
      setBusy(false);
    }
  }, [card, format, t.share.downloadFailed]);

  const handleNativeShare = useCallback(async () => {
    trackAnalyticsEvent({
      event: "share_clicked",
      game_id: card.activity,
      game_mode: gameModeFor(card.activity),
      share_method: "native",
      language: card.locale,
    });
    setBusy(true);
    try {
      const canvas = await renderShareCard(card, format);
      const blob = await canvasToBlob(canvas);
      const file = new File([blob], `yaldaverse-${card.activity}.png`, { type: "image/png" });
      const shareData: ShareData = { title: card.title, text: card.result, url: shareUrl };
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        shareData.files = [file];
      }
      if (typeof navigator.share !== "function") {
        setStatus(t.share.shareUnsupported);
        const ok = await copyText(shareUrl);
        setStatus(ok ? t.share.copied : t.share.copyFailed);
        return;
      }
      await navigator.share(shareData);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setStatus(t.share.shareUnsupported);
    } finally {
      setBusy(false);
    }
  }, [card, format, shareUrl, t.share]);

  const handleCopy = useCallback(
    async (
      text: string,
      success: string,
      failure: string,
      method: "copy_link" | "copy_challenge",
    ) => {
      trackAnalyticsEvent({
        event: "share_clicked",
        game_id: card.activity,
        game_mode: gameModeFor(card.activity),
        share_method: method,
        language: card.locale,
      });
      const ok = await copyText(text);
      setStatus(ok ? success : failure);
    },
    [card.activity, card.locale],
  );

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      className="modal share-modal"
      aria-labelledby="share-modal-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right ||
            event.clientY < bounds.top || event.clientY > bounds.bottom) onClose();
      }}
    >
      <div className="modal__head">
        <h2 id="share-modal-title">{t.share.title}</h2>
        <button
          ref={closeRef}
          type="button"
          className="icon-button"
          onClick={onClose}
          aria-label={t.share.close}
        >
          <Icon name="close" size={18} />
        </button>
      </div>

      <div className="share-modal__formats" role="group" aria-label={t.share.formatLabel}>
        {(["portrait", "square"] as const).map((item) => (
          <button
            key={item}
            type="button"
            className={`choice-pill${format === item ? " is-selected" : ""}`}
            aria-pressed={format === item}
            onClick={() => setFormat(item)}
          >
            {item === "portrait" ? t.share.portrait : t.share.square}
          </button>
        ))}
      </div>

      {anonymize && (
        <label className="share-modal__toggle">
          <input
            type="checkbox"
            checked={anonymize.enabled}
            disabled={busy}
            onChange={anonymize.onToggle}
          />
          <span>{anonymize.enabled ? t.share.anonymize : t.share.includeNames}</span>
        </label>
      )}

      <div className="share-modal__preview">
        {preview && preview.card === card && preview.format === format ? (
          <img src={preview.image} alt={t.share.preview} data-testid="share-preview" />
        ) : (
          <p>{status || t.common.loading}</p>
        )}
      </div>

      <div className="share-modal__actions">
        <button
          type="button"
          className="cta"
          onClick={handleDownload}
          disabled={busy}
          data-testid="share-download"
        >
          {t.share.downloadPng}
        </button>
        <button type="button" className="button-secondary" onClick={handleNativeShare} disabled={busy}>
          {t.share.share}
        </button>
        <button
          type="button"
          className="button-secondary"
          onClick={() => handleCopy(shareUrl, t.share.copied, t.share.copyFailed, "copy_link")}
        >
          {t.share.copyLink}
        </button>
        {challengeUrl && (
          <button
            type="button"
            className="button-secondary"
            onClick={() =>
              handleCopy(
                challengeUrl,
                t.poetry.challengeCopied,
                t.share.copyFailed,
                "copy_challenge",
              )
            }
          >
            {challengeLabel ?? t.common.challenge}
          </button>
        )}
      </div>
      <p className="share-modal__status" role="status" aria-live="polite">
        {status}
      </p>
    </dialog>
  );
}

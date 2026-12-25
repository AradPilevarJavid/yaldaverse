import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { io, type Socket } from "socket.io-client";
import { format } from "@yaldaverse/i18n";
import {
  ROOM_CODE_LENGTH,
  type Ack,
  type ApiErrorCode,
  type ClientToServerEvents,
  type PublicRoomState,
  type ServerToClientEvents,
} from "@yaldaverse/shared";
import { useLocale } from "../locale";
import { Icon } from "../components/Icon";
import { appRouteUrl, copyText } from "../lib/clipboard";
import { getOnlineServerUrl, isOnlineAvailable } from "../lib/online";

type GameSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

const SESSION_KEY = "yaldaverse.online.session";

type SavedSession = { code: string; token: string; playerId: string };

function loadSession(): SavedSession | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedSession>;
    if (
      typeof parsed.code === "string" &&
      typeof parsed.token === "string" &&
      typeof parsed.playerId === "string"
    ) {
      return { code: parsed.code, token: parsed.token, playerId: parsed.playerId };
    }
    return null;
  } catch {
    return null;
  }
}

function saveSession(session: SavedSession | null): void {
  try {
    if (!session) window.sessionStorage.removeItem(SESSION_KEY);
    else window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage failures; reconnect persistence is optional.
  }
}

export function OnlinePage() {
  const { t, locale } = useLocale();
  const [searchParams] = useSearchParams();
  const [nickname, setNickname] = useState("");
  const [codeInput, setCodeInput] = useState((searchParams.get("room") ?? "").toUpperCase());
  const [room, setRoom] = useState<PublicRoomState | null>(null);
  const [you, setYou] = useState<string | null>(null);
  const [status, setStatus] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [connecting, setConnecting] = useState(false);
  const [connected, setConnected] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);
  const [submittedRound, setSubmittedRound] = useState<string | null>(null);
  const [copied, setCopied] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const socketRef = useRef<GameSocket | null>(null);
  const sessionRef = useRef<SavedSession | null>(null);
  const { online } = t;
  const onlineAvailable = isOnlineAvailable();

  const errorMessage = useCallback(
    (code: ApiErrorCode): string => {
      switch (code) {
        case "CODE_INVALID":
          return online.wrongCode;
        case "ROOM_NOT_FOUND":
          return online.roomNotFound;
        case "ROOM_FULL":
          return online.roomFull;
        case "ROOM_EXPIRED":
          return online.expired;
        case "NAME_REQUIRED":
          return online.nameRequired;
        case "RATE_LIMITED":
          return online.tooFast;
        case "NOT_ENOUGH_PLAYERS":
          return online.notEnoughPlayers;
        case "NOT_READY":
          return online.waitingReady;
        case "NOT_HOST":
          return online.waitingHost;
        case "UNAUTHORIZED":
          return online.unauthenticated;
        case "INVALID_PAYLOAD":
          return online.duplicateName;
        default:
          return online.serverUnavailable;
      }
    },
    [online],
  );

  const disconnect = useCallback(() => {
    socketRef.current?.disconnect();
    socketRef.current = null;
    sessionRef.current = null;
    saveSession(null);
    setRoom(null);
    setYou(null);
    setStatus("");
    setError("");
    setSubmittedRound(null);
    setSelected(null);
    setConnecting(false);
  }, []);

  const ensureSocket = useCallback((): GameSocket | null => {
    const url = getOnlineServerUrl();
    if (!url) {
      setError(online.serverUrlMissing);
      return null;
    }
    if (socketRef.current) return socketRef.current;
    setConnecting(true);
    setError("");
    const socket: GameSocket = io(url, {
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 800,
      timeout: 6000,
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      setConnected(true);
      setConnecting(false);
      const session = sessionRef.current;
      if (session) {
        socket.emit("room:resume", { code: session.code, sessionToken: session.token }, (result) => {
          if (result.ok) {
            setRoom(result.room);
            setYou(session.playerId);
            setError("");
          } else {
            sessionRef.current = null;
            saveSession(null);
            setRoom(null);
            setYou(null);
            setError(errorMessage(result.error));
          }
        });
      }
    });
    socket.on("disconnect", () => {
      setConnected(false);
    });
    socket.on("connect_error", () => {
      setConnecting(false);
      setConnected(false);
      setError(online.serverUnavailable);
    });
    socket.on("room:state", (next) => {
      setRoom(next);
      setSubmittedRound((current) => {
        if (next.phase === "question" && current && next.prompt && next.prompt.roundId !== current) {
          return null;
        }
        return current;
      });
    });
    socket.on("round:prompt", () => {
      setSelected(null);
    });
    socket.on("error", (payload) => {
      setError(errorMessage(payload.code));
    });
    return socket;
  }, [errorMessage, online.serverUnavailable, online.serverUrlMissing]);

  useEffect(() => {
    const existing = loadSession();
    if (existing && getOnlineServerUrl()) {
      sessionRef.current = existing;
      ensureSocket();
    }
    return () => {
      socketRef.current?.removeAllListeners();
      socketRef.current?.disconnect();
      socketRef.current = null;
    };
  }, [ensureSocket]);

  // Explicit deadline countdown for the current online round.
  useEffect(() => {
    if (room?.phase !== "question" || !room.prompt?.deadline) return;
    const interval = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(interval);
  }, [room?.phase, room?.prompt?.deadline]);

  const handleCreate = () => {
    if (nickname.trim().length === 0) {
      setError(online.nameRequired);
      return;
    }
    const socket = ensureSocket();
    if (!socket) return;
    setError("");
    setStatus(online.connecting);
    socket.emit("room:create", { nickname }, (result: Ack<{ roomCode: string; playerId: string; sessionToken: string; room: PublicRoomState }>) => {
      setStatus("");
      if (!result.ok) {
        setError(errorMessage(result.error));
        return;
      }
      const session = { code: result.roomCode, token: result.sessionToken, playerId: result.playerId };
      sessionRef.current = session;
      saveSession(session);
      setRoom(result.room);
      setYou(result.playerId);
    });
  };

  const handleJoin = () => {
    if (nickname.trim().length === 0) {
      setError(online.nameRequired);
      return;
    }
    const code = codeInput.trim().toUpperCase();
    if (!new RegExp(`^[A-Z0-9]{${ROOM_CODE_LENGTH}}$`).test(code)) {
      setError(online.wrongCode);
      return;
    }
    const socket = ensureSocket();
    if (!socket) return;
    setError("");
    setStatus(online.connecting);
    socket.emit("room:join", { code, nickname }, (result: Ack<{ playerId: string; sessionToken: string; room: PublicRoomState }>) => {
      setStatus("");
      if (!result.ok) {
        setError(errorMessage(result.error));
        return;
      }
      const session = { code, token: result.sessionToken, playerId: result.playerId };
      sessionRef.current = session;
      saveSession(session);
      setRoom(result.room);
      setYou(result.playerId);
    });
  };

  const action = useCallback(
    (run: (socket: GameSocket, ack: (result: Ack<unknown>) => void) => void) => {
      const socket = socketRef.current;
      if (!socket) return;
      run(socket, (result) => {
        if (!result.ok) setError(errorMessage(result.error));
      });
    },
    [errorMessage],
  );

  const isHost = room !== null && you !== null && room.hostPlayerId === you;
  const myPlayer = room?.players.find((player) => player.id === you);
  const others = room?.players.filter((player) => player.id !== room.hostPlayerId) ?? [];
  const allReady = others.every((player) => player.ready);
  const canStart = room !== null && room.players.filter((player) => player.connected).length >= 2 && allReady;
  const inviteCode = room?.code ?? codeInput;
  const inviteUrl = room ? appRouteUrl("online", `room=${room.code}`) : "";

  const standings = room?.standings ?? null;

  const statusBanner = (
    <>
      {!connected && room && (
        <p className="notice-banner notice-banner--error" role="status">
          {online.reconnecting}
        </p>
      )}
      {status && (
        <p className="notice-banner" role="status">
          {status}
        </p>
      )}
      {error && (
        <p className="form-error" role="alert" data-testid="online-error">
          {error}
        </p>
      )}
    </>
  );

  if (!onlineAvailable) {
    return (
      <section className="page page--wide" aria-labelledby="online-title">
        <span className="page__eyebrow">{t.nav.online}</span>
        <h1 id="online-title" className="page__title">
          {online.title}
        </h1>
        <p className="page__description">{online.serverUrlMissing}</p>
        <p className="hint">{online.localOnlyNote}</p>
        <div className="page__actions">
          <Link className="button-secondary" to="/">
            {t.common.backHome}
          </Link>
        </div>
      </section>
    );
  }

  if (!room) {
    return (
      <section className="page page--wide" aria-labelledby="online-title">
        <span className="page__eyebrow">{t.nav.online}</span>
        <h1 id="online-title" className="page__title">
          {online.title}
        </h1>
        <p className="page__description">{online.intro}</p>
        {statusBanner}
        <div className="online-grid">
          <div className="info-card online-form">
            <h2 className="info-card__title">{online.createRoom}</h2>
            <label className="field-label" htmlFor="online-nickname">
              {online.nickname}
            </label>
            <input
              id="online-nickname"
              type="text"
              value={nickname}
              maxLength={20}
              placeholder={online.nicknamePlaceholder}
              onChange={(event) => setNickname(event.target.value)}
            />
            <button
              type="button"
              className="cta"
              onClick={handleCreate}
              disabled={connecting}
              data-testid="online-create"
            >
              {connecting ? online.connecting : online.create}
            </button>
          </div>
          <div className="info-card online-form">
            <h2 className="info-card__title">{online.joinRoom}</h2>
            <label className="field-label" htmlFor="online-code">
              {online.roomCode}
            </label>
            <input
              id="online-code"
              type="text"
              value={codeInput}
              maxLength={ROOM_CODE_LENGTH}
              placeholder={online.roomCodePlaceholder}
              autoCapitalize="characters"
              onChange={(event) => setCodeInput(event.target.value.toUpperCase())}
              data-testid="online-code"
            />
            <button
              type="button"
              className="button-secondary"
              onClick={handleJoin}
              disabled={connecting}
              data-testid="online-join"
            >
              {online.join}
            </button>
          </div>
        </div>
        <div className="info-card">
          <h2 className="info-card__title">{online.howToTitle}</h2>
          <p>{online.howToBody}</p>
          <p className="hint">{online.localOnlyNote}</p>
        </div>
        <div className="page__actions">
          <Link className="button-secondary" to="/">
            {t.common.backHome}
          </Link>
        </div>
      </section>
    );
  }

  const roundDeadline = room.phase === "question" ? room.prompt?.deadline ?? null : null;
  const remainingSeconds =
    roundDeadline === null ? null : Math.max(0, Math.ceil((roundDeadline - now) / 1000));
  const secondsText =
    remainingSeconds === null ? "" : format(t.party.timeLeft, { seconds: remainingSeconds });

  return (
    <section className="page page--wide game-screen" aria-labelledby="online-room-title" data-testid="online-room">
      <div className="game-topline">
        <span className="page__eyebrow">{online.room}</span>
        <span className="room-code" data-testid="online-room-code">
          {room.code}
        </span>
        <span className="badge">
          {room.phase === "lobby"
            ? online.waitingForPlayers
            : room.phase === "question"
              ? format(t.party.progress, { current: room.roundIndex + 1, total: room.totalRounds })
              : room.phase === "reveal"
                ? online.roundResult
                : online.finalResults}
        </span>
        {remainingSeconds !== null && room.phase === "question" && (
          <span
            className={`timer-chip${remainingSeconds <= 5 ? " timer-chip--urgent" : ""}`}
            role="timer"
            aria-label={secondsText}
          >
            <Icon name="timer" size={18} /> {remainingSeconds}
          </span>
        )}
      </div>
      <h1 id="online-room-title" className="page__title">
        {room.phase === "lobby" ? `${online.room} ${room.code}` : online.title}
      </h1>
      {statusBanner}

      <ul className="player-list" aria-label={online.players}>
        {room.players.map((player) => (
          <li key={player.id} className="player-row">
            <span className="player-row__name">
              {player.nickname}
              {player.id === you && <span className="badge">{online.you}</span>}
              {player.id === room.hostPlayerId && <span className="badge">{online.host}</span>}
            </span>
            <span className="player-row__meta">
              {room.phase === "lobby"
                ? player.id === room.hostPlayerId
                  ? online.host
                  : player.ready
                    ? <><Icon name="check" size={15} /> {online.ready}</>
                    : online.notReady
                : `${player.score}`}
              {!player.connected && ` · ${online.reconnecting}`}
            </span>
          </li>
        ))}
      </ul>

      {room.phase === "lobby" && (
        <>
          <div className="page__actions">
            {!isHost && (
              <button
                type="button"
                className="cta"
                onClick={() => action((socket, ack) => socket.emit("room:ready", { ready: !myPlayer?.ready }, ack))}
                data-testid="online-ready"
              >
                {myPlayer?.ready ? online.notReady : online.markReady}
              </button>
            )}
            {isHost && (
              <button
                type="button"
                className="cta"
                disabled={!canStart}
                onClick={() => action((socket, ack) => socket.emit("game:start", {}, ack))}
                data-testid="online-start"
              >
                {online.startGame}
              </button>
            )}
            <button
              type="button"
              className="button-secondary"
              onClick={async () => {
                const ok = await copyText(inviteUrl);
                setCopied(ok ? online.inviteCopied : t.share.copyFailed);
              }}
            >
              {online.copyInvite}
            </button>
            <button type="button" className="button-secondary" onClick={disconnect}>
              {online.leaveRoom}
            </button>
          </div>
          <p className="hint" role="status" aria-live="polite">
            {copied || (!canStart && isHost ? online.waitingReady : "")}
          </p>
          <p className="source-text">
            {t.online.roomCode}: <strong>{inviteCode}</strong>
          </p>
        </>
      )}

      {room.phase === "question" && room.prompt && (
        <>
          <p className="badge">{room.prompt.kind === "poetry" ? t.nav.poetry : t.nav.party}</p>
          <h2 className="page__title game-prompt">{room.prompt.prompt[locale]}</h2>
          {room.prompt.emoji && (
            <p className="emoji-clue">
              <span className="sr-only">{t.party.emojiClueLabel}: </span>
              {room.prompt.emoji}
            </p>
          )}
          {submittedRound === room.prompt.roundId ? (
            <p className="notice-banner" role="status">
              <Icon name="check" size={16} /> {online.answered} {online.answerSubmitted}
            </p>
          ) : (
            <div className="option-grid" role="group" aria-label={t.party.chooseAnswer}>
              {room.prompt.options.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={`option-button${selected === option.id ? " is-selected" : ""}`}
                  data-testid={`online-option-${option.id}`}
                  onClick={() => {
                    const roundId = room.prompt?.roundId;
                    if (!roundId) return;
                    setSelected(option.id);
                    action((socket, ack) =>
                      socket.emit("round:answer", { roundId, optionId: option.id }, (result) => {
                        if (result.ok) setSubmittedRound(roundId);
                        ack(result);
                      }),
                    );
                  }}
                >
                  {room.prompt?.kind === "poetry" ? (
                    <span dir="rtl" lang="fa">
                      {option.text.fa}
                    </span>
                  ) : (
                    option.text[locale]
                  )}
                </button>
              ))}
            </div>
          )}
          <p className="hint">{online.waitingReady}</p>
        </>
      )}

      {room.phase === "reveal" && room.reveal && (
        <>
          <h2 className="page__title">{online.roundResult}</h2>
          <div className="reveal-card">
            <p className="reveal-label">{t.party.correctAnswerLabel}</p>
            <p
              className={`reveal-answer${room.reveal.options.some((option) => option.id === room.reveal?.correctOptionId) ? "" : ""}`}
            >
              {room.reveal.options.find((option) => option.id === room.reveal?.correctOptionId)?.text[locale]}
            </p>
            {room.reveal.explanation && (
              <>
                <p className="reveal-label">{t.party.explanationLabel}</p>
                <p>{room.reveal.explanation[locale]}</p>
              </>
            )}
            {room.reveal.attribution && (
              <>
                <p className="reveal-label">{t.party.sourceLabel}</p>
                <p className="source-text">
                  {room.reveal.attribution.title} — {room.reveal.attribution.reference}
                </p>
              </>
            )}
          </div>
          <ul className="answer-list">
            {room.players.map((player) => {
              const answer = room.reveal?.answers[player.id];
              const option = room.reveal?.options.find((item) => item.id === answer?.optionId);
              return (
                <li key={player.id} className="answer-row">
                  <span className="answer-row__team">{player.nickname}</span>
                  <span>{option ? option.text[locale] : "—"}</span>
                  <span className={`answer-mark ${answer?.correct ? "is-correct" : "is-wrong"}`}>
                    <Icon name={answer?.correct ? "check" : "close"} size={15} /> {player.score}
                  </span>
                </li>
              );
            })}
          </ul>
          <div className="page__actions">
            {isHost && (
              <button
                type="button"
                className="cta"
                onClick={() => action((socket, ack) => socket.emit("game:advance", {}, ack))}
                data-testid="online-advance"
              >
                {room.roundIndex + 1 >= room.totalRounds ? online.finalResults : online.nextRound}
              </button>
            )}
            {!isHost && <p className="hint">{online.waitingHost}</p>}
            <button type="button" className="button-secondary" onClick={disconnect}>
              {online.leaveRoom}
            </button>
          </div>
        </>
      )}

      {room.phase === "finished" && standings && (
        <>
          <h2 className="page__title">{online.finalResults}</h2>
          <ol className="standings" data-testid="online-standings">
            {standings.map((row) => (
              <li key={row.playerId} className="standings__row">
                <span className="standings__rank">#{row.rank}</span>
                <span className="standings__name">{row.nickname}</span>
                <span className="standings__score">{row.score}</span>
              </li>
            ))}
          </ol>
          <div className="page__actions">
            {isHost && (
              <button
                type="button"
                className="cta"
                onClick={() => action((socket, ack) => socket.emit("game:rematch", {}, ack))}
              >
                {online.rematch}
              </button>
            )}
            {!isHost && <p className="hint">{online.waitingRematch}</p>}
            <button type="button" className="button-secondary" onClick={disconnect}>
              {online.leaveRoom}
            </button>
          </div>
        </>
      )}

      <p className="sr-only" role="status" aria-live="polite">
        {secondsText ? "" : ""}
      </p>
    </section>
  );
}

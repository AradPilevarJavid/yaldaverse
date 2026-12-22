import { SHARE_DIMENSIONS, type ShareCardProps, type ShareFormat } from "@yaldaverse/shared";

const COLORS = {
  night: "#140a10",
  burgundy: "#4b0f21",
  burgundyDeep: "#2c0914",
  pomegranate: "#b3243c",
  cream: "#fdf3e3",
  muted: "#e0c9ad",
  gold: "#c9a35c",
  goldSoft: "#e6cf9a",
};

const FONT_STACK = '"Vazirmatn", "Noto Naskh Arabic", Tahoma, "Segoe UI", sans-serif';

function deterministicStar(index: number): number {
  const value = Math.sin(index * 12.9898 + 78.233) * 43758.5453;
  return value - Math.floor(value);
}

function drawBackground(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, COLORS.burgundyDeep);
  gradient.addColorStop(0.5, COLORS.burgundy);
  gradient.addColorStop(1, COLORS.night);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  // Subtle stars
  for (let index = 0; index < 90; index += 1) {
    const x = deterministicStar(index * 2) * width;
    const y = deterministicStar(index * 2 + 1) * height * 0.82;
    const radius = 1 + deterministicStar(index * 3 + 5) * 2.2;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(253, 243, 227, ${0.18 + deterministicStar(index * 5) * 0.5})`;
    ctx.fill();
  }

  // Geometric border
  ctx.strokeStyle = "rgba(201, 163, 92, 0.8)";
  ctx.lineWidth = 4;
  const inset = 44;
  ctx.strokeRect(inset, inset, width - inset * 2, height - inset * 2);
  ctx.strokeStyle = "rgba(201, 163, 92, 0.35)";
  ctx.lineWidth = 2;
  ctx.strokeRect(inset + 16, inset + 16, width - (inset + 16) * 2, height - (inset + 16) * 2);

  // Corner diamonds
  ctx.fillStyle = COLORS.gold;
  const corners: [number, number][] = [
    [inset, inset],
    [width - inset, inset],
    [inset, height - inset],
    [width - inset, height - inset],
  ];
  for (const [cx, cy] of corners) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-9, -9, 18, 18);
    ctx.restore();
  }

  // Decorative pomegranate circles at the bottom corners
  const drawMotif = (cx: number, cy: number, flip: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(flip, 1);
    ctx.strokeStyle = "rgba(201, 163, 92, 0.22)";
    ctx.lineWidth = 3;
    for (let ring = 1; ring <= 3; ring += 1) {
      ctx.beginPath();
      ctx.arc(0, 0, ring * 46, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(179, 36, 60, 0.28)";
    for (let index = 0; index < 8; index += 1) {
      const angle = (index / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * 92, Math.sin(angle) * 92, 20, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };
  drawMotif(width - 40, height - 40, -1);
  drawMotif(40, height - 40, 1);
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth || current === "") {
        if (current === "" && ctx.measureText(word).width > maxWidth) {
          // Break a very long token character by character.
          let chunk = "";
          for (const char of word) {
            if (ctx.measureText(chunk + char).width > maxWidth && chunk) {
              lines.push(chunk);
              chunk = char;
            } else {
              chunk += char;
            }
          }
          current = chunk;
        } else {
          current = candidate;
        }
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines.length > 0 ? lines : [""];
}

function drawCenteredLines(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  centerX: number,
  startY: number,
  lineHeight: number,
  maxLines = 6,
): number {
  const visible = lines.slice(0, maxLines);
  if (lines.length > maxLines && visible.length > 0) {
    visible[visible.length - 1] = `${visible[visible.length - 1]}…`;
  }
  let y = startY;
  for (const line of visible) {
    ctx.fillText(line, centerX, y);
    y += lineHeight;
  }
  return y;
}

async function waitForFonts(): Promise<void> {
  if (typeof document === "undefined" || !("fonts" in document)) return;
  try {
    await Promise.race([
      document.fonts.ready,
      new Promise<void>((resolve) => {
        setTimeout(resolve, 1500);
      }),
    ]);
  } catch {
    // Render with the fallback stack.
  }
}

export async function renderShareCard(
  props: ShareCardProps,
  format: ShareFormat = "portrait",
): Promise<HTMLCanvasElement> {
  await waitForFonts();
  const { width, height } = SHARE_DIMENSIONS[format];
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not supported on this device.");

  const isRtl = props.locale === "fa";
  const centerX = width / 2;
  const maxTextWidth = width - 180;
  ctx.direction = isRtl ? "rtl" : "ltr";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  drawBackground(ctx, width, height);

  // Brand mark
  ctx.fillStyle = COLORS.goldSoft;
  ctx.font = `600 34px ${FONT_STACK}`;
  ctx.fillText(isRtl ? "یلداورس · YALDAVERSE" : "YALDAVERSE · یلداورس", centerX, 120);

  // Emblem
  ctx.font = `120px ${FONT_STACK}`;
  ctx.fillText(props.emblem ?? "🍉", centerX, format === "portrait" ? 285 : 250);

  // Activity title
  ctx.fillStyle = COLORS.goldSoft;
  ctx.font = `600 36px ${FONT_STACK}`;
  const titleLines = wrapText(ctx, props.title, maxTextWidth);
  let y = format === "portrait" ? 360 : 315;
  y = drawCenteredLines(ctx, titleLines, centerX, y, 46, 2);

  // Result
  ctx.fillStyle = COLORS.cream;
  const resultFontSize = props.activity === "fal" ? 48 : format === "portrait" ? 68 : 60;
  ctx.font = `700 ${resultFontSize}px ${FONT_STACK}`;
  const resultLines = wrapText(ctx, props.result, maxTextWidth);
  y += props.activity === "fal" ? 30 : format === "portrait" ? 70 : 50;
  y = drawCenteredLines(ctx, resultLines, centerX, y, resultFontSize * 1.35, 4);

  // Divider
  y += 10;
  ctx.strokeStyle = "rgba(201, 163, 92, 0.75)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(centerX - 140, y);
  ctx.lineTo(centerX + 140, y);
  ctx.stroke();
  ctx.fillStyle = COLORS.gold;
  ctx.save();
  ctx.translate(centerX, y);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-8, -8, 16, 16);
  ctx.restore();
  y += props.activity === "fal" ? 35 : 64;

  // Subtitle
  if (props.subtitle) {
    ctx.fillStyle = COLORS.muted;
    ctx.font = `400 34px ${FONT_STACK}`;
    const subtitleLines = wrapText(ctx, props.subtitle, maxTextWidth);
    y = drawCenteredLines(ctx, subtitleLines, centerX, y, 46, 2);
    y += 24;
  }

  // Details
  if (props.details && props.details.length > 0) {
    ctx.fillStyle = COLORS.cream;
    ctx.font = `500 34px ${FONT_STACK}`;
    const maxDetails = format === "portrait" ? 7 : 5;
    for (const detail of props.details.slice(0, maxDetails)) {
      const lines = wrapText(ctx, detail, maxTextWidth);
      y = drawCenteredLines(ctx, lines, centerX, y, 50, 2);
      y += 14;
    }
    if (props.details.length > maxDetails) {
      ctx.fillStyle = COLORS.muted;
      ctx.font = `400 30px ${FONT_STACK}`;
      ctx.fillText("…", centerX, y);
    }
  }

  // Footer URL
  const footerY = height - 100;
  ctx.fillStyle = "rgba(201, 163, 92, 0.75)";
  const hasCredit = Boolean(props.sourceCredit || props.contentNotice);
  ctx.fillRect(160, footerY - (hasCredit ? 105 : 62), width - 320, 2);
  if (props.contentNotice) {
    ctx.fillStyle = COLORS.muted;
    ctx.font = `400 25px ${FONT_STACK}`;
    ctx.fillText(props.contentNotice, centerX, footerY - 76, maxTextWidth);
  }
  if (props.sourceCredit) {
    ctx.fillStyle = COLORS.goldSoft;
    ctx.font = `400 24px ${FONT_STACK}`;
    ctx.fillText(props.sourceCredit, centerX, footerY - 43, maxTextWidth);
  }
  ctx.fillStyle = COLORS.goldSoft;
  ctx.font = `500 28px ${FONT_STACK}`;
  const url = props.appUrl.replace(/^https?:\/\//, "").replace(/\/$/, "");
  ctx.fillText(url, centerX, footerY);
  ctx.fillStyle = COLORS.muted;
  ctx.font = `400 24px ${FONT_STACK}`;
  ctx.fillText(isRtl ? "یلدا مبارک" : "Happy Yalda", centerX, footerY + 38);

  return canvas;
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Could not create image."));
    }, "image/png");
  });
}

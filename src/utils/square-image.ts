// 管理画面（EmDash）から上げた記事の写真を、正方形の WebP で出すための住所を作る（2026-11-30 佐藤さん決定・案B）。
// 元の写真は R2 にそのまま残し、表示するときに /sq/〇〇/1200.webp（src/pages/sq/[ref]/[file].ts）で
// 1200×1200 などに切り抜いて変換する。切り抜く位置は管理画面の「注目点（フォーカルポイント）」、未設定なら真ん中。
// WordPress から取り込んだ画像（wp-content の住所や番号だけのもの）は対象外。

const INTERNAL_MEDIA_PREFIX = "/_emdash/api/media/file/";
const SAFE_REF = /^[A-Za-z0-9._-]+$/;
// EmDash のメディアの番号（ULID）
const MEDIA_ID = /^[0-9A-HJKMNP-TV-Z]{26}$/i;

/** 出せる幅。本文は最大約810px なので、高画質の画面向けに 1200 まで用意する */
export const SQUARE_WIDTHS = [400, 800, 1200] as const;
export type SquareWidth = (typeof SQUARE_WIDTHS)[number];

const keyFromUrl = (value: unknown): string | undefined => {
	if (typeof value !== "string" || !value) return undefined;
	let pathname: string;
	try {
		pathname = new URL(value, "http://localhost").pathname;
	} catch {
		return undefined;
	}
	if (!pathname.startsWith(INTERNAL_MEDIA_PREFIX)) return undefined;
	const key = decodeURIComponent(pathname.slice(INTERNAL_MEDIA_PREFIX.length));
	return SAFE_REF.test(key) ? key : undefined;
};

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

/**
 * EmDash に上げた画像なら、その保存名（なければメディア番号）を返す。それ以外は undefined。
 * 本文の画像（node.asset）とアイキャッチ（featured_image）の両方の形を受け付ける。
 */
export function emdashMediaRef(value: unknown): string | undefined {
	if (!isRecord(value)) return undefined;
	if (typeof value.provider === "string" && value.provider && value.provider !== "local") return undefined;
	const meta = isRecord(value.meta) ? value.meta : undefined;
	const storageKey = typeof meta?.storageKey === "string" && SAFE_REF.test(meta.storageKey) ? meta.storageKey : undefined;
	const fromUrl = keyFromUrl(value.url) ?? keyFromUrl(value.src);
	if (storageKey || fromUrl) return storageKey ?? fromUrl;
	// 住所を持たず、番号だけのもの（外部の住所を持つものは除く）
	if (value.url || value.src) return undefined;
	const id = typeof value._ref === "string" ? value._ref : typeof value.id === "string" ? value.id : undefined;
	return id && MEDIA_ID.test(id) ? id : undefined;
}

/** 正方形の画像の住所。format は SNS 共有用に jpg も選べる */
export function squareUrl(ref: string, width: SquareWidth = 1200, format: "webp" | "jpg" = "webp"): string {
	return `/sq/${encodeURIComponent(ref)}/${width}.${format}`;
}

/** srcset（400w・800w・1200w） */
export function squareSrcset(ref: string): string {
	return SQUARE_WIDTHS.map((w) => `${squareUrl(ref, w)} ${w}w`).join(", ");
}

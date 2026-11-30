// 記事の写真を正方形にして出す（2026-11-30 佐藤さん決定・案B）。住所: /sq/{保存名かメディア番号}/{幅}.{webp|jpg}
// 元の写真（R2）はそのまま。Cloudflare Images（IMAGES バインド）で切り抜き・縮小・形式変換をする。
// 切り抜く位置は管理画面の「注目点（フォーカルポイント）」（media.focal_x / focal_y）。未設定なら真ん中。
// EmDash のメディア一覧に載っている画像だけを扱う（R2 の他のものは読まない）。
// 作った画像は Cloudflare の入口（Cache API）に置き、同じものを何度も変換しない。
// 注目点を変えたときは、ブラウザに残った古い画像が消えるまで最大1時間かかる。
import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { SQUARE_WIDTHS } from "../../../utils/square-image";

export const prerender = false;

const SAFE_REF = /^[A-Za-z0-9._-]+$/;
const FILE = /^(\d+)\.(webp|jpg)$/;
const QUALITY = 82;
const BROWSER_CACHE = "public, max-age=3600, stale-while-revalidate=86400";

type MediaRow = { storage_key: string; mime_type: string; focal_x: number | null; focal_y: number | null };

const notFound = () => new Response("Not Found", { status: 404, headers: { "Cache-Control": "public, max-age=60" } });

const focal = (v: number | null): number => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 1 ? v : 0.5);

export const GET: APIRoute = async ({ params }) => {
	const ref = params.ref ?? "";
	const m = FILE.exec(params.file ?? "");
	if (!SAFE_REF.test(ref) || !m) return notFound();
	const width = Number(m[1]);
	if (!(SQUARE_WIDTHS as readonly number[]).includes(width)) return notFound();
	const format = m[2] === "jpg" ? "image/jpeg" : "image/webp";

	const row = await env.DB.prepare(
		"SELECT storage_key, mime_type, focal_x, focal_y FROM media WHERE (storage_key = ?1 OR id = ?1) AND status = 'ready' LIMIT 1",
	)
		.bind(ref)
		.first<MediaRow>();
	if (!row || !/^image\/(jpeg|png|webp|avif|gif)$/.test(row.mime_type)) return notFound();

	const x = focal(row.focal_x);
	const y = focal(row.focal_y);
	// 注目点を変えると別の画像として作り直されるよう、置き場所の名前に入れる
	const cacheKey = new Request(`https://sq.internal/${row.storage_key}/${width}.${m[2]}?x=${x}&y=${y}&q=${QUALITY}`);
	const cache = (caches as unknown as { default: Cache }).default;
	const hit = await cache.match(cacheKey);
	if (hit) {
		const res = new Response(hit.body, hit);
		res.headers.set("Cache-Control", BROWSER_CACHE);
		return res;
	}

	const source = await env.MEDIA.get(row.storage_key);
	if (!source) return notFound();
	let bytes: ArrayBuffer;
	try {
		const out = await env.IMAGES.input(source.body)
			.transform({ width, height: width, fit: "cover", gravity: { x, y, mode: "box-center" } })
			.output({ format, quality: QUALITY });
		bytes = await out.response().arrayBuffer();
	} catch (error) {
		console.error("[sq] image transform failed:", error);
		return new Response("Internal Server Error", { status: 500 });
	}

	const headers = { "Content-Type": format, "X-Content-Type-Options": "nosniff" };
	await cache.put(cacheKey, new Response(bytes, { headers: { ...headers, "Cache-Control": "public, max-age=2592000" } }));
	return new Response(bytes, { headers: { ...headers, "Cache-Control": BROWSER_CACHE } });
};

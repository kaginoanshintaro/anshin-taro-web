import { defineMiddleware } from "astro:middleware";
import { getEmDashCollection } from "emdash";
import { withPhraseBreaks } from "./utils/phrase-break";

// 公開ページは WordPress と同じく末尾スラッシュ付きに揃える。
// astro.config の trailingSlash: "always" は EmDash の管理画面・API（/_emdash/...）まで
// 404 にするため使わず、ここで公開側だけリダイレクトする。
const handle = defineMiddleware(async (context, next) => {
	const { pathname, search } = context.url;
	// 本番切り替え（2026-11-16）: www 付きは今の WordPress と同じく www なしへ転送
	if (context.url.hostname === "www.kagino-anshin-taro.com") {
		context.cache?.set(false);
		return context.redirect(`https://kagino-anshin-taro.com${pathname}${search}`, 301);
	}
	// 今の WordPress と同じ動きに揃える転送（2026-11-16、本番切り替え前チェック）
	//  - 投稿者ページは本番ではトップへ転送されている
	//  - WordPress 標準のサイトマップを見に来る検索エンジン向けに新しいサイトマップへ
	if (pathname === "/author/anshin-taro/" || pathname === "/author/anshin-taro") {
		context.cache?.set(false);
		return context.redirect("/", 301);
	}
	// 旧 WordPress でトップに使っていた固定ページ「HOME」。新サイトでは古い内容のまま別ページとして
	// 開けてしまい、Google 検索のサイトリンク「いつ」に出ていた（2026-11-30）。トップへ転送する
	if (pathname === "/home/" || pathname === "/home") {
		context.cache?.set(false);
		return context.redirect("/", 301);
	}
	if (pathname === "/wp-sitemap.xml") {
		context.cache?.set(false);
		return context.redirect("/sitemap.xml", 301);
	}
	// サイトマップ（EmDash 標準）の住所を、実際に開く住所に直す（2026-11-30 Search Console で発覚）
	if (/^\/sitemap-(pages|posts)\.xml$/.test(pathname)) {
		return fixSitemap(await next(), pathname === "/sitemap-pages.xml");
	}
	if (pathname.startsWith("/_") || pathname.startsWith("/api/") || /\.[a-z0-9]+$/i.test(pathname)) {
		return next();
	}
	if (pathname.endsWith("/") || pathname === "/404") {
		// 公開ページの日本語に文節の切れ目を入れる（src/utils/phrase-break.ts）。
		// 管理者がページ上で直接編集するとき（編集モード・プレビュー）は元の文のまま返す
		const editing = context.cookies.get("emdash-edit-mode")?.value === "true" || context.url.searchParams.has("_edit") || context.url.searchParams.has("_preview");
		return editing ? next() : withPhraseBreaks(await next());
	}
	// リダイレクトはページのキャッシュに入れない（EmDash の Route Caching の注意）
	context.cache?.set(false);
	return context.redirect(`${pathname}/${search}`, 301);
});

// EmDash 標準のサイトマップは、全ページを末尾の「/」なしで出し（→ 301 転送がはさまる）、
// 親ページを持つ固定ページ（コラム10本の /column/〇〇/ など）を親なしの住所（→ 404）で出す。
// 中身の <loc> を、公開ページと同じ「親/スラッグ/」の形に直して返す。
async function fixSitemap(res: Response, isPages: boolean): Promise<Response> {
	if (!res.ok) return res;
	const xml = await res.text();
	const parentOf = new Map<string, string>();
	if (isPages) {
		try {
			const { entries } = await getEmDashCollection("pages", { limit: 500 });
			for (const p of entries) {
				const parent = (p.data.parent_slug as string | undefined) ?? "";
				if (parent) parentOf.set(p.id, parent);
			}
		} catch {
			// 読めなかったときは末尾の「/」だけ直す
		}
	}
	// トップへ転送している /home/ はサイトマップから外す
	const withoutHome = xml.replace(/<url>(?:(?!<\/url>)[\s\S])*?<loc>[^<]*\/home\/?<\/loc>[\s\S]*?<\/url>\s*/g, "");
	const fixed = withoutHome.replace(/<loc>([^<]+)<\/loc>/g, (whole, loc: string) => {
		let url: URL;
		try {
			url = new URL(loc.replace(/&amp;/g, "&"));
		} catch {
			return whole;
		}
		// 画像（<image:loc>）は対象外。ページの住所だけ直す
		if (/\.[a-z0-9]+$/i.test(url.pathname)) return whole;
		const segs = url.pathname.split("/").filter(Boolean);
		if (isPages && segs.length === 1) {
			let slug = segs[0];
			try {
				slug = decodeURIComponent(slug);
			} catch {}
			const parent = parentOf.get(slug);
			if (parent) segs.unshift(encodeURIComponent(parent));
		}
		url.pathname = segs.length ? `/${segs.join("/")}/` : "/";
		return `<loc>${url.toString().replace(/&/g, "&amp;")}</loc>`;
	});
	const headers = new Headers(res.headers);
	headers.delete("content-length");
	return new Response(fixed, { status: res.status, headers });
}

// 本番切り替え後（2026-11-16）: テスト用URL（workers.dev）は管理画面とプレビュー用に残すが、
// 本番と同じ中身が検索に二重で載らないよう、検索エンジンには登録しないよう伝える
export const onRequest = defineMiddleware(async (context, next) => {
	const res = await handle(context, next);
	if (res && context.url.hostname.endsWith(".workers.dev")) {
		const copy = new Response(res.body, res);
		copy.headers.set("X-Robots-Tag", "noindex, nofollow");
		return copy;
	}
	return res;
});

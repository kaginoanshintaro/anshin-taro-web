/**
 * 店の基本情報。今の WordPress（2026-10-19 のエクスポート）の
 * トップページ・会社概要・メニューから写したもの。
 */
/**
 * Cloudflare Turnstile（問い合わせフォームの迷惑送信よけ、2026-11-19 佐藤さん決定）のサイトキー。
 * 公開してよい値。空のあいだは確認欄を出さず、受け口も確認しない。
 * 対になる秘密の鍵は Worker シークレット TURNSTILE_SECRET_KEY。
 */
export const TURNSTILE_SITE_KEY = "0x4AAAAAAGIpvcu9U3E7gjKZ";

export const site = {
	name: "カギの安心太郎株式会社",
	shortName: "カギの安心太郎",
	tagline: "大分の一人社長の鍵屋さん",
	// トップページの検索結果の説明文（meta description）。2026-12-01 佐藤さん選択（案B）
	topDescription: "大分市の鍵屋さん。鍵開け・修理・交換・合鍵作成を、代表の佐藤が電話から作業まで一人で対応します。お電話は24時間受付。",
	tel: { label: "097-560-0687", href: "tel:0975600687" },
	/** 公式LINE（今のトップの「友だち追加」ボタンのリンク） */
	line: "https://lin.ee/Ilys8UT",
	/** 佐藤の Instagram（2026-11-16 佐藤さんの画面で確認。kagino.anshin.taro） */
	instagram: "https://www.instagram.com/kagino.anshin.taro/",
	/** 佐藤の Substack（2026-11-16 佐藤さん指定） */
	substack: "https://justalocksmith.substack.com/",
	address: "〒870-1177 大分県大分市富士見が丘西1-3-1第一グリーンプラザビル東側簡易店舗",
	postalCode: "870-1177",
	addressLine: "大分県大分市富士見が丘西1-3-1 第一グリーンプラザビル東側簡易店舗",
	/** 会社概要・お問い合わせページに載っているアドレス */
	email: "kagino.anshin.taro@gmail.com",
	business: "鍵の開錠および修理交換、鍵と防犯機器の販売、取付、合鍵作成",
	/** 店舗の営業時間と定休日（佐藤さん 2026-11-15）。電話は24時間受付 */
	shopHours: "12:00〜17:00",
	closedDay: "水曜日",
	holidayNote: "祝日などで休みにする場合あり",
	areas:
		"大分市・別府市・速見郡・玖珠郡・中津市・日田市・佐伯市・臼杵市・津久見市・竹田市・豊後高田市・杵築市・宇佐市・豊後大野市・由布市・国東市・熊本県一部地域（小国町・南小国町・産山村・阿蘇市・高森町）",
	/** 鍵開けの出動エリア（短い言い方）と到着までの目安（2026-12-17・22 佐藤さん） */
	dispatchAreaShort: "大分県全域と熊本県の一部（阿蘇市あたり）",
	arrival: [
		{ where: "大分市内", time: "最短30〜40分ほど" },
		{ where: "県北・県南", time: "1時間ほど" },
		{ where: "日田市・熊本県", time: "1時間半〜2時間ほど" },
	],
};

/** 今の「グロナビ」メニューの上の階層（並び順もそのまま）。ハチ駆除事業は佐藤さんの指示で外した */
export const globalNav = [
	{ label: "HOME", href: "/" },
	{ label: "サービス料金", href: "/price/" },
	{ label: "施工事例", href: "/examples/" },
	{ label: "お役立ち", href: "/tipshints/" },
	{ label: "会社概要・アクセス", href: "/profile/" },
	{ label: "お問い合わせ", href: "/contact/" },
	{ label: "プライバシーポリシー", href: "/privacy-policy/" },
	{ label: "利用規約", href: "/terms/" },
];

/** リンク集（/link/）は佐藤さんの指示でメニューから外した（2026-10-26） */
export const footerNav = [
	{ label: "会社概要・アクセス", href: "/profile/" },
	{ label: "お問い合わせ", href: "/contact/" },
	{ label: "プライバシーポリシー", href: "/privacy-policy/" },
	{ label: "利用規約", href: "/terms/" },
];

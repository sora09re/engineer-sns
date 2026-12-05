const seq = (s) => {
	const keys = Object.keys(s)
		.map(Number)
		.sort((a, b) => a - b);
	return keys.map((k) => s[k]);
};

export const title = "Timeline Cache Sync on Post Creation";

export const state = (v) => {
	const cacheList = seq(v.cache).join(", ");
	const dbList = seq(v.db).join(", ");
	const fetch =
		v.fetchState === "idle"
			? "no fetch"
			: v.fetchState === "requested"
				? "fetch requested"
				: "fetch ready";
	return `DB [${dbList}] | Cache [${cacheList}] | ${fetch}`;
};

export const step = (action) => {
	switch (action) {
		case "SubmitPost":
			return "user submits post";
		case "ServerSavePost":
			return "server saves post";
		case "ClientAfterPostCreated":
			return "client runs afterPostCreated";
		case "StartBackgroundFetch":
			return "background timeline fetch starts";
		case "ServerReadTimeline":
			return "server reads timeline";
		case "ClientReceiveTimeline":
			return "client applies timeline response";
		case "Done":
			return "all operations settled";
		default:
			return action;
	}
};

import { browserHistory, type RouterHistory, useNavigate } from "@solidjs/router";

const appIndexKey = "_appIndex";

const isRecord = (value: unknown): value is Record<string, unknown> => {
	return typeof value === "object" && value !== null;
};

const readAppIndex = () => {
	const state: unknown = window.history.state;
	if (!isRecord(state)) {
		return undefined;
	}
	const value = state[appIndexKey];
	return typeof value === "number" ? value : undefined;
};

let currentAppIndex = 0;

export const createAppHistory = (): RouterHistory => {
	const base = browserHistory();
	const existing = readAppIndex();
	if (existing === undefined) {
		currentAppIndex = 0;
		const existingState = isRecord(window.history.state) ? window.history.state : {};
		window.history.replaceState({ ...existingState, [appIndexKey]: 0 }, "");
	} else {
		currentAppIndex = existing;
	}
	return {
		...base,
		set(next) {
			const nextIndex = next.replace ? currentAppIndex : currentAppIndex + 1;
			currentAppIndex = nextIndex;
			const nextState = isRecord(next.state) ? next.state : {};
			base.set({ ...next, state: { ...nextState, [appIndexKey]: nextIndex } });
		},
		init(notify) {
			return (
				base.init?.((value) => {
					currentAppIndex = readAppIndex() ?? 0;
					notify(value);
				}) ?? (() => {})
			);
		},
	};
};

export const useGoBack = () => {
	const navigate = useNavigate();
	return () => {
		if (currentAppIndex > 0) {
			navigate(-1);
		} else {
			navigate("/");
		}
	};
};

import { type Browser, test as base } from "@e2e-dev/web";
import { expect, type Screen } from "e2e";

import type config from "../../e2e.config";
import type { TestUser } from "./services";
import type { TestAccount } from "./supabase";

interface Fixtures {
	blockExternalRequests: void;
	createUser: (options?: { withProfile?: boolean; name?: string }) => Promise<TestUser>;
	signIn: (account: TestAccount) => Promise<void>;
}

export const test = base.extend<Fixtures, {}, typeof config>({
	blockExternalRequests: [
		async ({ browser }, use) => {
			await browser.route(/^https?:\/\/(?!(localhost|127\.0\.0\.1)[:/])/, (route) => {
				return route.abort();
			});
			await use();
		},
		{ auto: true },
	],
	createUser: async ({ services }, use) => {
		await use((options = {}) => {
			return services.supabase.createUser(options);
		});
	},
	signIn: async ({ app, browser, services }, use) => {
		await use(async (account) => {
			const session = await services.supabase.session(account);
			await app.open("/auth/signin");
			await browser.evaluate(
				([key, value]) => {
					localStorage.setItem(key, value);
					return null;
				},
				[services.supabase.storageKey, session],
			);
		});
	},
});

export { expect };

export const postCard = (screen: Screen, text: string) => {
	return screen.getByRole("article").filter({ hasText: text });
};

export const notification = (screen: Screen, message: string) => {
	return screen.getByRole("alert").filter({ hasText: message });
};

export const respondNotFoundFrom = (browser: Browser, pathname: string) => {
	const escaped = pathname.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	return browser.route(
		{ method: "GET", url: new RegExp(`^https?://[^/]+${escaped}(\\?.*)?$`) },
		(route) => {
			return route.fulfill({ status: 404, json: { message: "見つかりません。" } });
		},
	);
};

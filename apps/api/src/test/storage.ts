import { readEnv } from "../env";
import type { StorageConfig } from "../infrastructure/storage/profile-image-storage";

const { SUPABASE_URL: url, SUPABASE_SECRET_KEY: secretKey } = readEnv();

export const storageConfig: StorageConfig = { url, secretKey };

const PUBLIC_PREFIX = "/storage/v1/object/public/profile_image/";

export const deleteUploadedImages = async (publicUrls: string[]) => {
	const names = publicUrls.map((publicUrl) =>
		new URL(publicUrl).pathname.slice(PUBLIC_PREFIX.length),
	);
	await fetch(`${url}/storage/v1/object/profile_image`, {
		method: "DELETE",
		headers: {
			apikey: secretKey,
			Authorization: `Bearer ${secretKey}`,
			"Content-Type": "application/json",
		},
		body: JSON.stringify({ prefixes: names }),
	});
};

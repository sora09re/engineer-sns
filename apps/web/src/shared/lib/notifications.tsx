import { IconX } from "@tabler/icons-react";
import { type ReactNode, useSyncExternalStore } from "react";

import { Loader } from "../ui/Loader";

export interface NotificationData {
	id?: string;
	title: string;
	message: string;
	color?: "red" | "green";
	icon?: ReactNode;
	autoClose?: number | false;
	withCloseButton?: boolean;
	loading?: { label: string };
}

type Shown = NotificationData & { id: string };

let shown: Shown[] = [];
const listeners = new Set<() => void>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();
let nextId = 0;

const publish = (next: Shown[]) => {
	shown = next;
	listeners.forEach((listener) => listener());
};

const hide = (id: string) => {
	clearTimeout(timers.get(id));
	timers.delete(id);
	publish(shown.filter((notification) => notification.id !== id));
};

const show = (data: NotificationData) => {
	const id = data.id ?? `notification-${nextId++}`;
	const notification = { ...data, id };
	clearTimeout(timers.get(id));
	timers.delete(id);
	const exists = shown.some((item) => item.id === id);
	publish(
		exists ? shown.map((item) => (item.id === id ? notification : item)) : [...shown, notification],
	);
	if (data.autoClose !== false && !data.loading) {
		timers.set(
			id,
			setTimeout(() => hide(id), data.autoClose ?? 4000),
		);
	}
	return id;
};

const promise = <T,>(
	pending: Promise<T>,
	handlers: {
		loading: Omit<NotificationData, "id">;
		success: Omit<NotificationData, "id">;
		error: (error: unknown) => Omit<NotificationData, "id">;
	},
) => {
	const id = show(handlers.loading);
	const settle = (data: Omit<NotificationData, "id">) => {
		hide(id);
		show(data);
	};
	pending.then(
		() => settle(handlers.success),
		(error: unknown) => settle(handlers.error(error)),
	);
};

const clean = () => {
	timers.forEach((timer) => clearTimeout(timer));
	timers.clear();
	publish([]);
};

export const notifications = { show, hide, promise, clean };

export const publicNotifications: {
	show: (data: Omit<NotificationData, "loading">) => string;
	hide: (id: string) => void;
	clean: () => void;
} = { show, hide, clean };

const subscribe = (listener: () => void) => {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
};

const accents = { red: "bg-danger", green: "bg-green-7" } as const;

const Notification = ({ notification }: { notification: Shown }) => {
	const { title, message, color, icon, loading, withCloseButton = true } = notification;
	return (
		<div
			role="alert"
			aria-live={color === "red" ? "assertive" : "polite"}
			className="pointer-events-auto relative flex items-center gap-3 overflow-hidden rounded-sm border border-border bg-surface py-2.5 pr-2.5 pl-5.5 shadow-md"
		>
			{loading ? (
				<Loader size="notice" role="progressbar" aria-label={loading.label} />
			) : icon ? (
				<span
					className={`flex size-7 shrink-0 items-center justify-center rounded-full text-white ${accents[color ?? "green"]}`}
				>
					{icon}
				</span>
			) : (
				<span
					className={`absolute top-1 bottom-1 left-1 w-1.5 rounded-sm ${accents[color ?? "green"]}`}
				/>
			)}
			<div className="min-w-0 flex-1">
				<div className="mb-0.5 text-sm font-medium text-bright">{title}</div>
				<div className="text-sm text-dimmed">{message}</div>
			</div>
			{withCloseButton && (
				<button
					type="button"
					aria-label="通知を閉じる"
					className="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-sm text-dimmed hover:bg-hover"
					onClick={() => hide(notification.id)}
				>
					<IconX size="1rem" />
				</button>
			)}
		</div>
	);
};

export const Notifications = () => {
	const list = useSyncExternalStore(subscribe, () => shown);
	return (
		<div className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-[440px] max-w-[calc(100%-2rem)] flex-col gap-2.5">
			{list.map((notification) => {
				return <Notification key={notification.id} notification={notification} />;
			})}
		</div>
	);
};

import { definePlugin, defineRule } from "vite-plus/lint/plugins";

type Node = { type: string; [key: string]: unknown };

const allowed = "@/shared/api/http";

const isViMock = (callee: Node) => {
	if (callee.type !== "MemberExpression") {
		return false;
	}
	const object = callee.object as Node;
	const property = callee.property as Node;
	return (
		object.type === "Identifier" &&
		object.name === "vi" &&
		property.type === "Identifier" &&
		(property.name === "mock" || property.name === "doMock")
	);
};

const noInternalMock = defineRule({
	meta: {
		messages: {
			internal: `${allowed} 以外を vi.mock しない。vi.mock("${allowed}", () => import("@/shared/testing")) で偽のサーバーにつなぎ、本物のフックを動かす。`,
		},
	},
	create(context) {
		return {
			CallExpression(node) {
				const callee = node.callee as unknown as Node;
				const [path] = node.arguments as unknown as Node[];
				if (isViMock(callee) && !(path?.type === "Literal" && path.value === allowed)) {
					context.report({ node, messageId: "internal" });
				}
			},
		};
	},
});

export default definePlugin({
	meta: { name: "test-mock" },
	rules: { "no-internal": noInternalMock },
});

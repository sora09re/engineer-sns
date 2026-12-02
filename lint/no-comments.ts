import { definePlugin, defineRule } from "vite-plus/lint/plugins";

const directivePatterns = [
	/^\/\s*<reference\s/,
	/^\s*@ts-expect-error\b/,
	/^\s*(oxlint|eslint)-(disable|enable)/,
	/^\s*[#@]__(PURE|NO_SIDE_EFFECTS)__\s*$/,
	/^\s*@vite-ignore\s*$/,
];

const isDirective = (value: string) => {
	return directivePatterns.some((pattern) => {
		return pattern.test(value);
	});
};

const noComments = defineRule({
	meta: {
		messages: {
			noComment: "コメントを書かない。直すべき実装は issue にする。",
		},
	},
	create(context) {
		return {
			"Program:exit"() {
				for (const comment of context.sourceCode.getAllComments()) {
					if (comment.type !== "Shebang" && !isDirective(comment.value)) {
						context.report({ loc: comment.loc, messageId: "noComment" });
					}
				}
			},
		};
	},
});

export default definePlugin({
	meta: { name: "local" },
	rules: { "no-comments": noComments },
});

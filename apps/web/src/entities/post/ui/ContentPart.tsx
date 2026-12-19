import "highlight.js/styles/monokai-sublime.css";

import hljs from "highlight.js/lib/core";
import bash from "highlight.js/lib/languages/bash";
import c from "highlight.js/lib/languages/c";
import cpp from "highlight.js/lib/languages/cpp";
import css from "highlight.js/lib/languages/css";
import diff from "highlight.js/lib/languages/diff";
import dockerfile from "highlight.js/lib/languages/dockerfile";
import go from "highlight.js/lib/languages/go";
import java from "highlight.js/lib/languages/java";
import javascript from "highlight.js/lib/languages/javascript";
import json from "highlight.js/lib/languages/json";
import markdown from "highlight.js/lib/languages/markdown";
import php from "highlight.js/lib/languages/php";
import plaintext from "highlight.js/lib/languages/plaintext";
import python from "highlight.js/lib/languages/python";
import ruby from "highlight.js/lib/languages/ruby";
import rust from "highlight.js/lib/languages/rust";
import shell from "highlight.js/lib/languages/shell";
import sql from "highlight.js/lib/languages/sql";
import typescript from "highlight.js/lib/languages/typescript";
import xml from "highlight.js/lib/languages/xml";
import yaml from "highlight.js/lib/languages/yaml";
import { Show } from "solid-js";

import { CopyButton } from "@/shared/ui";

import type { ParsedContent } from "../lib/parseContent";

const registeredLanguages = {
	bash,
	c,
	cpp,
	css,
	diff,
	dockerfile,
	go,
	java,
	javascript,
	json,
	markdown,
	php,
	plaintext,
	python,
	ruby,
	rust,
	shell,
	sql,
	typescript,
	xml,
	yaml,
} as const;

for (const [name, language] of Object.entries(registeredLanguages)) {
	hljs.registerLanguage(name, language);
}

const highlight = (code: string, language: string | null) => {
	const known = language !== null && hljs.getLanguage(language) ? language : "plaintext";
	return hljs.highlight(code, { language: known }).value;
};

type CodePart = Extract<ParsedContent, { type: "code" }>;

const CodeBlock = (props: { part: CodePart }) => {
	const value = () => props.part.content.replace(/^(?:[ \t]*\r?\n)+/, "").replace(/\s+$/, "");
	return (
		<div class="relative my-4 cursor-auto">
			<div class="absolute top-2.5 right-2.5">
				<CopyButton value={value()} />
			</div>
			<pre class="hljs block overflow-x-auto p-[0.5em]">
				<code innerHTML={highlight(value(), props.part.language)} />
			</pre>
		</div>
	);
};

export const ContentPart = (props: { part: ParsedContent }) => {
	const code = () => (props.part.type === "code" ? props.part : undefined);
	return (
		<Show
			when={code()}
			fallback={<p style={{ "white-space": "pre-wrap" }}>{props.part.content.trim()}</p>}
		>
			{(part) => <CodeBlock part={part()} />}
		</Show>
	);
};

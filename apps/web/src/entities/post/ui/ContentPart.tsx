import { Box, Text } from "@mantine/core";
import SyntaxHighlighter from "react-syntax-highlighter/dist/esm/light";
import bash from "react-syntax-highlighter/dist/esm/languages/hljs/bash";
import c from "react-syntax-highlighter/dist/esm/languages/hljs/c";
import cpp from "react-syntax-highlighter/dist/esm/languages/hljs/cpp";
import css from "react-syntax-highlighter/dist/esm/languages/hljs/css";
import diff from "react-syntax-highlighter/dist/esm/languages/hljs/diff";
import dockerfile from "react-syntax-highlighter/dist/esm/languages/hljs/dockerfile";
import go from "react-syntax-highlighter/dist/esm/languages/hljs/go";
import java from "react-syntax-highlighter/dist/esm/languages/hljs/java";
import javascript from "react-syntax-highlighter/dist/esm/languages/hljs/javascript";
import json from "react-syntax-highlighter/dist/esm/languages/hljs/json";
import markdown from "react-syntax-highlighter/dist/esm/languages/hljs/markdown";
import php from "react-syntax-highlighter/dist/esm/languages/hljs/php";
import plaintext from "react-syntax-highlighter/dist/esm/languages/hljs/plaintext";
import python from "react-syntax-highlighter/dist/esm/languages/hljs/python";
import ruby from "react-syntax-highlighter/dist/esm/languages/hljs/ruby";
import rust from "react-syntax-highlighter/dist/esm/languages/hljs/rust";
import shell from "react-syntax-highlighter/dist/esm/languages/hljs/shell";
import sql from "react-syntax-highlighter/dist/esm/languages/hljs/sql";
import typescript from "react-syntax-highlighter/dist/esm/languages/hljs/typescript";
import xml from "react-syntax-highlighter/dist/esm/languages/hljs/xml";
import yaml from "react-syntax-highlighter/dist/esm/languages/hljs/yaml";
import monokaiSublime from "react-syntax-highlighter/dist/esm/styles/hljs/monokai-sublime";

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
	SyntaxHighlighter.registerLanguage(name, language);
}

const SPACE_FOR_COPY_BUTTON = 48;

type ContentPartProps = {
	part: ParsedContent;
};

export const ContentPart: React.FC<ContentPartProps> = ({ part }) => {
	if (part.type === "code") {
		const value = part.content.replace(/^(?:[ \t]*\r?\n)+/, "").replace(/\s+$/, "");
		return (
			<Box style={{ cursor: "auto", position: "relative" }}>
				<Box style={{ position: "absolute", right: 10, top: 10 }}>
					<CopyButton value={value} />
				</Box>
				<SyntaxHighlighter
					language={part.language ?? "plaintext"}
					style={monokaiSublime}
					customStyle={{ paddingRight: SPACE_FOR_COPY_BUTTON }}
				>
					{value}
				</SyntaxHighlighter>
			</Box>
		);
	}

	return <Text style={{ whiteSpace: "pre-wrap" }}>{part.content.trim()}</Text>;
};

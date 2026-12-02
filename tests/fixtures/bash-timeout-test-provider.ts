/**
 * The outside service the Bash timeout tests talk to: a pi provider whose agent is
 * scripted turn by turn.
 *
 * BASH_TIMEOUT_TEST_SCRIPT names a JSON file holding an array of steps. Each model request
 * takes the next step:
 *
 *   { "text": "..." }                         finish with this text
 *   { "tool": "bash", "arguments": {...} }    call the named tool
 *
 * A request past the end of the array finishes with "done".
 */
import { readFileSync } from "node:fs";
import type { ExtensionAPI, ProviderModelConfig } from "@earendil-works/pi-coding-agent";
import { createAssistantMessageEventStream } from "@earendil-works/pi-ai";
import type {
	Api,
	AssistantMessage,
	JsonObject,
	Model,
	SimpleStreamOptions,
	TranscriptContext,
} from "@earendil-works/pi-ai";

const api = "bash-timeout-test";

type Step = { text: string } | { tool: string; arguments: JsonObject };

/** Whether a parsed JSON value is one scripted step: text to finish with or a tool to call. */
function isStep(value: unknown): value is Step {
	if (typeof value !== "object" || value === null) {
		return false;
	}

	if ("text" in value) {
		return typeof value.text === "string";
	}

	return (
		"tool" in value &&
		"arguments" in value &&
		typeof value.tool === "string" &&
		typeof value.arguments === "object" &&
		value.arguments !== null &&
		!Array.isArray(value.arguments)
	);
}

/** Whether a parsed JSON value is the array of steps the script file holds. */
function isStepArray(value: unknown): value is Array<Step> {
	return Array.isArray(value) && value.every(isStep);
}

/** The steps the script file holds; none when `BASH_TIMEOUT_TEST_SCRIPT` names no file. */
const scriptPath = process.env.BASH_TIMEOUT_TEST_SCRIPT;
const scriptJson: unknown = scriptPath ? JSON.parse(readFileSync(scriptPath, "utf8")) : [];

if (!isStepArray(scriptJson)) {
	throw new Error(`BASH_TIMEOUT_TEST_SCRIPT holds no array of steps: ${scriptPath}`);
}

const script: Array<Step> = scriptJson;

/** How many model requests this process has answered: each one takes the next step. */
let stepsServed = 0;

const model = (id: string): ProviderModelConfig => ({
	id,
	name: id,
	reasoning: false,
	input: ["text"],
	cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
	contextWindow: 100_000,
	maxTokens: 4096,
});

const message = (requested: Model<Api>, rest: Partial<AssistantMessage>): AssistantMessage => ({
	role: "assistant",
	content: [],
	api: requested.api,
	provider: requested.provider,
	model: requested.id,
	usage: {
		input: 1,
		output: 1,
		cacheRead: 0,
		cacheWrite: 0,
		totalTokens: 2,
		cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 },
	},
	stopReason: "stop",
	timestamp: Date.now(),
	...rest,
});

const streamSimple = (requested: Model<Api>, _context: TranscriptContext, _options?: SimpleStreamOptions) => {
	const step = script[stepsServed] ?? { text: "done" };
	stepsServed += 1;
	const stream = createAssistantMessageEventStream();
	queueMicrotask(() => {
		if ("text" in step) {
			const answer = message(requested, { content: [{ type: "text", text: step.text }] });
			stream.push({ type: "start", partial: answer });
			stream.push({ type: "text_start", contentIndex: 0, partial: answer });
			stream.push({ type: "text_delta", contentIndex: 0, delta: step.text, partial: answer });
			stream.push({ type: "text_end", contentIndex: 0, content: step.text, partial: answer });
			stream.push({ type: "done", reason: "stop", message: answer });

			return;
		}

		const toolCall = {
			type: "toolCall" as const,
			id: `call_${String(stepsServed)}`,
			name: step.tool,
			arguments: step.arguments,
		};

		const answer = message(requested, { content: [toolCall], stopReason: "toolUse" });
		stream.push({ type: "start", partial: answer });
		stream.push({ type: "toolcall_start", contentIndex: 0, partial: answer });
		stream.push({ type: "toolcall_delta", contentIndex: 0, delta: JSON.stringify(step.arguments), partial: answer });
		stream.push({ type: "toolcall_end", contentIndex: 0, toolCall, partial: answer });
		stream.push({ type: "done", reason: "toolUse", message: answer });
	});

	return stream;
};

export default function bashTimeoutTestProvider(pi: ExtensionAPI): void {
	pi.registerProvider("bash-timeout-test", {
		name: "Bash timeout test provider",
		api,
		apiKey: "test-key",
		baseUrl: "http://localhost:0",
		models: [model("reply")],
		streamSimple,
	});
}

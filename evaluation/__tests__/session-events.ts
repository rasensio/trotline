/** Invented events of a Claude Code session, in the form that version 2.1.358 prints. No model wrote them. */

export const TOOLS = [
  "catalog_lookup", "data_access_search", "dns_search", "evidence_aggregate", "evidence_search",
  "get_original", "inventory_search", "list_findings", "list_sources", "network_search",
].map((name) => `mcp__sec_tools__${name}`);
export const MODEL = "claude-opus-5-6";

type Fields = Record<string, unknown>;

export const init = (fields: Fields = {}) => ({
  type: "system", subtype: "init", cwd: "/copy", session_id: "11111111-2222-3333-4444-555555555555", tools: TOOLS,
  mcp_servers: [{ name: "sec_tools", status: "connected" }], model: MODEL, claude_code_version: "2.1.358", ...fields,
});
export const assistant = (content: Fields[], model = MODEL, fields: Fields = {}) => ({
  type: "assistant", message: { role: "assistant", model, content, stop_reason: null }, parent_tool_use_id: null, ...fields,
});
export const says = (text: string, model = MODEL) => assistant([{ type: "text", text }], model);
export const calls = (tool: string) => assistant([{ type: "thinking", thinking: "private thought" }, { type: "tool_use", name: `mcp__sec_tools__${tool}`, input: {} }]);
export const toolResult = () => ({ type: "user", message: { role: "user", content: [{ type: "tool_result", content: "tool answer" }] }, parent_tool_use_id: null });
export const hook = (hook_event: string, stdout: string) => ({ type: "system", subtype: "hook_response", hook_event, output: stdout, stdout, exit_code: 0 });
export const result = (fields: Fields = {}) => ({
  type: "result", subtype: "success", is_error: false, duration_ms: 61000, num_turns: 3, stop_reason: "end_turn",
  terminal_reason: "completed", total_cost_usd: 1.2345, permission_denials: [], result: "last text",
  modelUsage: { [MODEL]: { inputTokens: 10, outputTokens: 20, cacheReadInputTokens: 30, cacheCreationInputTokens: 40, costUSD: 1.2345, costBasis: "list", contextWindow: 1000000 } },
  ...fields,
});
/** A connection that was lost. Claude Code still calls this a success. */
export const lostConnection = () => [
  says("API Error: could not reach /Users/someone/x", "<synthetic>"),
  result({ is_error: true, terminal_reason: "api_error", stop_reason: null }),
];
export const normalRun = (report = "First part.") => [
  hook("SessionStart", "{}\n"), init(), calls("list_sources"), toolResult(), says(report), calls("dns_search"), toolResult(), says("Last part."), result(),
];
export const lines = (events: unknown[]) => events.map((event) => JSON.stringify(event)).join("\n") + "\n";

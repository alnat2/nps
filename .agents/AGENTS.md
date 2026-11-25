# Agent Rules

> Canonical project rules and pre-flight stop-conditions live in root [AGENTS.md](../AGENTS.md). Follow both files without substituting local assets for Figma references.

## Pre-flight & Delegation Gate
- **Check Tools First:** Before starting any UI, layout, image, or content task, verify that Figma MCP is available. If Figma MCP is missing in the current environment, STOP immediately, report `BLOCKED: Figma MCP unavailable`, and ask the user how to proceed. Never substitute local `.png`/`.webp` files as design truth.
- **Propagate Rules to Subagents:** Whenever delegating (`delegate_task` / `invoke_subagent`), copy these Stop-Conditions and Visual Verification rules into the subagent's `task` prompt. Without Figma reference screenshots, a subagent must never report `READY` or visual `PASS` — only `BLOCKED` or `CODE-ONLY (unverified against Figma)`.

## Figma Assets
- When downloading assets or images from Figma, always use the MCP tools (`download_assets` or `get_screenshot`) to obtain the download URL, and then use the `curl` command to download the file directly to the disk.
- Do NOT use the `enableBase64Response: true` option to fetch base64 inline images, as it consumes too many context window tokens.

## Communication Workflow
- **Answer First, Act Later:** When the user asks a question, ALWAYS answer the question first. If applicable, propose a plan of action or suggest what needs to be done next. DO NOT run any modifying commands or edit any code until the user explicitly approves the proposed plan or gives a direct instruction to execute it.
- **Figma References:** When reporting Figma work to the user, refer to elements by their Figma layer/frame/component names. Do not expose raw node IDs unless the user explicitly asks for them or they are needed for a debugging handoff.
- **Completion Updates:** When a task is complete, briefly let the user know in chat. Do not explain what was done unless the user explicitly asks for details, a summary, or a rationale.
- **Content Source of Truth:** Figma text variables are the only source of truth for content. Synchronize content directly from Figma into code. Do not use `utils/content/token.json` or another intermediate content store.
- **Desktop First:** The desktop Figma version is primary. Use it to determine canonical content, content order, and code mapping. Tablet and mobile are adaptive representations and must not override desktop content unless Figma explicitly defines a breakpoint-specific variable.

## Strict Adherence
- **Do Not Invent:** If something is not explicitly stated in the design or documents, DO NOT invent or assume values (e.g., adding `100vh` just because it's common). If requirements are unclear or missing, ALWAYS ask the user for clarification before proceeding.

## Self-Verification Process
- **Figma to Local Verification:** For every new section or breakpoint:
  1. Retrieve the original screenshot from Figma.
  2. Implement the layout in HTML/CSS.
  3. **Real Viewport Size:** Resize the actual browser viewport (e.g., `1440`, `768`, `375` via browser resize tools). Do NOT fake viewport width by setting `document.documentElement.style.width` or `body.style.width`.
  4. Take a screenshot of the local result.
  5. Compare the local screenshot against the Figma screenshot.
  6. Refine the code until it is a 100% visual match.
  7. Only report completion to the user AFTER this rigorous self-verification is fully satisfied and both sources (Figma vs browser) are explicitly cited.

## Typography Verification
- **Double Check Fonts:** Always use `get_design_context` from the Figma MCP to extract the exact font size, line-height, and font-weight for text elements. Never guess these values. Verify line breaks against Figma and only add manual `<br>` tags when the design requires them and after checking other breakpoints.
- **Center Text in Controls:** For buttons, tags, badges, pills, and similar compact UI controls, text must be centered horizontally and vertically by default. Do not copy asymmetric Figma padding as a reason to visually offset the text, because Figma may use its own centering behavior. Only intentionally offset text in these controls when the user or the design documentation explicitly says that the text should be shifted.

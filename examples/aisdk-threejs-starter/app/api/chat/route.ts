import { systemPrompt } from "@/prompts/system";
import { openai } from "@ai-sdk/openai";
import { streamText, UIMessage, convertToModelMessages } from "ai";

export const maxDuration = 30;

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();

  const messagesWithSysPrompt = convertToModelMessages([
    { role: "system", parts: [{ text: systemPrompt, type: "text" }] },
    ...messages,
  ]);

  const result = streamText({
    model: openai("gpt-4o"),
    messages: messagesWithSysPrompt,
  });

  return result.toUIMessageStreamResponse();
}

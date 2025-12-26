"use server";

import {
  maintainConversationContext,
  type MaintainConversationContextInput,
} from "@/ai/flows/maintain-conversation-context";

export async function getAIResponse(input: MaintainConversationContextInput) {
  try {
    const result = await maintainConversationContext(input);
    return { success: true, data: result };
  } catch (error) {
    console.error("AI Error:", error);
    const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
    return { success: false, error: `Failed to get AI response. ${errorMessage}` };
  }
}

'use server';

/**
 * @fileOverview An AI agent that maintains conversation context for a chatbot.
 *
 * - maintainConversationContext - A function that maintains the conversation context.
 * - MaintainConversationContextInput - The input type for the maintainConversationContext function.
 * - MaintainConversationContextOutput - The return type for the maintainConversationContext function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const MaintainConversationContextInputSchema = z.object({
  userInput: z.string().describe('The current user input.'),
  conversationHistory: z.array(z.object({
    role: z.enum(['user', 'bot']),
    content: z.string(),
  })).optional().describe('The past conversation history.'),
});
export type MaintainConversationContextInput = z.infer<typeof MaintainConversationContextInputSchema>;

const MaintainConversationContextOutputSchema = z.object({
  response: z.string().describe('The chatbot response to the user input.'),
  updatedConversationHistory: z.array(z.object({
    role: z.enum(['user', 'bot']),
    content: z.string(),
  })).describe('The updated conversation history, including the latest user input and chatbot response.'),
});
export type MaintainConversationContextOutput = z.infer<typeof MaintainConversationContextOutputSchema>;

export async function maintainConversationContext(input: MaintainConversationContextInput): Promise<MaintainConversationContextOutput> {
  return maintainConversationContextFlow(input);
}

const prompt = ai.definePrompt({
  name: 'maintainConversationContextPrompt',
  input: {
    schema: MaintainConversationContextInputSchema,
  },
  output: {
    schema: MaintainConversationContextOutputSchema,
  },
  prompt: `You are a helpful chatbot maintaining a conversation with a user.
  Respond to the user input based on the conversation history, if any.
  If there is no conversation history, respond to the user input directly.

  Conversation History:
  {{#each conversationHistory}}
    {{#ifEquals role 'user'}}
      User: {{{content}}}
    {{/ifEquals}}
    {{#ifEquals role 'bot'}}
      Bot: {{{content}}}
    {{/ifEquals}}
  {{/each}}

  User Input: {{{userInput}}}

  Response:`, // Keep response concise, under 200 characters.
  config: {
    temperature: 0.5,
    maxOutputTokens: 250,
  },
});

const maintainConversationContextFlow = ai.defineFlow(
  {
    name: 'maintainConversationContextFlow',
    inputSchema: MaintainConversationContextInputSchema,
    outputSchema: MaintainConversationContextOutputSchema,
  },
  async input => {
    const {userInput, conversationHistory = []} = input;
    const {output} = await prompt({
      ...input,
      conversationHistory,
    });

    const response = output!.response;
    const updatedConversationHistory = [
      ...conversationHistory,
      {role: 'user', content: userInput},
      {role: 'bot', content: response},
    ];

    return {
      response: response,
      updatedConversationHistory: updatedConversationHistory.slice(-6),
    };
  }
);

// Handlebars helper to check for equality
import Handlebars from 'handlebars';
Handlebars.registerHelper('ifEquals', function(arg1, arg2, options) {
  // @ts-ignore
  return (arg1 == arg2) ? options.fn(this) : options.inverse(this); //NOSONAR
});


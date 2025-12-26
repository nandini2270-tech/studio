'use server';

/**
 * @fileOverview This file defines a Genkit flow for generating informative chatbot responses.
 *
 * The flow takes user input and a conversation history as input, and uses a
 * language model to generate a relevant and informative response.  It exports
 * the `generateInformativeResponse` function, the `GenerateInformativeResponseInput` type,
 * and the `GenerateInformativeResponseOutput` type.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateInformativeResponseInputSchema = z.object({
  userInput: z.string().describe('The user input to respond to.'),
  conversationHistory: z.array(
    z.object({
      role: z.enum(['user', 'bot']),
      content: z.string(),
    })
  ).optional().describe('The conversation history.'),
});
export type GenerateInformativeResponseInput = z.infer<typeof GenerateInformativeResponseInputSchema>;

const GenerateInformativeResponseOutputSchema = z.object({
  response: z.string().describe('The informative response from the chatbot.'),
});
export type GenerateInformativeResponseOutput = z.infer<typeof GenerateInformativeResponseOutputSchema>;

export async function generateInformativeResponse(input: GenerateInformativeResponseInput): Promise<GenerateInformativeResponseOutput> {
  return generateInformativeResponseFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateInformativeResponsePrompt',
  input: {schema: GenerateInformativeResponseInputSchema},
  output: {schema: GenerateInformativeResponseOutputSchema},
  prompt: `You are a helpful and informative chatbot.  Respond to the user input based on the conversation history.

Conversation History:
{{#each conversationHistory}}
  {{role}}: {{content}}
{{/each}}

User Input: {{userInput}}

Response:`,
});

const generateInformativeResponseFlow = ai.defineFlow(
  {
    name: 'generateInformativeResponseFlow',
    inputSchema: GenerateInformativeResponseInputSchema,
    outputSchema: GenerateInformativeResponseOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);

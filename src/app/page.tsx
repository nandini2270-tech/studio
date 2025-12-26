"use client";

import { useState, useRef, useEffect, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { ArrowUp, Bot, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { getAIResponse } from "./actions";
import type { MaintainConversationContextInput } from "@/ai/flows/maintain-conversation-context";
import { ChatMessage, type ChatMessageProps } from "@/components/chat-message";
import { TypingIndicator } from "@/components/typing-indicator";

type Message = ChatMessageProps;

const formSchema = z.object({
  message: z.string().min(1, {
    message: "Message cannot be empty.",
  }),
});

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();
  const messagesEndRef = useRef<null | HTMLDivElement>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      message: "",
    },
  });

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isPending]);

  function onSubmit(values: z.infer<typeof formSchema>) {
    const userMessage: Message = { role: "user", content: values.message };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    form.reset();

    startTransition(async () => {
      const historyForAI: MaintainConversationContextInput["conversationHistory"] = newMessages.map(
        (msg) => ({
          role: msg.role as 'user' | 'bot',
          content: msg.content as string,
        })
      );

      const result = await getAIResponse({
        userInput: values.message,
        conversationHistory: historyForAI,
      });

      if (result.success && result.data) {
        setMessages(result.data.updatedConversationHistory as Message[]);
      } else {
        setMessages((prevMessages) => [
          ...prevMessages,
          {
            role: "bot",
            content:
              result.error ||
              "I'm having trouble connecting. Please try again later.",
          },
        ]);
        toast({
          variant: "destructive",
          title: "An error occurred",
          description: result.error,
        });
      }
    });
  }

  const handleClearChat = () => {
    setMessages([]);
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 md:p-8">
      <Card className="w-full max-w-2xl flex flex-col shadow-2xl h-[90vh] max-h-[700px]">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>ChattyBot</CardTitle>
          <Button variant="ghost" size="icon" onClick={handleClearChat} aria-label="Clear chat">
            <Trash2 className="h-4 w-4" />
          </Button>
        </CardHeader>
        <CardContent className="flex-1 overflow-hidden">
          <ScrollArea className="h-full w-full">
            <div className="p-6 flex flex-col gap-4">
              {messages.length === 0 ? (
                <div className="flex h-full min-h-[400px] items-center justify-center">
                  <div className="text-center text-muted-foreground">
                    <Bot className="mx-auto h-12 w-12" />
                    <h3 className="mt-4 text-lg font-semibold">
                      Welcome to ChattyBot
                    </h3>
                    <p className="mt-2 text-sm">
                      Start a conversation by typing your message below.
                    </p>
                  </div>
                </div>
              ) : (
                messages.map((message, index) => (
                  <ChatMessage
                    key={index}
                    role={message.role}
                    content={message.content}
                  />
                ))
              )}
              {isPending && (
                <ChatMessage role="bot" content={<TypingIndicator />} />
              )}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>
        </CardContent>
        <CardFooter className="p-4 border-t">
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="w-full flex items-start gap-2"
            >
              <FormField
                control={form.control}
                name="message"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <FormControl>
                      <Input
                        placeholder="Ask me anything..."
                        {...field}
                        autoComplete="off"
                        disabled={isPending}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" size="icon" disabled={isPending} aria-label="Send message">
                <ArrowUp className="h-4 w-4" />
              </Button>
            </form>
          </Form>
        </CardFooter>
      </Card>
    </main>
  );
}

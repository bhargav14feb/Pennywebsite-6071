# Penny AI Fix Task

## Status: ACTIVE

## Problem
- "Cannot read properties of undefined (reading 'startsWith')" crash
- Messages arriving with content = "undefined" (string literal)
- AI_TypeValidationError from the agent SDK
- useChat from @ai-sdk/react v3 + ai v6 (ToolLoopAgent / createAgentUIStreamResponse)

## Root Cause Analysis
1. Backend is WORKING - test-ai, chat/messages all respond correctly
2. Frontend useChat uses `sendMessage({ text: t })` - this is v3 API
3. The `messages` array from useChat v3 has UIMessage format with `.parts[]` not `.content`
4. When server sends tool-call events, the SDK parses them into message.parts items
5. Some parts have type undefined or non-string types causing .startsWith crash
6. The "undefined" content message suggests msg.content is being stringified somewhere

## What's Fixed (previous session)
- web/pages/chat.tsx: safeStr, renderContent, ChatErrorBoundary, ChatPageInner ✅
- web/components/penny-ai-panel.tsx: safeStr, renderContent, safe message parsing ✅  
- mobile/app/(tabs)/chat.tsx: safeStr, parseStructuredContent, guarded .startsWith ✅
- All tool files: categorize(), pickEmoji(), etc. all safe ✅
- ChatPage wrapper exists at bottom of chat.tsx ✅

## Remaining Issues
1. The AI_TypeValidationError suggests the agent is crashing on some responses
2. The "undefined" message content from a real user session is a concern
3. Mobile chat still does manual SSE parsing which could have edge cases

## Current Plan
1. Find the TypeValidationError - what's causing Zod to fail in the agent
2. Check if message normalization in chat route is safe
3. Make the chat route fully bulletproof for any message format
4. Verify web UI renders correctly with no crashes
5. Test mobile

## Tests
- curl "hi" -> ✅ working (gateway OK)
- curl "spent 120 on burger" -> ✅ working (addTransaction OK)
- curl "how am i doing" -> ✅ working (getSummary OK)
- Browser session -> 1 session had "undefined" content message

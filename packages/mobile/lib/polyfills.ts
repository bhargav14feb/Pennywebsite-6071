/**
 * Polyfills required for AI SDK streaming in React Native / Hermes.
 * Hermes lacks TextDecoderStream and full TransformStream support.
 * Must be imported BEFORE any ai-sdk code runs.
 */

// Only polyfill if missing — don't override native implementations
import "web-streams-polyfill/polyfill";

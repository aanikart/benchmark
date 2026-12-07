# Benchmark voice conversation: implementation and review

December 6, 2026 · [Notes home](../README.md) · [Running the app](../../mobile-app/README.md#voice-setup)

This revision implements conversation for the current campus walk guide. The older [gait-analysis voice design](benchmark-voice-agent-design.md) remains a separate proposal. Voice can explain downloaded seating information, the current route comparison and rest preferences. It does not analyze recordings or change a plan on the user's behalf.

## Interaction

Open **Plan → Ask the walk guide → Start voice chat** once. The microphone remains connected, and `gpt-realtime-2.1` decides when a thought is finished using semantic VAD with `eagerness: auto`, automatic responses and interruption enabled. The user can ask a question, follow up without pressing anything, or speak over a reply. Captions identify interrupted answers. Mute stops microphone transmission and clears pending output; End releases the connection. Closing the sheet clears its recent conversation. Backgrounding also ends the connection rather than continuing to record unnoticed.

The voice picker offers Marin, Cedar, Coral, Sage, Ash, Alloy, Ballad, Echo, Shimmer and Verse, with the selection saved on the device. Changing a running, unmuted conversation's voice reconnects and restores recent text. Muted and ended conversations require Start again. A text composer is available during the call, with a separate typed guide and offline suggestions when audio is unavailable. A voice session is capped at 55 minutes and can be restarted with recent context while the sheet remains open.

## Platform and service design

Both native platforms use the same bundled HTML/JavaScript transport inside `react-native-webview`, which is included in Expo Go. The web app uses that same transport inside an iframe. The native bridge has a reserved HTTPS base origin, embeds no remote scripts and permits network access only to the OpenAI API. The microphone button is inside the embedded surface, preserving the user gesture needed for media permissions. Web browser access requires HTTPS or localhost; insecure mobile-browser LAN URLs cannot capture audio. [Expo WebView](https://docs.expo.dev/versions/latest/sdk/webview/)

The server creates a short-lived Realtime credential only after a validated session request. It never returns the standard API key. Audio travels directly over WebRTC, avoiding an app-server audio relay and a new model connection for every spoken turn. WebRTC supplies echo cancellation and coordinates playback interruption. The application protocol handles transcripts, lookup results, status and cancellation. The secret expires after 30 seconds for connection setup; the established conversation has a separate lifetime. [WebRTC integration](https://developers.openai.com/api/docs/guides/realtime-webrtc), [semantic turn detection](https://developers.openai.com/api/docs/guides/realtime-vad)

`look_up_walk` reads current local catalog and planner state on each factual lookup. A specific bench ID allows “Does that one have armrests?” to inspect the same seat instead of finding another seat. Unknown features remain unknown. The UI provides navigation buttons; model tool calls do not navigate, write notes or alter settings. Recent text is bounded to 24 displayed messages, with at most 16 eligible messages restored on reconnect. Interrupted answers and pending captions are omitted. Restored assistant messages use the current Realtime `output_text` format. A last-discussed bench ID accompanies restored history, and its details are looked up again. [Realtime message schema](https://developers.openai.com/api/reference/resources/realtime/client-events)

The typed fallback sends at most eight recent turns plus bounded planning context through a server WebSocket conversation. The original PCM endpoint remains compatible with earlier clients. No conversation or audio is stored by the app server. Closing a sheet clears local conversation state; this is not a deletion claim about OpenAI's processing or retention.

## Adversarial findings and revisions

| Failure considered or observed | Revision |
| --- | --- |
| A single question classifier cannot answer follow-ups | Persistent speech conversation plus restored history for voice changes and a conversational typed fallback |
| A seat-feature question returns a different bench | Exact-seat lookup with catalog validation; deleted or non-seat IDs return unavailable |
| A delayed old tool response speaks over a new turn | Response ownership tracks the speech generation; old outputs settle without creating another response |
| An old completion clears the newer reply's cancellation state | Active response tracked by ID, rather than a shared boolean |
| Mute races a queued model response | Paused protocol cancels new responses and clears queued playback/input |
| Permission resolves after Close | Generation guard immediately stops the late stream |
| Old SDP or bridge messages arrive after a voice change | Abortable negotiation, connection-local references and call IDs on bridge messages and commands |
| A temporary network interruption becomes a permanent silent call | Five-second disconnect grace followed by cleanup and an actionable error |
| Restored history uses the old API's assistant content type | Shared helper uses `output_text`; regression coverage checks the replayed history |
| Microphone button disappears on native | Explicit wrapper height around the WebView, found through Android visual inspection |
| Long introductory copy hides the current reply | Intro collapses after starting; details/history remain available; recent captions scroll into view |
| A completed caption includes words not heard before End | End marks any active answer interrupted before teardown; reconnect excludes it |

## Verification record

Automated checks exercise schema validation, admission limits, grounded exact-seat queries, delayed tool responses, mute races, history restoration, permission cancellation, background cleanup, disconnect recovery and aborted SDP negotiation. `npm run typecheck` passed; all **242 tests across 31 suites** passed; `npx expo export --platform all` produced iOS, Android and web bundles plus both server routes.

Chrome's live test completed a spoken question about a backrest near Green Library, a spoken interruption asking about that same bench's armrests, a voice change from Marin to Cedar and a typed follow-up asking which landmark had been discussed. The guide retained Green Library, reported armrests as unrecorded and released every captured audio track on End. No page errors were observed. The test logged automatic `speech_started`, `speech_stopped` and `output_audio_buffer.cleared` events. In the final sample, the initial spoken acknowledgement began **487 ms after the detected turn end**; the substantive lookup answer began **4.08 seconds after turn end**. These are individual observations, not latency guarantees or population statistics. The prompt asks the model to omit lookup acknowledgements, but the live model still produced them; further latency tuning should measure the factual answer rather than count that acknowledgement as task completion.

Separate browser checks passed microphone denial, offline rest-setting suggestions and an online typed follow-up with prior dialogue. Visual inspection covered 320 × 640, 390 × 844 and 768 × 1024 layouts. The native Android check found the collapsed WebView height and verified the corrected Start control and real Expo Go microphone permission prompt. After permission was granted, this emulator’s microphone request timed out; it was launched with audio disabled, so this is not a successful native audio test. The timeout returned a usable Start control and error message. A separate native transport test fed synthetic speech through Web Audio inside the actual Android WebView: it established the real OpenAI WebRTC connection, detected speech start/end, called the app lookup, produced the correct Green Library bench answer with captions and ended its audio track on teardown. That verifies native transport and app integration, not physical microphone input or speaker audibility. Physical iPhone testing remains outstanding.

Screenshots: [phone start](assets/voice-conversation/phone-start.png), [tablet start](assets/voice-conversation/tablet-start.png), [live conversation](assets/voice-conversation/phone-conversation.png), [typed follow-up](assets/voice-conversation/phone-typed.png), [Android Expo Go conversation](assets/voice-conversation/android-conversation.png).

Live browser testing uses synthetic speech fed through Web Audio into an actual WebRTC connection to OpenAI. This verifies the model/transport protocol without recording anyone's surroundings. It does not measure noisy outdoor speech recognition, Bluetooth routing or physical-phone acoustic echo cancellation.

## Deployment and device checks

Keep `OPENAI_API_KEY` server-only and restart Expo after changing server configuration. Native release builds need a reachable HTTPS `EXPO_PUBLIC_VOICE_API_URL`. The development broker limits admission per process, but its limit does not cap live sessions or aggregate spending. Public deployment requires authenticated session admission, shared quotas and spend controls.

Physical iPhone and Android checks should cover microphone denial and later approval, multiple automatic turns, a hesitant sentence, interruption, voice changes, mute/unmute, lock/background, an incoming call, speaker/Bluetooth routing and reconnection after network loss. Successful bundling and an emulator test do not establish every device or OS version's microphone and audio behavior. The guide deliberately retains typed and offline alternatives.

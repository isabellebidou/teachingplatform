# Specification

Izzy Speak English: an English practice platform and coaching site. For set up, run and test, see [AGENTS.md](../AGENTS.md).

Start with [modules](specs/modules.md), which describes each feature in one line, then open the area file you need.

## Area files

- Learning: [grammar topics](specs/grammar-topics.md), [exercise generation](specs/exercise-generation.md), [writing feedback](specs/writing-feedback.md), [audio recording](specs/audio-recording.md), [stress engine](specs/stress-engine.md)
- Accounts: [auth](specs/auth.md), [usage limits](specs/usage-limits.md), [users and admin](specs/users-admin.md), [documents](specs/documents.md)
- Site: [localization](specs/localization.md), [content](specs/content.md), [coaching offers](specs/coaching-offers.md)
- Platform: [operations](specs/operations.md)

Each area file records behaviour, code paths and known gaps. The code is the source of truth: fix the spec when they disagree.

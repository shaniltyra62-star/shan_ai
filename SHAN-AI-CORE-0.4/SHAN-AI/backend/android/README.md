# SHAN Android companion — implementation plan

The Android client is a separate Kotlin application. It must never contain AI-provider API keys. It will pair with the Windows host using a one-time pairing code, exchange a short-lived device token, and communicate over authenticated TLS/WebSocket. Initial screens: Pair Device, Voice Session, Chat/Commands, PC Status, Notifications, and Emergency Disconnect.

Remote control is intentionally not enabled in this starter. Before implementation, deploy a relay/signalling service with device revocation, replay protection, rate limits, and explicit session approval. Do not expose the Windows API directly to the public internet.

# Welcome to the EncodeX Wiki

EncodeX is a cross-platform multimedia conversion tool that brings the power of FFmpeg to a modern, intuitive desktop interface. Built with Electron, React, and TypeScript, it lets you convert media between formats, extract audio, cut videos, and compress images — all through a clean, responsive UI with a batch queue, hardware acceleration, conversion profiles, a visual **workflow** editor, an MCP server for AI assistants, CLI mode, and full internationalization. Everything runs locally on your machine — no accounts, no uploads, no watermarks, no subscriptions.

![EncodeX dashboard](images/home_dashboard.webp)

> **Status:** `1.0.0-beta.12` — the 1.0 production-readiness phase (release hardening, blocking audit gate, coverage/mutation ratchets). The embedded MCP server and the local-model / speech-to-text / translation runtimes are the newest subsystems and remain opt-in.

## 🚀 Getting Started

- [[Installation]] — Prerequisites, install, and development setup
- [[Features]] — Full feature list and supported media formats
- [[CLI-Usage]] — Command-line interface documentation (including `--mcp` mode)
- [Documentation Site](https://encodex.in/) — VitePress site with features tour, guides, and release blog

## ⚙️ AI & Workflow

- [[MCP]] — Model Context Protocol server: drive EncodeX from Claude, Cursor, VS Code, or custom agents

## 🏗️ Internals

- [[Architecture]] — Process model, design principles, deep dives
- [[IPC-Channels]] — IPC channel reference and electronAPI bridge
- [[Project-Structure]] — Full directory tree with annotations
- [[Update-Manager]] — In-app update manager implementation
- [[Monitoring]] — Observability and the in-app Logs page (PostHog-backed)
- [[Analytics]] — Anonymous, categorical-only usage analytics (PostHog)

## 🧪 Quality

- [[Testing]] — Test suite, test setup, E2E specs, performance benchmarks

## 🤝 Community

- [[Contributing]] — How to contribute, project conventions, PR process
- [Code of Conduct](https://github.com/Sandeepv68/EncodeX/blob/main/CODE_OF_CONDUCT.md)
- [Security Policy](https://github.com/Sandeepv68/EncodeX/blob/main/SECURITY.md)
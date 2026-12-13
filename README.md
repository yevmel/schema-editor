# Schema editor

A visual editor for JSON Schema that runs entirely in the browser.

![Schema editor in light and dark mode](docs/screenshot.png)

## Features

- Edit a schema as a tree or as JSON; each side updates the other.
- Fields can be strings, numbers, integers, booleans, dates, enums, nested objects or reusable types, and can be marked as required or as a list.
- Generates TypeScript definitions (`schema.d.ts`) from the schema.
- Work on several schemas and switch between them. They are saved in the browser's localStorage.
- Light and dark mode.

## Tech stack

Vue 3, Vite, Monaco Editor, plain JavaScript and CSS.

## Run locally

Requires [Bun](https://bun.sh).

```bash
bun install
bun run dev
```

Then open http://localhost:5173.

`bun run build` writes a production build to `dist/`, and `bun run preview` serves it.

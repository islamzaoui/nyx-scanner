## ReactLynx project

This is a ReactLynx project bootstrapped with `@lynx-js/create-lynx`.

## Getting Started

First, install the dependencies:

```bash
pnpm install
```

Then, run the development server:

```bash
pnpm run dev
```

Scan the QRCode in the terminal with your LynxExplorer App to see the result.

You can start editing the page by modifying the home screen in `src/features/home/HomeScreen.tsx`. The page auto-updates as you edit the file.

## Project structure

```
src/
├── index.tsx              # Entry: polyfills, mounts <App />
├── app/                   # App shell: router, root component
├── routes/                # File-based routes (TanStack Router); route-tree.generated.ts is generated
├── features/
│   ├── home/              # Home screen and its components
│   ├── flappy/            # Flappy physics engine and useFlappy hook
│   └── logo/              # Zustand store for logo state
├── lib/
│   ├── api/               # Fetch wrapper (apiFetch, ApiError)
├── styles/                # Global stylesheets
├── assets/                # Images
└── test/                  # Tests
```

Stack: ReactLynx with the React Compiler, TanStack Router (memory history), and Zustand for client state.

## License

Nyx Scanner is licensed under the [GNU General Public License v3.0 only](LICENSE).

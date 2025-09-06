# Spell Visuals

An interactive 3D spell visualization application built with Next.js, TypeScript, Three.js, and Tailwind CSS.

## Features

- **Interactive 3D Scene**: Beautiful spell orbs with hover effects and animations
- **Magical Particles**: Floating particle system for enhanced visual effects
- **React Hooks**: Modern React patterns with useState, useRef, and useCallback
- **TypeScript**: Full type safety throughout the application
- **Tailwind CSS**: Utility-first CSS framework for styling
- **Turbo**: Build optimization and caching
- **ESLint**: Strict coding standards enforcement

## Tech Stack

- **Next.js 15** - React framework with App Router
- **TypeScript** - Type-safe JavaScript
- **Three.js** - 3D graphics library
- **React Three Fiber** - React renderer for Three.js
- **React Three Drei** - Useful helpers for React Three Fiber
- **Tailwind CSS** - Utility-first CSS framework
- **Turbo** - Build system and task runner

## Getting Started

1. Install dependencies:
```bash
npm install
```

2. Run the development server:
```bash
npm run dev
# or use turbo directly
npm run dev:next
```

3. Open [http://localhost:3000](http://localhost:3000) to view the application.

## Scripts

- `npm run dev` - Start development server with Turbo
- `npm run build` - Build for production with Turbo
- `npm run start` - Start production server
- `npm run lint` - Run ESLint with Turbo
- `npm run type-check` - Run TypeScript type checking

## Project Structure

```
src/
├── app/
│   ├── layout.tsx      # Root layout component
│   ├── page.tsx        # Home page with SpellScene
│   └── globals.css     # Global styles
└── components/
    └── SpellScene.tsx  # Main Three.js scene component
```

## Coding Standards

- TypeScript for all code
- ESLint rules strictly enforced
- Max line length: 100 characters
- 2 spaces for indentation
- Arrow functions preferred
- Meaningful camelCase variable names
- Functional components with React hooks
